import React, { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, ShieldOff, KeyRound, Laptop, LogOut } from 'lucide-react';
import { API_CONFIG } from '../../config/api.config';
import { apiClient } from '../../services/apiClient';
import { useToast } from '../../context/ToastContext';

interface TwoFaStatus {
  enabled: boolean;
  enabledAt: string | null;
  remainingBackupCodes: number;
}

interface TwoFaSetupPayload {
  secret: string;
  otpauthUrl: string;
  backupCodes: string[];
}

interface ActiveSession {
  familyId: string;
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
  lastActiveAt: string;
}

async function securityFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = apiClient.getAccessToken();
  const csrf = document.cookie
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith('csrf_token='))
    ?.split('=')[1];

  const headers: Record<string, string> = {
    ...(init.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(csrf ? { 'X-CSRF-Token': decodeURIComponent(csrf) } : {}),
  };

  const res = await fetch(`${API_CONFIG.baseUrl}${path}`, {
    ...init,
    credentials: 'include',
    headers,
  });
  const payload = (await res.json()) as {
    success: boolean;
    message?: string;
    data: T;
  };
  if (!res.ok || !payload.success) {
    throw new Error(payload.message || `Request failed (${res.status})`);
  }
  return payload.data;
}

export const SecurityPanel: React.FC = () => {
  const { showToast } = useToast();
  const [status, setStatus] = useState<TwoFaStatus>({
    enabled: false,
    enabledAt: null,
    remainingBackupCodes: 0,
  });
  const [setupData, setSetupData] = useState<TwoFaSetupPayload | null>(null);
  const [totpInput, setTotpInput] = useState('');
  const [sessions, setSessions] = useState<ActiveSession[]>([]);
  const [busy, setBusy] = useState(false);

  const loadSecurityState = useCallback(async () => {
    try {
      const [s, sess] = await Promise.all([
        securityFetch<TwoFaStatus>('/security/2fa/status'),
        securityFetch<ActiveSession[]>('/security/sessions'),
      ]);
      setStatus(s);
      setSessions(sess);
    } catch {
      // ignore when backend offline
    }
  }, []);

  useEffect(() => {
    void loadSecurityState();
  }, [loadSecurityState]);

  const handleStartSetup = async () => {
    setBusy(true);
    try {
      const data = await securityFetch<TwoFaSetupPayload>(
        '/security/2fa/setup',
        { method: 'POST' },
      );
      setSetupData(data);
    } catch (err) {
      showToast({
        type: 'error',
        title: '2FA Setup Failed',
        message: err instanceof Error ? err.message : 'Unable to start setup',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleEnable2fa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!totpInput.trim()) return;
    setBusy(true);
    try {
      await securityFetch('/security/2fa/enable', {
        method: 'POST',
        body: JSON.stringify({ code: totpInput.trim() }),
      });
      setSetupData(null);
      setTotpInput('');
      showToast({
        type: 'success',
        title: '2FA Enabled',
        message: 'Two-factor authentication is now active for your account.',
      });
      void loadSecurityState();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Verification Failed',
        message: err instanceof Error ? err.message : 'Invalid code',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDisable2fa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!totpInput.trim()) return;
    setBusy(true);
    try {
      await securityFetch('/security/2fa/disable', {
        method: 'POST',
        body: JSON.stringify({ code: totpInput.trim() }),
      });
      setTotpInput('');
      showToast({
        type: 'info',
        title: '2FA Disabled',
        message: 'Two-factor authentication has been turned off.',
      });
      void loadSecurityState();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Disable Failed',
        message: err instanceof Error ? err.message : 'Invalid code',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleRevokeSession = async (familyId: string) => {
    try {
      await securityFetch(`/security/sessions/${encodeURIComponent(familyId)}`, {
        method: 'DELETE',
      });
      showToast({
        type: 'info',
        title: 'Session Revoked',
        message: 'The selected device session has been terminated.',
      });
      void loadSecurityState();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Revoke Failed',
        message: err instanceof Error ? err.message : 'Unable to revoke session',
      });
    }
  };

  const handleRevokeAll = async () => {
    try {
      await securityFetch('/security/sessions', { method: 'DELETE' });
      showToast({
        type: 'info',
        title: 'All Sessions Revoked',
        message: 'All active refresh tokens have been invalidated.',
      });
      void loadSecurityState();
    } catch (err) {
      showToast({
        type: 'error',
        title: 'Revoke Failed',
        message: err instanceof Error ? err.message : 'Unable to revoke sessions',
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* 2FA Card */}
      <section className="bg-[#FFFFFF] border border-[#E4E4DC] p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-[#EDEDE6] pb-3">
          <div className="flex items-center gap-2">
            {status.enabled ? (
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
            ) : (
              <ShieldOff className="w-5 h-5 text-[#C93B2B]" />
            )}
            <h3 className="text-sm font-bold uppercase tracking-wider font-editorial-sans text-[#111215]">
              Two-Factor Authentication (TOTP)
            </h3>
          </div>
          <span
            className={`px-2 py-0.5 text-[10px] font-editorial-mono uppercase border ${
              status.enabled
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-zinc-100 text-zinc-700 border-zinc-200'
            }`}
          >
            {status.enabled ? 'Enabled' : 'Disabled'}
          </span>
        </div>

        {!status.enabled && !setupData && (
          <div className="space-y-3">
            <p className="text-xs font-editorial-serif text-[#585960]">
              Protect your Editorial Studio with Google Authenticator, Authy, or
              1Password TOTP codes plus single-use recovery backup codes.
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleStartSetup()}
              className="px-4 py-2 bg-[#111215] hover:bg-[#C93B2B] text-white text-xs font-semibold uppercase tracking-wider inline-flex items-center gap-2 cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Set Up 2FA</span>
            </button>
          </div>
        )}

        {setupData && (
          <form onSubmit={handleEnable2fa} className="space-y-4">
            <div className="p-4 bg-[#FBFBF9] border border-[#E4E4DC] space-y-2 text-xs font-editorial-mono">
              <div>
                <span className="text-[#8E8F96] block uppercase text-[10px]">
                  Secret Key (Manual Entry)
                </span>
                <code className="text-[#111215] font-bold break-all">
                  {setupData.secret}
                </code>
              </div>
              <div>
                <span className="text-[#8E8F96] block uppercase text-[10px]">
                  OTPAuth URI
                </span>
                <code className="text-[#585960] text-[11px] break-all">
                  {setupData.otpauthUrl}
                </code>
              </div>
              <div>
                <span className="text-[#C93B2B] block uppercase text-[10px] font-bold">
                  Backup Recovery Codes (Save these safely)
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 pt-1">
                  {setupData.backupCodes.map((code) => (
                    <span
                      key={code}
                      className="px-2 py-1 bg-[#FFFFFF] border border-[#E4E4DC] text-center"
                    >
                      {code}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={totpInput}
                onChange={(e) => setTotpInput(e.target.value)}
                placeholder="Enter 6-digit code"
                className="bg-[#FBFBF9] border border-[#E4E4DC] px-3 py-2 text-xs font-editorial-mono text-[#111215]"
              />
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 bg-[#C93B2B] hover:bg-[#A82E20] text-white text-xs font-semibold uppercase tracking-wider cursor-pointer"
              >
                Verify & Enable
              </button>
            </div>
          </form>
        )}

        {status.enabled && (
          <form onSubmit={handleDisable2fa} className="space-y-3">
            <p className="text-xs font-editorial-mono text-[#585960]">
              Remaining backup codes: {status.remainingBackupCodes}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={totpInput}
                onChange={(e) => setTotpInput(e.target.value)}
                placeholder="Enter 2FA or backup code to disable"
                className="bg-[#FBFBF9] border border-[#E4E4DC] px-3 py-2 text-xs font-editorial-mono text-[#111215]"
              />
              <button
                type="submit"
                disabled={busy}
                className="px-4 py-2 bg-zinc-200 hover:bg-[#C93B2B] hover:text-white text-[#111215] text-xs font-semibold uppercase tracking-wider cursor-pointer"
              >
                Disable 2FA
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Active Sessions Card */}
      <section className="bg-[#FFFFFF] border border-[#E4E4DC] p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-[#EDEDE6] pb-3">
          <div className="flex items-center gap-2">
            <Laptop className="w-4 h-4 text-[#C93B2B]" />
            <h3 className="text-sm font-bold uppercase tracking-wider font-editorial-sans text-[#111215]">
              Active Sessions ({sessions.length})
            </h3>
          </div>
          {sessions.length > 0 && (
            <button
              type="button"
              onClick={() => void handleRevokeAll()}
              className="px-3 py-1 bg-[#FDF2F0] text-[#C93B2B] border border-[#F2C5C0] hover:bg-[#C93B2B] hover:text-white text-[11px] font-semibold uppercase tracking-wider inline-flex items-center gap-1 cursor-pointer"
            >
              <LogOut className="w-3 h-3" />
              <span>Sign Out All Devices</span>
            </button>
          )}
        </div>

        {sessions.length === 0 ? (
          <p className="text-xs font-editorial-mono text-[#8E8F96]">
            No active Redis sessions recorded.
          </p>
        ) : (
          <div className="divide-y divide-[#EDEDE6]">
            {sessions.map((s) => (
              <div
                key={s.familyId}
                className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-editorial-mono text-[#111215] font-semibold truncate max-w-md">
                    {s.userAgent || 'Unknown device'}
                  </div>
                  <div className="text-[11px] font-editorial-mono text-[#8E8F96]">
                    IP: {s.ip || 'unknown'} · Started{' '}
                    {new Date(s.createdAt).toLocaleString()}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleRevokeSession(s.familyId)}
                  className="px-2.5 py-1 border border-[#E4E4DC] hover:border-[#C93B2B] text-[#585960] hover:text-[#C93B2B] text-[11px] uppercase tracking-wider cursor-pointer"
                >
                  Revoke
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
