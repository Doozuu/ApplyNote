'use client'

import { useState } from 'react'

interface Props {
  error?: string
}

export function LoginNotifications({ error }: Props) {
  const [bannerVisible, setBannerVisible] = useState(!!error)
  const title =
    error === 'magic_link_expired'
      ? '이메일 링크를 다시 확인해주세요.'
      : '로그인에 실패했어요.'
  const description =
    error === 'magic_link_expired'
      ? '이메일 링크가 만료되었거나 이미 사용되었어요. 새 로그인 링크를 다시 받아주세요.'
      : '다시 시도해주세요.'

  return (
    <>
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
            <strong className="font-semibold">{title}</strong>{' '}
            {description}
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
    </>
  )
}
