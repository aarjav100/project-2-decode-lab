import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import path from 'path';

// Config & Middleware
import { config } from './config';
import { rateLimiter } from './middleware/rate-limiter';
import { errorHandler } from './middleware/error.middleware';
import { authenticate, authorize } from './middleware/auth.middleware';
import { validate } from './middleware/validate';

// Controllers
import { authController } from './controllers/auth.controller';
import { userController } from './controllers/user.controller';
import { postController } from './controllers/post.controller';

// Schemas
import { CreateUserSchema, UpdateUserSchema, LoginSchema } from './models/user.model';
import { CreatePostSchema } from './models/post.model';

// Utilities
import { CircuitBreaker, CircuitState } from './utils/circuit-breaker';
import logger from './utils/logger';

const app = express();

// Enable CORS and parsing of request bodies
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve the interactive Developer Playground / Documentation UI
app.use(express.static(path.join(__dirname, 'public')));

// Apply rate limiting to all api endpoints
app.use('/api', rateLimiter);

// ----------------------------------------------------
// Resilient External Service Simulation & Circuit Breaker
// ----------------------------------------------------
let externalServiceShouldFail = false;

// Simulated external HTTP service executor
const externalRequestExecutor = async (): Promise<{ message: string; timestamp: string }> => {
  if (externalServiceShouldFail) {
    throw new Error('External Service Failure: Connection timeout.');
  }
  return {
    message: 'External request succeeded. Service is healthy.',
    timestamp: new Date().toISOString()
  };
};

// Instantiate Circuit Breaker: threshold 3 failures, 10s cooldown
const externalCircuitBreaker = new CircuitBreaker(
  externalRequestExecutor,
  3,
  10000
);

// Toggle endpoint to control the state of the mock external service
app.post('/api/external/toggle', (req: Request, res: Response) => {
  externalServiceShouldFail = !externalServiceShouldFail;
  logger.info(`Simulated external service health toggled. Now failing = ${externalServiceShouldFail}`);
  res.status(200).json({
    success: true,
    externalServiceShouldFail,
    message: `External service simulated status: ${externalServiceShouldFail ? 'DOWN (failing)' : 'UP (healthy)'}`
  });
});

// Endpoint to fetch Circuit Breaker status metrics
app.get('/api/external/status', (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    stats: externalCircuitBreaker.getStats(),
    externalServiceShouldFail
  });
});

// Primary endpoint wrapped in the Circuit Breaker
app.get('/api/external/simulate', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const data = await externalCircuitBreaker.execute();
    res.status(200).json({
      success: true,
      circuitState: externalCircuitBreaker.getState(),
      data
    });
  } catch (error) {
    // Determine status code depending on circuit state
    const state = externalCircuitBreaker.getState();
    const isCircuitOpen = state === CircuitState.OPEN;
    
    res.status(isCircuitOpen ? 503 : 502).json({
      success: false,
      error: isCircuitOpen ? 'Service Unavailable' : 'Bad Gateway',
      message: (error as Error).message,
      circuitStats: externalCircuitBreaker.getStats()
    });
  }
});

// ----------------------------------------------------
// Auth Routes
// ----------------------------------------------------
app.post('/api/auth/login', validate(LoginSchema), authController.login);

// ----------------------------------------------------
// User Routes (RESTful Naming Schema - page 10)
// ----------------------------------------------------
// Public Route for standard sign-up
app.post('/api/users', validate(CreateUserSchema), userController.createUser);

// Authenticated User management routes
app.get('/api/users', authenticate, userController.getUsers);
app.get('/api/users/:id', authenticate, userController.getUserById);
app.put('/api/users/:id', authenticate, validate(UpdateUserSchema), userController.updateUser);
app.delete('/api/users/:id', authenticate, authorize(['admin']), userController.deleteUser);

// ----------------------------------------------------
// Posts Routes (Sub-resources of Users - page 10)
// ----------------------------------------------------
app.get('/api/users/:id/posts', authenticate, postController.getPostsByUserId);
app.post('/api/users/:id/posts', authenticate, validate(CreatePostSchema), postController.createPost);

// Direct authenticated helper routes (page 10 schema)
app.get('/api/first-name', authenticate, userController.getFirstName);

// Global 404 Route for unmatched REST paths
app.use('/api/*', (req: Request, res: Response) => {
  res.status(404).json({
    success: false,
    error: 'Not Found',
    message: `API endpoint '${req.method} ${req.baseUrl}' does not exist.`
  });
});

// Mount global error handler
app.use(errorHandler);

export default app;
export { app };
