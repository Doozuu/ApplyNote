'use client'

import { useEffect, useState } from 'react'

interface Props {
  error?: string
  merged?: string
}

export function LoginNotifications({ error, merged }: Props) {
  const [bannerVisible, setBannerVisible] = useState(!!error)
  const [toastVisible, setToastVisible] = useState(false)
  const [toastFading, setToastFading] = useState(false)

  useEffect(() => {
    if (!merged) return
    setToastVisible(true)
    // 3초 후 fade out 시작
    const fadeTimer = setTimeout(() => setToastFading(true), 3000)
    // fade out 후 제거
    const removeTimer = setTimeout(() => setToastVisible(false), 3300)
    return () => {
      clearTimeout(fadeTimer)
      clearTimeout(removeTimer)
    }
  }, [merged])

  const isExpired = error === 'expired'

  return (
    <>
      {/* 링크 만료 에러 배너 */}
      {bannerVisible && (
        <div
          className="fixed left-0 right-0 z-[90] flex items-center gap-2.5 border-b border-[#FCA5A5] bg-[#FEF2F2] px-10 py-3 text-[13px] text-[#DC2626]"
          style={{
            top: '56px',
            animation: 'slideDown 250ms ease',
          }}
        >
          <style>{`
            @keyframes slideDown {
              from { transform: translateY(-100%); opacity: 0; }
              to { transform: translateY(0); opacity: 1; }
            }
          `}</style>
          {/* 경고 아이콘 */}
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="shrink-0">
            <circle cx="8" cy="8" r="7" stroke="currentColor" strokeWidth="1.5" />
            <path d="M8 4.5v4M8 10.5v1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <span>
            <strong className="font-semibold">
              {isExpired ? '로그인 링크가 만료되었어요.' : '로그인에 실패했어요.'}
            </strong>{' '}
            {isExpired
              ? '보안을 위해 링크는 10분 후 만료됩니다. 이메일을 다시 입력하면 새 링크를 보내드릴게요.'
              : '다시 시도하거나 다른 방법으로 로그인해주세요.'}
          </span>
          <button
            onClick={() => setBannerVisible(false)}
            aria-label="닫기"
            className="ml-auto cursor-pointer bg-transparent p-0.5 text-[16px] leading-none text-[#DC2626] opacity-70 hover:opacity-100"
          >
            ×
          </button>
        </div>
      )}

      {/* 계정 연결 토스트 */}
      {toastVisible && (
        <div
          className="pointer-events-none fixed bottom-8 left-1/2 z-[200] flex items-center gap-2 rounded-xl bg-[#0F1117] px-5 py-3 text-[13px] text-white shadow-[0_8px_32px_rgba(0,0,0,0.18)]"
          style={{
            transform: 'translateX(-50%)',
            whiteSpace: 'nowrap',
            animation: toastFading
              ? 'toastOut 300ms ease forwards'
              : 'toastIn 300ms ease',
          }}
        >
          <style>{`
            @keyframes toastIn {
              from { transform: translateX(-50%) translateY(16px); opacity: 0; }
              to { transform: translateX(-50%) translateY(0); opacity: 1; }
            }
            @keyframes toastOut {
              from { transform: translateX(-50%) translateY(0); opacity: 1; }
              to { transform: translateX(-50%) translateY(16px); opacity: 0; }
            }
          `}</style>
          <span>🔗</span>
          <span>동일한 이메일의 계정이 연결되었어요</span>
        </div>
      )}
    </>
  )
}
