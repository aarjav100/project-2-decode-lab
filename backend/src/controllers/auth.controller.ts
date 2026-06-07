import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { userRepository } from '../repositories/user.repository';
import { config } from '../config';

export class AuthController {
  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, password } = req.body;

      // Find user by email
      const user = await userRepository.findByEmail(email);
      if (!user) {
        res.status(401).json({
          success: false,
          error: 'Unauthorized',
          message: 'Invalid email or password.'
        });
        return;
      }

      // Check password
      const passwordMatch = await bcrypt.compare(password, user.password || '');
      if (!passwordMatch) {
        res.status(401).json({
          success: false,
          error: 'Unauthorized',
          message: 'Invalid email or password.'
        });
        return;
      }

      // Generate JWT
      const tokenPayload = {
        id: user.id,
        email: user.email,
        name: user.name,
        profile: {
          role: user.profile.role
        }
      };

      const token = jwt.sign(tokenPayload, config.jwtSecret, {
        expiresIn: '24h'
      });

      res.status(200).json({
        success: true,
        message: 'Login successful.',
        data: {
          token,
          user: {
            id: user.id,
            name: user.name,
            email: user.email,
            profile: user.profile
          }
        }
      });
    } catch (error) {
      next(error);
    }
  }
}

export const authController = new AuthController();
