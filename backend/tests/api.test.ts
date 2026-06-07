import request from 'supertest';
import { app } from '../src/app';

describe('DecodeLabs Project 2 Backend API Integration Tests', () => {
  let adminToken = '';
  let userToken = '';
  let newlyCreatedUserId = 0;

  beforeAll(async () => {
    // Generate valid tokens using the login endpoint
    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@decodelabs.com', password: 'admin123' });
    adminToken = adminLogin.body.data.token;

    const userLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'user@decodelabs.com', password: 'user123' });
    userToken = userLogin.body.data.token;
  });

  describe('Authentication Endpoint (POST /api/auth/login)', () => {
    it('should authenticate successfully with correct credentials', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'admin@decodelabs.com', password: 'admin123' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty('token');
      expect(res.body.data.user.email).toBe('admin@decodelabs.com');
    });

    it('should reject authentication with incorrect credentials (401 Unauthorized)', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'admin@decodelabs.com', password: 'wrongpassword' });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe('Unauthorized');
    });
  });

  describe('User Registration (POST /api/users) - Syntactic & Semantic Validation', () => {
    it('should create a new user with valid data (201 Created)', async () => {
      const res = await request(app)
        .post('/api/users')
        .send({
          name: 'Integration Test User',
          email: 'test@decodelabs.com',
          password: 'password123',
          profile: {
            role: 'user',
            bio: 'Created via automated integration tests.'
          }
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe('Integration Test User');
      expect(res.body.data).not.toHaveProperty('password');
      newlyCreatedUserId = res.body.data.id;
    });

    it('should block creation with invalid schema fields (400 Bad Request - Syntactic)', async () => {
      const res = await request(app)
        .post('/api/users')
        .send({
          name: 'Short',
          email: 'not-an-email',
          password: '12', // too short
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe('Syntactic Validation Failed');
      expect(res.body.details.length).toBeGreaterThan(0);
    });

    it('should block creation with duplicate email address (400 Bad Request - Semantic)', async () => {
      const res = await request(app)
        .post('/api/users')
        .send({
          name: 'Duplicate Bob',
          email: 'user@decodelabs.com', // Pre-seeded email
          password: 'password123'
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error).toBe('Semantic Validation Failed');
      expect(res.body.message).toContain('already registered');
    });
  });

  describe('Protected User List Retrieval (GET /api/users)', () => {
    it('should block requests lacking authentication credentials (401)', async () => {
      const res = await request(app).get('/api/users');
      expect(res.status).toBe(401);
    });

    it('should retrieve list of users when authenticated', async () => {
      const res = await request(app)
        .get('/api/users')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBeGreaterThan(0);
    });

    it('should support search query parameters filtering', async () => {
      const res = await request(app)
        .get('/api/users')
        .query({ search: 'Martina' })
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.some((u: any) => u.name === 'Martina Plantijn')).toBe(true);
      expect(res.body.data.every((u: any) => u.name.includes('Martina'))).toBe(true);
    });
  });

  describe('User Operations By ID (GET, PUT, DELETE)', () => {
    it('should retrieve user info by valid ID (200 OK)', async () => {
      const res = await request(app)
        .get('/api/users/101')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.name).toBe('Martina Plantijn');
    });

    it('should return 404 for non-existent user ID', async () => {
      const res = await request(app)
        .get('/api/users/999')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(404);
    });

    it('should allow profile owner to update their own profile (200 OK)', async () => {
      const res = await request(app)
        .put('/api/users/102') // Bob's ID
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          name: 'Developer Bob Updated',
          profile: { bio: 'Writing tests.' }
        });

      expect(res.status).toBe(200);
      expect(res.body.data.name).toBe('Developer Bob Updated');
      expect(res.body.data.profile.bio).toBe('Writing tests.');
    });

    it('should block non-owners from updating profiles (403 Forbidden)', async () => {
      const res = await request(app)
        .put('/api/users/101') // Martina's ID (Admin)
        .set('Authorization', `Bearer ${userToken}`) // Authenticated as standard User (Bob)
        .send({ name: 'Hack Attack' });

      expect(res.status).toBe(403);
      expect(res.body.error).toBe('Forbidden');
    });

    it('should block non-admins from deleting profiles (403 Forbidden)', async () => {
      const res = await request(app)
        .delete(`/api/users/${newlyCreatedUserId}`)
        .set('Authorization', `Bearer ${userToken}`); // standard user role

      expect(res.status).toBe(403);
    });

    it('should allow admin to delete users (204 No Content)', async () => {
      const res = await request(app)
        .delete(`/api/users/${newlyCreatedUserId}`)
        .set('Authorization', `Bearer ${adminToken}`); // admin role

      expect(res.status).toBe(204);
    });
  });

  describe('Post Sub-Resources (GET, POST)', () => {
    it('should retrieve posts written by a user', async () => {
      const res = await request(app)
        .get('/api/users/101/posts')
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.length).toBeGreaterThan(0);
      expect(res.body.data[0].userId).toBe(101);
    });

    it('should allow post creation by owner (201 Created)', async () => {
      const res = await request(app)
        .post('/api/users/102/posts')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          title: 'Test Post Title',
          content: 'This post is written during integration testing.'
        });

      expect(res.status).toBe(201);
      expect(res.body.data.title).toBe('Test Post Title');
    });
  });

  describe('Circuit Breaker Resilience Boundaries', () => {
    it('should execute successfully when service is healthy (CLOSED state)', async () => {
      const res = await request(app).get('/api/external/simulate');
      expect(res.status).toBe(200);
      expect(res.body.circuitState).toBe('CLOSED');
      expect(res.body.data.message).toContain('healthy');
    });

    it('should trip open and block requests when failures exceed threshold', async () => {
      // 1. Toggle service status to down
      await request(app).post('/api/external/toggle');

      // 2. Trigger failures to exceed threshold of 3
      await request(app).get('/api/external/simulate'); // failure 1 -> 502
      await request(app).get('/api/external/simulate'); // failure 2 -> 502
      await request(app).get('/api/external/simulate'); // failure 3 -> Trips to OPEN -> returns 502 or 503

      // 4. Any subsequent requests must be blocked immediately (503 Service Unavailable)
      const res = await request(app).get('/api/external/simulate');
      expect(res.status).toBe(503);
      expect(res.body.error).toBe('Service Unavailable');
      expect(res.body.message).toContain('blocked');

      // 5. Restore external service health back to normal
      await request(app).post('/api/external/toggle');
    });
  });
});
