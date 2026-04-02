'use client'

import { useEffect } from 'react'
import * as Sentry from '@sentry/nextjs'

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    Sentry.captureException(error)
  }, [error])

  return (
    <html lang="ko">
      <body>
        <div className="flex min-h-screen items-center justify-center bg-[var(--color-surface)] px-6">
          <div className="w-full max-w-[420px] rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-white p-8 text-center shadow-[0_4px_24px_rgba(15,17,23,0.08)]">
            <div className="mb-3 text-[14px] font-semibold text-[var(--color-text-tertiary)]">
              오류가 발생했습니다
            </div>
            <h2 className="mb-2 text-[20px] font-bold text-[var(--color-text-primary)]">
              잠시 후 다시 시도해 주세요
            </h2>
            <p className="mb-6 text-[14px] leading-6 text-[var(--color-text-secondary)]">
              문제가 계속되면 새로고침하거나 잠시 후 다시 접속해 주세요.
            </p>
            <button
              type="button"
              onClick={reset}
              className="inline-flex h-10 items-center justify-center rounded-[var(--radius)] bg-[var(--color-primary)] px-5 text-[13.5px] font-semibold text-white transition-colors hover:bg-[var(--color-primary-hover)]"
            >
              다시 시도
            </button>
          </div>
        </div>
      </body>
    </html>
  )
}
