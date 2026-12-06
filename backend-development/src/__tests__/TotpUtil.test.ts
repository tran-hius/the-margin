import { describe, expect, it } from 'vitest';
import { TotpUtil } from '../utils/TotpUtil.js';

describe('TotpUtil (RFC 6238)', () => {
  it('generates and verifies a 6-digit code for the same time step', () => {
    const secret = TotpUtil.generateSecret();
    const now = 1_700_000_000_000;
    const code = TotpUtil.generateCode(secret, now);

    expect(code).toMatch(/^\d{6}$/);
    expect(TotpUtil.verifyCode(secret, code, now)).toBe(true);
    expect(TotpUtil.verifyCode(secret, code, now + 30_000, 1)).toBe(true);
    expect(TotpUtil.verifyCode(secret, code, now + 120_000, 1)).toBe(false);
    expect(TotpUtil.verifyCode(secret, '000000', now, 0)).toBe(
      code === '000000',
    );
  });

  it('builds a valid otpauth URI and unique backup codes', () => {
    const secret = TotpUtil.generateSecret();
    const uri = TotpUtil.buildOtpAuthUri(secret, 'admin@themargin.editorial');
    expect(uri).toContain('otpauth://totp/');
    expect(uri).toContain(`secret=${secret}`);

    const backups = TotpUtil.generateBackupCodes(8);
    expect(backups).toHaveLength(8);
    expect(new Set(backups).size).toBe(8);
    expect(TotpUtil.hashBackupCode(backups[0])).toHaveLength(64);
  });
});
