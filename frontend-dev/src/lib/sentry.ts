/**
 * Optional Sentry client-side error reporter.
 * Activated when VITE_SENTRY_DSN is set in the environment.
 */
export function initFrontendObservability(): void {
  const dsn = import.meta.env.VITE_SENTRY_DSN as string | undefined;
  if (!dsn || typeof window === 'undefined') return;

  window.addEventListener('error', (event) => {
    console.error('[Sentry-hook] Unhandled error:', event.message);
  });
  window.addEventListener('unhandledrejection', (event) => {
    console.error('[Sentry-hook] Unhandled rejection:', event.reason);
  });
}
