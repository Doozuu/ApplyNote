'use client'

import { type FormEvent, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

const RESEND_COOLDOWN_SECONDS = 60
const OTP_EXPIRY_SECONDS = 600

export function AuthForm() {
  const router = useRouter()
  const [supabase] = useState(() => createClient())
  const [email, setEmail] = useState('')
  const [sentEmail, setSentEmail] = useState<string | null>(null)
  const [otpCode, setOtpCode] = useState('')
  const [isSendingOtp, setIsSendingOtp] = useState(false)
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false)
  const [cooldownRemaining, setCooldownRemaining] = useState(0)
  const [otpExpiryRemaining, setOtpExpiryRemaining] = useState(0)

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
    if (cooldownRemaining <= 0) {
      return
    }

    const timer = window.setInterval(() => {
      setCooldownRemaining((current) => {
        if (current <= 1) {
          window.clearInterval(timer)
          return 0
        }

        return current - 1
      })
    }, 1000)

    return () => {
      window.clearInterval(timer)
    }
  }, [cooldownRemaining])

  useEffect(() => {
    if (otpExpiryRemaining <= 0) {
      return
    }

    const timer = window.setInterval(() => {
      setOtpExpiryRemaining((current) => {
        if (current <= 1) {
          window.clearInterval(timer)
          return 0
        }

        return current - 1
      })
    }, 1000)

    return () => {
      window.clearInterval(timer)
    }
  }, [otpExpiryRemaining])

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

  const sendOtp = async (emailAddress: string) => {
    setIsSendingOtp(true)

    const { error } = await supabase.auth.signInWithOtp({ email: emailAddress })

    setIsSendingOtp(false)

    if (error) {
      alert('이메일 전송에 실패했어요. 잠시 후 다시 시도해주세요.')
      return
    }

    setSentEmail(emailAddress)
    setOtpCode('')
    setCooldownRemaining(RESEND_COOLDOWN_SECONDS)
    setOtpExpiryRemaining(OTP_EXPIRY_SECONDS)
  }

  const handleSendOtpSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const normalizedEmail = email.trim().toLowerCase()

    if (!normalizedEmail) {
      return
    }

    await sendOtp(normalizedEmail)
  }

  const handleResend = async () => {
    if (!sentEmail || cooldownRemaining > 0) {
      return
    }

    await sendOtp(sentEmail)
  }

  const handleOtpSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    if (!sentEmail) {
      return
    }

    const normalizedCode = otpCode.trim()

    if (!normalizedCode) {
      return
    }

    setIsVerifyingOtp(true)

    const { error } = await supabase.auth.verifyOtp({
      email: sentEmail,
      token: normalizedCode,
      type: 'email',
    })

    setIsVerifyingOtp(false)

    if (error) {
      alert('인증 코드가 올바르지 않아요. 다시 확인해주세요.')
      return
    }

    router.replace('/dashboard')
  }

  return (
    <div className="flex flex-col gap-0">
      {sentEmail ? (
        <div className="text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-[#ECFDF5] text-[#059669]">
            <MailCheckIcon />
          </div>
          <h1 className="text-[20px] font-bold tracking-[-0.3px] text-[var(--color-text-primary)]">
            인증 코드를 입력해주세요
          </h1>
          <p className="mt-2 text-[14px] leading-[1.6] text-[var(--color-text-secondary)]">
            아래 이메일로 8자리 인증 코드를 보냈어요.
          </p>
          <p className="mt-1 text-[14px] font-semibold text-[var(--color-text-primary)]">
            {sentEmail}
          </p>
          <p className="mt-4 text-[12px] leading-[1.5] text-[var(--color-text-tertiary)]">
            메일이 보이지 않으면 스팸함을 확인하거나 잠시 후 다시 보내주세요.
          </p>

          <form className="mt-6 flex flex-col gap-3" onSubmit={handleOtpSubmit}>
            <div className="text-left">
              <div className="mb-1.5 flex items-center justify-between gap-3">
                <label
                  htmlFor="otp-code"
                  className="block text-[13px] font-medium text-[var(--color-text-secondary)]"
                >
                  인증 코드
                </label>
                <span className="text-[12px] font-medium text-[#DC2626]">
                  {formatRemainingTime(otpExpiryRemaining)}
                </span>
              </div>
              <input
                id="otp-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="8자리 코드를 입력하세요"
                value={otpCode}
                onChange={(event) => setOtpCode(event.target.value.replace(/\D/g, '').slice(0, 8))}
                className="h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white px-3.5 text-[14px] text-[var(--color-text-primary)] outline-none transition-[border-color,box-shadow] placeholder:text-[var(--color-text-tertiary)] focus:border-[var(--color-accent)] focus:shadow-[0_0_0_3px_rgba(79,70,229,0.1)]"
                required
              />
            </div>

            <button
              type="submit"
              disabled={isVerifyingOtp}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[#4F46E5] px-5 text-[14px] font-semibold text-white transition-colors hover:bg-[#4338CA] disabled:cursor-not-allowed disabled:bg-[var(--color-text-tertiary)]"
            >
              {isVerifyingOtp ? <ButtonSpinner /> : null}
              <span>{isVerifyingOtp ? '확인 중...' : '로그인하기'}</span>
            </button>
          </form>

          <div className="mt-3 flex flex-col gap-2">
            <button
              type="button"
              onClick={handleResend}
              disabled={cooldownRemaining > 0 || isSendingOtp}
              className="h-10 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {cooldownRemaining > 0
                ? `${cooldownRemaining}초 후 다시 보내기`
                : '인증 코드 다시 보내기'}
            </button>
            <button
              type="button"
              onClick={() => {
                setSentEmail(null)
                setOtpCode('')
                setCooldownRemaining(0)
                setOtpExpiryRemaining(0)
              }}
              className="h-9 text-[13px] text-[var(--color-text-tertiary)] transition-colors hover:text-[var(--color-text-secondary)]"
            >
              다른 이메일 사용하기
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="mb-8 text-center">
            <h1 className="text-[22px] font-bold tracking-[-0.4px] text-[var(--color-text-primary)]">
              지원 관리를 시작하세요
            </h1>
            <p className="mt-1.5 text-[var(--font-size-lg)] leading-relaxed text-[var(--color-text-secondary)]">
              공고 저장부터 결과 분석까지,<br />한 곳에서 관리하세요.
            </p>
          </div>

          <button
            type="button"
            onClick={handleGoogleLogin}
            className="flex w-full items-center justify-center gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white px-5 py-3 text-[var(--font-size-lg)] font-medium text-[var(--color-text-primary)] transition-colors duration-[var(--duration-fast)] hover:bg-[var(--color-surface)]"
          >
            <GoogleIcon />
            Google로 계속하기
          </button>

          <div className="my-5 flex items-center gap-3">
            <div className="h-px flex-1 bg-[var(--color-border-subtle)]" />
            <span className="text-[12px] text-[var(--color-text-tertiary)]">또는 이메일로</span>
            <div className="h-px flex-1 bg-[var(--color-border-subtle)]" />
          </div>

          <form className="flex flex-col gap-3" onSubmit={handleSendOtpSubmit}>
            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-[13px] font-medium text-[var(--color-text-secondary)]"
              >
                이메일
              </label>
              <div className="relative">
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="h-11 w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white px-3.5 pr-10 text-[14px] text-[var(--color-text-primary)] outline-none transition-[border-color,box-shadow] placeholder:text-[var(--color-text-tertiary)] focus:border-[var(--color-accent)] focus:shadow-[0_0_0_3px_rgba(79,70,229,0.1)]"
                  required
                />
                {email ? (
                  <button
                    type="button"
                    aria-label="이메일 삭제"
                    onClick={() => setEmail('')}
                    className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-[14px] text-[var(--color-text-tertiary)] transition-colors hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]"
                  >
                    ×
                  </button>
                ) : null}
              </div>
            </div>

            <button
              type="submit"
              disabled={isSendingOtp}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-[var(--radius-md)] bg-[#4F46E5] px-5 text-[14px] font-semibold text-white transition-colors hover:bg-[#4338CA] disabled:cursor-not-allowed disabled:bg-[var(--color-text-tertiary)]"
            >
              {isSendingOtp ? <ButtonSpinner /> : null}
              <span>{isSendingOtp ? '전송 중...' : '인증 코드 받기'}</span>
            </button>
          </form>

          <p className="mt-5 text-center text-[12px] leading-relaxed text-[#9DA3AE]">
            계속하면 ApplyNote의{' '}
            <a href="/legal/terms" target="_blank" rel="noopener noreferrer" className="text-[#9DA3AE] underline underline-offset-[2px] hover:text-[#5C6370]">이용약관</a>
            {' '}및{' '}
            <a href="/legal/privacy" target="_blank" rel="noopener noreferrer" className="text-[#9DA3AE] underline underline-offset-[2px] hover:text-[#5C6370]">개인정보처리방침</a>
            에 동의하는 것으로 간주됩니다.
          </p>
        </>
      )}
    </div>
  )
}

function ButtonSpinner() {
  return (
    <span
      aria-hidden="true"
      className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
    />
  )
}

function formatRemainingTime(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60

  return `${minutes}:${seconds.toString().padStart(2, '0')}`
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

function MailCheckIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 7.75A1.75 1.75 0 0 1 5.75 6h12.5A1.75 1.75 0 0 1 20 7.75v8.5A1.75 1.75 0 0 1 18.25 18H5.75A1.75 1.75 0 0 1 4 16.25v-8.5Z"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path
        d="m5 8 6.053 4.49a1.6 1.6 0 0 0 1.894 0L19 8"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
