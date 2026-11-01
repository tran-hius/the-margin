import argon2 from 'argon2';
import crypto from 'node:crypto';

export class PasswordHasher {
  public async hashPassword(plainPassword: string): Promise<string> {
    return argon2.hash(plainPassword, {
      type: argon2.argon2id,
      memoryCost: 65536,
      timeCost: 3,
      parallelism: 4,
    });
  }

  public async verifyPassword(
    passwordHash: string,
    plainPassword: string,
  ): Promise<boolean> {
    return argon2.verify(passwordHash, plainPassword);
  }

  public hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  public generateCsrfToken(): string {
    return crypto.randomBytes(32).toString('hex');
  }
}
