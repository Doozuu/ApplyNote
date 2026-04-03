'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export function AuthForm() {
  const router = useRouter()
  const [supabase] = useState(() => createClient())
  const [isIosBrowser, setIsIosBrowser] = useState(false)

  useEffect(() => {
    let isMounted = true

    const redirectIfAuthenticated = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (isMounted && user) {
        router.replace('/dashboard')
      }
    }

    void redirectIfAuthenticated()

    return () => {
      isMounted = false
    }
  }, [router, supabase])

  const handleGoogleLogin = async () => {
    const isInAppBrowser = () => {
      const ua = navigator.userAgent
      return /KAKAOTALK|Instagram|FBAN|FBAV|Line|NAVER|EVERYTIME/i.test(ua)
    }

    if (isInAppBrowser()) {
      alert('원활한 로그인을 위해 Chrome 또는 Safari에서 열어주세요.')
      return
    }

    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/api/auth/callback` },
    })
  }

  return (
    <div className="flex flex-col gap-0">
      {/* 제목 */}
      <div className="mb-8 text-center">
        <h1 className="text-[22px] font-bold tracking-[-0.4px] text-[var(--color-text-primary)]">
          지원 관리를 시작하세요
        </h1>
        <p className="mt-1.5 text-[var(--font-size-lg)] leading-relaxed text-[var(--color-text-secondary)]">
          공고 저장부터 결과 분석까지,<br />한 곳에서 관리하세요.
        </p>
      </div>

      {/* Google */}
      <button
        type="button"
        onClick={handleGoogleLogin}
        className="flex w-full items-center justify-center gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white px-5 py-3 text-[var(--font-size-lg)] font-medium text-[var(--color-text-primary)] transition-colors duration-[var(--duration-fast)] hover:bg-[var(--color-surface)]"
      >
        <GoogleIcon />
        Google로 계속하기
      </button>

      <p className="mt-4 text-center text-[13px] leading-relaxed text-[var(--color-text-secondary)]">
        Google 계정으로 로그인하고 지원 현황을 바로 이어서 관리하세요.
      </p>

      {/* 약관 */}
      <p className="mt-5 text-center text-[12px] leading-relaxed text-[#9DA3AE]">
        계속하면 ApplyNote의{' '}
        <a href="/legal/terms" target="_blank" rel="noopener noreferrer" className="text-[#9DA3AE] underline underline-offset-[2px] hover:text-[#5C6370]">이용약관</a>
        {' '}및{' '}
        <a href="/legal/privacy" target="_blank" rel="noopener noreferrer" className="text-[#9DA3AE] underline underline-offset-[2px] hover:text-[#5C6370]">개인정보처리방침</a>
        에 동의하는 것으로 간주됩니다.
      </p>
    </div>
  )
}

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
      <path d="M17.64 9.205c0-.639-.057-1.252-.164-1.841H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615Z" fill="#4285F4"/>
      <path d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18Z" fill="#34A853"/>
      <path d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332Z" fill="#FBBC05"/>
      <path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 6.29C4.672 4.163 6.656 3.58 9 3.58Z" fill="#EA4335"/>
    </svg>
  )
}
