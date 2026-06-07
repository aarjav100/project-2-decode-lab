import logger from './logger';

export enum CircuitState {
  CLOSED = 'CLOSED',
  OPEN = 'OPEN',
  HALF_OPEN = 'HALF-OPEN'
}

export class CircuitBreaker<T> {
  private state: CircuitState = CircuitState.CLOSED;
  private failureCount = 0;
  private lastFailureTime: number | null = null;
  
  // Configurations
  private readonly failureThreshold: number;
  private readonly cooldownWindowMs: number; // Time before trying again
  private readonly requestExecutor: () => Promise<T>;

  constructor(
    requestExecutor: () => Promise<T>,
    failureThreshold = 3,
    cooldownWindowMs = 10000
  ) {
    this.requestExecutor = requestExecutor;
    this.failureThreshold = failureThreshold;
    this.cooldownWindowMs = cooldownWindowMs;
  }

  getState(): CircuitState {
    this.updateState();
    return this.state;
  }

  getStats() {
    return {
      state: this.getState(),
      failureCount: this.failureCount,
      lastFailureTime: this.lastFailureTime ? new Date(this.lastFailureTime).toISOString() : null,
      cooldownTimeRemainingMs: this.getCooldownRemaining(),
    };
  }

  private getCooldownRemaining(): number {
    if (this.state !== CircuitState.OPEN || !this.lastFailureTime) return 0;
    const elapsed = Date.now() - this.lastFailureTime;
    return Math.max(0, this.cooldownWindowMs - elapsed);
  }

  private updateState() {
    if (this.state === CircuitState.OPEN && this.lastFailureTime) {
      if (Date.now() - this.lastFailureTime > this.cooldownWindowMs) {
        this.state = CircuitState.HALF_OPEN;
        logger.info(`Circuit Breaker transitioned to HALF-OPEN. Testing recovery.`);
      }
    }
  }

  async execute(): Promise<T> {
    this.updateState();

    if (this.state === CircuitState.OPEN) {
      logger.warn(`Circuit Breaker is OPEN. Call blocked.`);
      throw new Error('Circuit Breaker is currently OPEN. Request blocked for resilience.');
    }

    try {
      logger.info(`Circuit Breaker [${this.state}] executing request...`);
      const result = await this.requestExecutor();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure(error as Error);
      throw error;
    }
  }

  private onSuccess() {
    this.failureCount = 0;
    if (this.state === CircuitState.HALF_OPEN) {
      this.state = CircuitState.CLOSED;
      logger.info('Circuit Breaker successfully recovered! Transitioned to CLOSED.');
    }
  }

  private onFailure(error: Error) {
    this.failureCount++;
    this.lastFailureTime = Date.now();
    logger.error(`Circuit Breaker execution failed: ${error.message} (Failure count: ${this.failureCount})`);

    if (this.state === CircuitState.CLOSED && this.failureCount >= this.failureThreshold) {
      this.state = CircuitState.OPEN;
      logger.warn(`Circuit Breaker failure threshold reached (${this.failureThreshold}). Circuit tripped to OPEN.`);
    } else if (this.state === CircuitState.HALF_OPEN) {
      this.state = CircuitState.OPEN;
      logger.warn(`Circuit Breaker trial request failed in HALF-OPEN. Circuit returned to OPEN.`);
    }
  }

  // Helper method to simulate external failures manually for testing
  forceFailure() {
    this.onFailure(new Error('Manual failure forced for testing'));
  }
}
