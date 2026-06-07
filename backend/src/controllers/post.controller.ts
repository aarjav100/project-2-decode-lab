import { Response, NextFunction } from 'express';
import { postRepository } from '../repositories/post.repository';
import { userRepository } from '../repositories/user.repository';
import { AuthenticatedRequest } from '../middleware/auth.middleware';

export class PostController {
  async getPostsByUserId(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = parseInt(req.params.id, 10);
      if (isNaN(userId)) {
        res.status(400).json({ success: false, error: 'Bad Request', message: 'Invalid ID format.' });
        return;
      }

      // Semantic validation: verify target user exists
      const user = await userRepository.findById(userId);
      if (!user) {
        res.status(404).json({
          success: false,
          error: 'Not Found',
          message: `User with ID ${userId} does not exist.`
        });
        return;
      }

      const posts = await postRepository.findByUserId(userId);

      res.status(200).json({
        success: true,
        count: posts.length,
        data: posts
      });
    } catch (error) {
      next(error);
    }
  }

  async createPost(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const userId = parseInt(req.params.id, 10);
      if (isNaN(userId)) {
        res.status(400).json({ success: false, error: 'Bad Request', message: 'Invalid ID format.' });
        return;
      }

      const currentUser = req.user!;

      // AuthZ Check: Can only create posts for yourself unless you are an Admin
      if (currentUser.profile.role !== 'admin' && currentUser.id !== userId) {
        res.status(403).json({
          success: false,
          error: 'Forbidden',
          message: 'You are not authorized to create posts for another user.'
        });
        return;
      }

      // Semantic check: verify user exists in system
      const user = await userRepository.findById(userId);
      if (!user) {
        res.status(404).json({
          success: false,
          error: 'Not Found',
          message: `User with ID ${userId} does not exist.`
        });
        return;
      }

      const { title, content } = req.body;
      const newPost = await postRepository.create({
        userId,
        title,
        content
      });

      res.status(201).json({
        success: true,
        message: 'Post created successfully.',
        data: newPost
      });
    } catch (error) {
      next(error);
    }
  }
}

export const postController = new PostController();
