import { z } from 'zod';

export interface UserProfile {
  role: 'user' | 'admin';
  bio?: string;
  avatar?: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  password?: string; // Optional because we don't return hashed password in API responses
  profile: UserProfile;
  createdAt: string;
  updatedAt: string;
}

// Zod schema for syntactic user creation validation
export const CreateUserSchema = z.object({
  name: z.string().min(2, { message: "Name must be at least 2 characters long" }),
  email: z.string().email({ message: "Invalid email format" }),
  password: z.string().min(6, { message: "Password must be at least 6 characters long" }),
  profile: z.object({
    role: z.enum(['user', 'admin']).default('user'),
    bio: z.string().optional(),
    avatar: z.string().url({ message: "Avatar must be a valid URL" }).optional()
  }).default({ role: 'user' })
});

// Zod schema for user update validation
export const UpdateUserSchema = z.object({
  name: z.string().min(2).optional(),
  email: z.string().email().optional(),
  password: z.string().min(6).optional(),
  profile: z.object({
    role: z.enum(['user', 'admin']).optional(),
    bio: z.string().optional(),
    avatar: z.string().url().optional()
  }).optional()
});

// Zod schema for login validation
export const LoginSchema = z.object({
  email: z.string().email({ message: "Invalid email format" }),
  password: z.string().min(1, { message: "Password is required" })
});
