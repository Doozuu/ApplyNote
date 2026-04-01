import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ApplyNoteLogo } from '@/components/brand/applynote-logo'
import { createClient } from '@/lib/supabase/server'
import { AuthForm } from '@/features/auth/components/auth-form'
import { LoginNotifications } from '@/features/auth/components/login-notifications'

interface Props {
  searchParams: Promise<{ error?: string; merged?: string }>
}

export default async function LoginPage({ searchParams }: Props) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (user) {
    redirect('/dashboard')
  }

  const { error, merged } = await searchParams

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--color-surface)] px-4 pt-14">
      {/* Topbar */}
      <header className="fixed left-0 right-0 top-0 z-50 flex h-14 items-center border-b border-[var(--color-border-subtle)] bg-white/90 px-10 backdrop-blur-md">
        <Link href="/" className="flex items-center gap-2 no-underline">
          <ApplyNoteLogo />
        </Link>
      </header>

      {/* 에러 배너 / 계정 연결 토스트 */}
      <LoginNotifications error={error} merged={merged} />

      {/* Auth card */}
      <div className="w-[440px] rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-white p-10 shadow-[0_4px_32px_rgba(0,0,0,0.06),0_1px_4px_rgba(0,0,0,0.04)]">
        <AuthForm />
      </div>
    </div>
  )
}
