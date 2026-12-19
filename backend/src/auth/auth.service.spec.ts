import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Role, User } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 'u1',
    name: 'Alice',
    email: 'alice@example.com',
    passwordHash: 'hash',
    role: Role.USER,
    createdAt: new Date('2026-01-01'),
    updatedAt: new Date('2026-01-01'),
    ...overrides,
  };
}

describe('AuthService', () => {
  let service: AuthService;
  let users: {
    findByEmail: jest.Mock;
    findById: jest.Mock;
    create: jest.Mock;
  };
  let jwt: { sign: jest.Mock };

  beforeEach(() => {
    users = {
      findByEmail: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
    };
    jwt = { sign: jest.fn().mockReturnValue('signed.jwt.token') };
    service = new AuthService(
      users as unknown as UsersService,
      jwt as unknown as JwtService,
    );
  });

  describe('register', () => {
    it('hashes the password, creates a USER, and never returns the hash', async () => {
      users.findByEmail.mockResolvedValue(null);
      users.create.mockImplementation(async (data) =>
        makeUser({ ...data, id: 'new' }),
      );

      const res = await service.register({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'supersecret',
      });

      const createArg = users.create.mock.calls[0][0];
      expect(createArg.role).toBe(Role.USER);
      expect(createArg.passwordHash).not.toBe('supersecret');
      expect(await bcrypt.compare('supersecret', createArg.passwordHash)).toBe(
        true,
      );

      expect(res.token).toBe('signed.jwt.token');
      expect(res.user).not.toHaveProperty('passwordHash');
      expect(res.user.role).toBe(Role.USER);
    });

    it('rejects a duplicate email', async () => {
      users.findByEmail.mockResolvedValue(makeUser());
      await expect(
        service.register({
          name: 'Alice',
          email: 'alice@example.com',
          password: 'supersecret',
        }),
      ).rejects.toBeInstanceOf(ConflictException);
    });
  });

  describe('login', () => {
    it('returns a token for valid credentials', async () => {
      const passwordHash = await bcrypt.hash('supersecret', 10);
      users.findByEmail.mockResolvedValue(makeUser({ passwordHash }));

      const res = await service.login({
        email: 'alice@example.com',
        password: 'supersecret',
      });

      expect(res.token).toBe('signed.jwt.token');
      expect(res.user.email).toBe('alice@example.com');
      expect(jwt.sign).toHaveBeenCalledWith(
        expect.objectContaining({ sub: 'u1', role: Role.USER }),
      );
    });

    it('rejects a wrong password', async () => {
      const passwordHash = await bcrypt.hash('the-right-one', 10);
      users.findByEmail.mockResolvedValue(makeUser({ passwordHash }));
      await expect(
        service.login({ email: 'alice@example.com', password: 'wrong-pass' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('rejects an unknown email without revealing it', async () => {
      users.findByEmail.mockResolvedValue(null);
      await expect(
        service.login({ email: 'ghost@example.com', password: 'whatever12' }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });
});
