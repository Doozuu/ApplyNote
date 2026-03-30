import Link from 'next/link'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { OnboardingForm } from '@/features/auth/components/onboarding-form'

export default async function OnboardingPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  return (
    <div className="flex min-h-screen items-center justify-center bg-[var(--color-surface)] px-4 pt-14">
      {/* Topbar */}
      <header className="fixed left-0 right-0 top-0 z-50 flex h-14 items-center border-b border-[var(--color-border-subtle)] bg-white/90 px-10 backdrop-blur-md">
        <Link href="/" className="flex items-center gap-2 no-underline">
          <div className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-primary)]">
            <span className="text-xs font-bold text-white">A</span>
          </div>
          <span className="text-[var(--font-size-xl)] font-bold tracking-[var(--tracking-tight)] text-[var(--color-text-primary)]">
            ApplyNote
          </span>
        </Link>
      </header>

      <OnboardingForm />
    </div>
  )
}
