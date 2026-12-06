import { describe, expect, it, vi } from 'vitest';
import { Admin } from '../entities/Admin.js';
import { AuthService } from '../services/AuthService.js';
import type { IAdminRepository } from '../repositories/interfaces/IAdminRepository.js';
import type { RedisClient } from '../redis/RedisClient.js';
import type { SecurityService } from '../services/SecurityService.js';
import { PasswordHasher } from '../utils/PasswordHasher.js';
import { JwtUtil } from '../utils/JwtUtil.js';

describe('AuthService', () => {
  const buildDeps = async () => {
    const hasher = new PasswordHasher();
    const passwordHash = await hasher.hashPassword('StrongPass!2026');
    const admin = new Admin({
      id: 1,
      email: 'admin@themargin.editorial',
      passwordHash,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const adminRepo = {
      findByEmail: vi.fn().mockResolvedValue(admin),
      findById: vi.fn().mockResolvedValue(admin),
      create: vi.fn(),
      updateCredentials: vi.fn(),
    } as unknown as IAdminRepository;

    const store = new Map<string, string>();
    const redisMock = {
      get: vi.fn(async (k: string) => store.get(k) ?? null),
      set: vi.fn(async (k: string, v: string) => {
        store.set(k, v);
        return 'OK';
      }),
      del: vi.fn(async (k: string) => {
        store.delete(k);
        return 1;
      }),
    };
    const redisClient = {
      getClient: () => redisMock,
    } as unknown as RedisClient;

    const securityService = {
      is2faEnabled: vi.fn().mockResolvedValue(false),
      verify2fa: vi.fn().mockResolvedValue(true),
      registerSession: vi.fn().mockResolvedValue(undefined),
    } as unknown as SecurityService;

    const service = new AuthService(
      adminRepo,
      redisClient,
      hasher,
      new JwtUtil(),
      securityService,
    );

    return { service, securityService, store };
  };

  it('logs in with valid credentials and registers an active session', async () => {
    const { service, securityService } = await buildDeps();
    const res = await service.login({
      email: 'admin@themargin.editorial',
      password: 'StrongPass!2026',
    });

    expect(res.accessToken).toBeTruthy();
    expect(res.refreshToken).toBeTruthy();
    expect(res.admin.email).toBe('admin@themargin.editorial');
    expect(securityService.registerSession).toHaveBeenCalledTimes(1);
  });

  it('rejects invalid password', async () => {
    const { service } = await buildDeps();
    await expect(
      service.login({
        email: 'admin@themargin.editorial',
        password: 'wrong-password',
      }),
    ).rejects.toThrow('Invalid email or password');
  });

  it('enforces 2FA when enabled for admin', async () => {
    const { service, securityService } = await buildDeps();
    vi.mocked(securityService.is2faEnabled).mockResolvedValue(true);

    await expect(
      service.login({
        email: 'admin@themargin.editorial',
        password: 'StrongPass!2026',
      }),
    ).rejects.toThrow('Two-factor authentication code required');
  });
});
