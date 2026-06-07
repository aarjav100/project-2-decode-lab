import { z } from 'zod';

export interface Post {
  id: number;
  userId: number;
  title: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

// Zod schema for post creation validation
export const CreatePostSchema = z.object({
  title: z.string().min(3, { message: "Title must be at least 3 characters long" }).max(100),
  content: z.string().min(5, { message: "Content must be at least 5 characters long" })
});

// Zod schema for post update validation
export const UpdatePostSchema = z.object({
  title: z.string().min(3).max(100).optional(),
  content: z.string().min(5).optional()
});
