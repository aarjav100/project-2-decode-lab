import { Post } from '../models/post.model';
import { BaseRepository } from './base.repository';

export class PostRepository implements BaseRepository<Post> {
  private posts: Map<number, Post> = new Map();
  private currentId = 1;

  constructor() {
    this.seedInitialPosts();
  }

  private seedInitialPosts() {
    const now = new Date().toISOString();
    
    // Post by Martina
    this.posts.set(1, {
      id: 1,
      userId: 101,
      title: 'Decoupling Architecture: Skin vs Nerves',
      content: 'In modern software design, decoupling your visual presentation (frontend skin) from your backend business engine (nerves) is vital for logical consistency. A strong API contracts validation layout guarantees that errors are caught early at the blood-brain barrier before polluting your databases.',
      createdAt: now,
      updatedAt: now
    });

    this.posts.set(2, {
      id: 2,
      userId: 101,
      title: 'The Gatekeeper Rule in Practice',
      content: 'Always assume inputs from clients are malicious or malformed. By utilizing schema-based syntactic validation at the entry gateway and business-oriented semantic validation at the services layer, we create an autonomic shield defending the server against unexpected 500 status codes.',
      createdAt: now,
      updatedAt: now
    });

    // Post by Bob
    this.posts.set(3, {
      id: 3,
      userId: 102,
      title: 'Express and Zod Integration',
      content: 'Zod makes Express request body validation simple and fully typed. It parses request bodies at runtime and throws clear validation schemas, allowing Express endpoints to focus only on clean business logic execution.',
      createdAt: now,
      updatedAt: now
    });

    this.currentId = 4;
  }

  async findAll(): Promise<Post[]> {
    return Array.from(this.posts.values());
  }

  async findById(id: number): Promise<Post | null> {
    const post = this.posts.get(id);
    return post ? { ...post } : null;
  }

  async findByUserId(userId: number): Promise<Post[]> {
    return Array.from(this.posts.values()).filter(p => p.userId === userId);
  }

  async create(item: Omit<Post, 'id' | 'createdAt' | 'updatedAt'>): Promise<Post> {
    const id = this.currentId++;
    const now = new Date().toISOString();

    const newPost: Post = {
      id,
      userId: item.userId,
      title: item.title,
      content: item.content,
      createdAt: now,
      updatedAt: now
    };

    this.posts.set(id, newPost);
    return newPost;
  }

  async update(id: number, item: Partial<Post>): Promise<Post | null> {
    const existingPost = this.posts.get(id);
    if (!existingPost) return null;

    const now = new Date().toISOString();
    const updatedPost: Post = {
      ...existingPost,
      ...item,
      id, // ensure ID cannot be altered
      userId: existingPost.userId, // ensure ownership cannot be altered
      updatedAt: now
    };

    this.posts.set(id, updatedPost);
    return updatedPost;
  }

  async delete(id: number): Promise<boolean> {
    return this.posts.delete(id);
  }

  async deleteByUserId(userId: number): Promise<void> {
    const postsToDelete = Array.from(this.posts.values()).filter(p => p.userId === userId);
    for (const post of postsToDelete) {
      this.posts.delete(post.id);
    }
  }
}

export const postRepository = new PostRepository();
