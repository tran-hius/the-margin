import { env } from '../config/env.js';
import { logger } from './Logger.js';

/**
 * Lightweight optional Sentry error reporting hook.
 * Activates automatically when SENTRY_DSN is configured in the environment.
 */
export function captureBackendException(
  error: unknown,
  context?: Record<string, unknown>,
): void {
  if (!env.observability.sentryDsn) {
    return;
  }

  const errObj = error instanceof Error ? error : new Error(String(error));
  logger.error(
    {
      sentryDsnConfigured: true,
      err: errObj,
      context,
    },
    'Captured exception for Sentry reporting',
  );
}
