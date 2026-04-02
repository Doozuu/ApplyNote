import * as Sentry from '@sentry/nextjs'

function getServerSentryOptions() {
  return {
    dsn: process.env.SENTRY_DSN ?? process.env.NEXT_PUBLIC_SENTRY_DSN,
    enabled: Boolean(process.env.SENTRY_DSN ?? process.env.NEXT_PUBLIC_SENTRY_DSN),
    environment: process.env.SENTRY_ENVIRONMENT ?? process.env.NODE_ENV,
    tracesSampleRate: Number(
      process.env.SENTRY_TRACES_SAMPLE_RATE ??
        process.env.NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE ??
        '0',
    ),
    sendDefaultPii: false,
    debug: false,
  }
}

export async function register() {
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    Sentry.init(getServerSentryOptions())
  }

  if (process.env.NEXT_RUNTIME === 'edge') {
    Sentry.init(getServerSentryOptions())
  }
}

export const onRequestError = Sentry.captureRequestError
