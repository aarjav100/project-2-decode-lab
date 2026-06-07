import bcrypt from 'bcryptjs';
import { User, CreateUserSchema } from '../models/user.model';
import { BaseRepository } from './base.repository';

export class UserRepository implements BaseRepository<User> {
  private users: Map<number, User> = new Map();
  private currentId = 1;

  constructor() {
    this.seedInitialUsers();
  }

  private seedInitialUsers() {
    // Admin user setup
    const hashedAdminPassword = bcrypt.hashSync('admin123', 10);
    this.users.set(101, {
      id: 101,
      name: 'Martina Plantijn',
      email: 'admin@decodelabs.com',
      password: hashedAdminPassword,
      profile: {
        role: 'admin',
        bio: 'Lead Architect at DecodeLabs, keeping the nerves steady.',
        avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150'
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    // Standard user setup
    const hashedUserPassword = bcrypt.hashSync('user123', 10);
    this.users.set(102, {
      id: 102,
      name: 'Developer Bob',
      email: 'user@decodelabs.com',
      password: hashedUserPassword,
      profile: {
        role: 'user',
        bio: 'Junior Backend Dev ready to build RESTful routes.',
        avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150'
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    this.currentId = 103;
  }


  async findAll(): Promise<User[]> {
    // Return copy of users without password property
    return Array.from(this.users.values()).map(user => {
      const { password, ...userWithoutPassword } = user;
      return userWithoutPassword as User;
    });
  }

  async findById(id: number): Promise<User | null> {
    const user = this.users.get(id);
    if (!user) return null;
    const { password, ...userWithoutPassword } = user;
    return userWithoutPassword as User;
  }

  async findByIdWithPassword(id: number): Promise<User | null> {
    const user = this.users.get(id);
    return user ? { ...user } : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const user = Array.from(this.users.values()).find(
      u => u.email.toLowerCase() === email.toLowerCase()
    );
    return user ? { ...user } : null;
  }

  async create(item: Omit<User, 'id' | 'createdAt' | 'updatedAt'>): Promise<User> {
    const id = this.currentId++;
    const now = new Date().toISOString();
    
    // Hash password if provided
    let hashedPassword = '';
    if (item.password) {
      hashedPassword = await bcrypt.hash(item.password, 10);
    }

    const newUser: User = {
      id,
      name: item.name,
      email: item.email,
      password: hashedPassword,
      profile: item.profile,
      createdAt: now,
      updatedAt: now
    };

    this.users.set(id, newUser);

    const { password, ...userWithoutPassword } = newUser;
    return userWithoutPassword as User;
  }

  async update(id: number, item: Partial<User>): Promise<User | null> {
    const existingUser = this.users.get(id);
    if (!existingUser) return null;

    const now = new Date().toISOString();
    
    let hashedPassword = existingUser.password;
    if (item.password) {
      hashedPassword = await bcrypt.hash(item.password, 10);
    }

    const updatedUser: User = {
      ...existingUser,
      ...item,
      password: hashedPassword,
      profile: {
        ...existingUser.profile,
        ...(item.profile || {})
      },
      id, // ensure ID cannot be altered
      updatedAt: now
    };

    this.users.set(id, updatedUser);

    const { password, ...userWithoutPassword } = updatedUser;
    return userWithoutPassword as User;
  }

  async delete(id: number): Promise<boolean> {
    return this.users.delete(id);
  }
}

// Export a single instance to act as our data store singleton
export const userRepository = new UserRepository();
