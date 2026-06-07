import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { UserProfile } from '../models/user.model';

export interface AuthenticatedUser {
  id: number;
  email: string;
  name: string;
  profile: UserProfile;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

export const authenticate = (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;
  const devApiKey = req.headers['x-api-key'];

  // DX Helper: Permit bypass using mock development header keys
  if (config.nodeEnv === 'development' || process.env.NODE_ENV === 'test') {
    if (devApiKey === 'admin-key-preset') {
      req.user = {
        id: 101,
        name: 'Martina Plantijn',
        email: 'admin@decodelabs.com',
        profile: { role: 'admin' }
      };
      return next();
    } else if (devApiKey === 'user-key-preset') {
      req.user = {
        id: 102,
        name: 'Developer Bob',
        email: 'user@decodelabs.com',
        profile: { role: 'user' }
      };
      return next();
    }
  }

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      success: false,
      error: 'Unauthorized',
      message: 'Access token is missing. Please provide a Bearer token in the Authorization header.'
    });
    return;
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, config.jwtSecret) as AuthenticatedUser;
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({
      success: false,
      error: 'Unauthorized',
      message: 'Invalid or expired access token.'
    });
  }
};

export const authorize = (allowedRoles: ('user' | 'admin')[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        error: 'Unauthorized',
        message: 'Authentication is required to perform this action.'
      });
      return;
    }

    const { role } = req.user.profile;
    if (!allowedRoles.includes(role)) {
      res.status(403).json({
        success: false,
        error: 'Forbidden',
        message: `Your account role '${role}' does not have permission to execute this operation.`
      });
      return;
    }

    next();
  };
};
