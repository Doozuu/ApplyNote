'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Mail, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { magicLinkSchema, type MagicLinkInput } from '../schemas/auth-schema'

type State = 'idle' | 'sent'

const RESEND_COOLDOWN = 60 // seconds

export function AuthForm() {
  const router = useRouter()
  const [state, setState] = useState<State>('idle')
  const [sentEmail, setSentEmail] = useState('')
  const [serverError, setServerError] = useState<string | null>(null)
  const [cooldown, setCooldown] = useState(0)
  const [supabase] = useState(() => createClient())

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<MagicLinkInput>({
    resolver: zodResolver(magicLinkSchema),
  })

  const emailValue = watch('email')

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

  useEffect(() => {
    if (state !== 'sent') {
      return
    }

    let isCancelled = false

    const checkAuthenticated = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!isCancelled && user) {
        router.replace('/dashboard')
      }
    }

    void checkAuthenticated()

    const interval = window.setInterval(() => {
      void checkAuthenticated()
    }, 2000)

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void checkAuthenticated()
      }
    }

    window.addEventListener('focus', handleVisibilityChange)
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      isCancelled = true
      window.clearInterval(interval)
      window.removeEventListener('focus', handleVisibilityChange)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [router, state, supabase])

  const redirectIfSameEmailSession = async (email: string) => {
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (user?.email?.toLowerCase() === email.toLowerCase()) {
      router.replace('/dashboard')
      return true
    }

    return false
  }

  const onSubmitMagicLink = async (data: MagicLinkInput) => {
    setServerError(null)

    if (await redirectIfSameEmailSession(data.email)) {
      return
    }

    const res = await fetch('/api/auth/magic-link', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: data.email }),
    })
    const json = await res.json().catch(() => ({}))

    if (!res.ok) {
      setServerError(json.error ?? '요청에 실패했습니다. 다시 시도해주세요.')
      return
    }

    if (json.alreadyAuthenticated) {
      router.replace('/dashboard')
      return
    }

    setSentEmail(data.email)
    setState('sent')
    startCooldown()
  }

  const startCooldown = () => {
    setCooldown(RESEND_COOLDOWN)
    const timer = setInterval(() => {
      setCooldown((prev) => {
        if (prev <= 1) { clearInterval(timer); return 0 }
        return prev - 1
      })
    }, 1000)
  }

  const handleResend = async () => {
    if (cooldown > 0) return
    const res = await fetch('/api/auth/magic-link', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: sentEmail }),
    })
    if (res.ok) startCooldown()
  }

  const handleGoogleLogin = async () => {
    const supabase = createClient()
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/api/auth/callback` },
    })
  }

  if (state === 'sent') {
    return (
      <div className="text-center">
        {/* 아이콘 */}
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-success-soft)] text-[var(--color-success)]">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
            <path d="M20 4H4C2.9 4 2 4.9 2 6v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M2 6l10 7 10-7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>

        {/* 제목 */}
        <p className="text-[20px] font-bold tracking-[-0.3px] text-[var(--color-text-primary)]">
          이메일을 확인해주세요
        </p>

        {/* 본문 */}
        <p className="mt-2 text-[var(--font-size-lg)] leading-relaxed text-[var(--color-text-secondary)]">
          <span className="font-semibold text-[var(--color-text-primary)]">{sentEmail}</span>으로<br />
          가입 여부와 관계없이 사용할 수 있는 로그인 링크를 보냈어요.
        </p>

        {/* 힌트 */}
        <p className="mt-4 text-[12px] leading-relaxed text-[#9DA3AE]">
          링크는 10분 후 만료됩니다.<br />
          이메일이 오지 않았나요? 스팸함을 확인하거나{' '}
          <button
            onClick={handleResend}
            disabled={cooldown > 0}
            className="text-[var(--color-primary)] font-medium disabled:text-[#9DA3AE] hover:underline disabled:no-underline disabled:cursor-default"
          >
            다시 보내기
          </button>
          를 눌러주세요.
        </p>

        {/* 재전송 버튼 영역 */}
        <div className="mt-6 flex flex-col gap-2">
          {cooldown > 0 && (
            <p className="text-center text-[var(--font-size-sm)] text-[var(--color-text-tertiary)]">
              잠시 후 다시 시도할 수 있어요 ({cooldown}s)
            </p>
          )}
          <button
            onClick={handleResend}
            disabled={cooldown > 0}
            className="h-[var(--height-control-xl)] w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-transparent text-[var(--font-size-md)] font-medium text-[var(--color-text-secondary)] transition-colors duration-[var(--duration-fast)] hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            링크 다시 보내기
          </button>
          <button
            onClick={() => setState('idle')}
            className="h-9 w-full bg-transparent text-[12px] text-[#9DA3AE] transition-colors duration-[var(--duration-fast)] hover:text-[#5C6370]"
          >
            ← 다른 방법으로 로그인
          </button>
        </div>
      </div>
    )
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

      {/* Divider */}
      <div className="my-5 flex items-center gap-3">
        <div className="h-px flex-1 bg-[var(--color-border-subtle)]" />
        <span className="text-[11px] text-[#9DA3AE]">또는</span>
        <div className="h-px flex-1 bg-[var(--color-border-subtle)]" />
      </div>

      {/* Magic link form */}
      <form onSubmit={handleSubmit(onSubmitMagicLink)} noValidate className="flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <div className="relative">
            <input
              type="email"
              placeholder="이메일 주소 입력"
              autoComplete="email"
              className="h-[var(--height-control-2xl)] w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white px-3.5 pr-9 text-[var(--font-size-lg)] text-[var(--color-text-primary)] outline-none placeholder:text-[var(--color-text-tertiary)] transition-[border-color,box-shadow] duration-[var(--duration-base)] focus:border-[var(--color-primary)] focus:shadow-[0_0_0_3px_rgba(79,70,229,0.1)]"
              {...register('email')}
            />
            {emailValue && (
              <button
                type="button"
                onClick={() => setValue('email', '', { shouldValidate: false })}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center justify-center rounded-full p-0.5 cursor-pointer text-[var(--color-text-tertiary)] transition-colors duration-[var(--duration-fast)] hover:text-[var(--color-text-secondary)]"
              >
                <X size={14} />
              </button>
            )}
          </div>
          {errors.email && (
            <p className="text-[12px] text-red-500">
              {errors.email.message}
            </p>
          )}
        </div>

        {serverError && (
          <p className="text-[var(--font-size-sm)] text-[var(--color-destructive)]">{serverError}</p>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="flex h-[var(--height-control-2xl)] w-full items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[var(--color-primary)] text-[var(--font-size-lg)] font-semibold text-white transition-colors duration-[var(--duration-base)] hover:bg-[var(--color-primary-hover)] disabled:cursor-not-allowed disabled:bg-[var(--color-text-tertiary)]"
        >
          <Mail size={16} />
          이메일로 시작하기
        </button>
      </form>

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
