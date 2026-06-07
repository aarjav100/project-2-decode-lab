import { Response, NextFunction } from 'express';
import { userRepository } from '../repositories/user.repository';
import { postRepository } from '../repositories/post.repository';
import { AuthenticatedRequest } from '../middleware/auth.middleware';

export class UserController {
  async getUsers(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const users = await userRepository.findAll();
      
      // Filter logic (semantic search & filter query params)
      const { search, role } = req.query;
      let filteredUsers = [...users];

      if (search) {
        const query = (search as string).toLowerCase();
        filteredUsers = filteredUsers.filter(
          u => u.name.toLowerCase().includes(query) || u.email.toLowerCase().includes(query)
        );
      }

      if (role) {
        filteredUsers = filteredUsers.filter(
          u => u.profile.role === role
        );
      }

      res.status(200).json({
        success: true,
        count: filteredUsers.length,
        data: filteredUsers
      });
    } catch (error) {
      next(error);
    }
  }

  async getUserById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const id = parseInt(req.params.id, 10);
      if (isNaN(id)) {
        res.status(400).json({ success: false, error: 'Bad Request', message: 'Invalid ID format. Must be a number.' });
        return;
      }

      const user = await userRepository.findById(id);
      if (!user) {
        res.status(404).json({
          success: false,
          error: 'Not Found',
          message: `User with ID ${id} does not exist.`
        });
        return;
      }

      res.status(200).json({
        success: true,
        data: user
      });
    } catch (error) {
      next(error);
    }
  }

  async createUser(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { name, email, password, profile } = req.body;

      // Semantic Validation: Check if email already in use
      const existingUser = await userRepository.findByEmail(email);
      if (existingUser) {
        res.status(400).json({
          success: false,
          error: 'Semantic Validation Failed',
          message: 'The email address is already registered in the system.'
        });
        return;
      }

      const newUser = await userRepository.create({
        name,
        email,
        password,
        profile
      });

      res.status(201).json({
        success: true,
        message: 'User created successfully.',
        data: newUser
      });
    } catch (error) {
      next(error);
    }
  }

  async updateUser(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const targetId = parseInt(req.params.id, 10);
      if (isNaN(targetId)) {
        res.status(400).json({ success: false, error: 'Bad Request', message: 'Invalid ID format.' });
        return;
      }

      const currentUser = req.user!;

      // AuthZ Check: User can only update themselves, unless they are an Admin
      if (currentUser.profile.role !== 'admin' && currentUser.id !== targetId) {
        res.status(403).json({
          success: false,
          error: 'Forbidden',
          message: 'You are not authorized to update another user\'s profile.'
        });
        return;
      }

      // Check if user exists
      const userExists = await userRepository.findById(targetId);
      if (!userExists) {
        res.status(404).json({
          success: false,
          error: 'Not Found',
          message: `User with ID ${targetId} does not exist.`
        });
        return;
      }

      // Semantic check: If updating email, check if new email is already taken
      if (req.body.email && req.body.email.toLowerCase() !== userExists.email.toLowerCase()) {
        const duplicateEmail = await userRepository.findByEmail(req.body.email);
        if (duplicateEmail) {
          res.status(400).json({
            success: false,
            error: 'Semantic Validation Failed',
            message: 'Email address is already in use by another user.'
          });
          return;
        }
      }

      const updatedUser = await userRepository.update(targetId, req.body);

      res.status(200).json({
        success: true,
        message: 'User updated successfully.',
        data: updatedUser
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteUser(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const targetId = parseInt(req.params.id, 10);
      if (isNaN(targetId)) {
        res.status(400).json({ success: false, error: 'Bad Request', message: 'Invalid ID format.' });
        return;
      }

      // Check if user exists
      const userExists = await userRepository.findById(targetId);
      if (!userExists) {
        res.status(404).json({
          success: false,
          error: 'Not Found',
          message: `User with ID ${targetId} does not exist.`
        });
        return;
      }

      // Perform deletion (cascade posts delete for integrity)
      await postRepository.deleteByUserId(targetId);
      await userRepository.delete(targetId);

      // Return 204 No Content as specified in PDF
      res.status(204).end();
    } catch (error) {
      next(error);
    }
  }

  async getFirstName(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const currentUser = req.user!;
      const firstName = currentUser.name.split(' ')[0] || currentUser.name;

      res.status(200).json({
        success: true,
        data: {
          firstName
        }
      });
    } catch (error) {
      next(error);
    }
  }
}

export const userController = new UserController();
