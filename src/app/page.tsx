'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ApplyNoteLogo } from '@/components/brand/applynote-logo'
import { createClient } from '@/lib/supabase/client'

const flowBlocks = [
  {
    step: 'Step 01',
    title: ['공고 입력이', '정리의 시작이 됩니다'],
    body:
      'URL을 붙여넣으면 회사명, 직무, 마감일, 전형 정보가 자동으로 채워집니다. 더 이상 직접 옮겨 적지 않아도 됩니다.',
    imageSrc: '/landing/step1.gif',
    imageAlt: '공고 URL 입력 자동 파싱 데모',
    fallback: 'URL 붙여넣기 → 공고 자동 파싱',
    reverse: false,
  },
  {
    step: 'Step 02',
    title: ['지원할수록 일정과', '진행 상황이 선명해집니다'],
    body:
      '마감, 면접, 결과 확인 일정이 캘린더와 대시보드에 자동으로 정리됩니다. 지금 무엇을 해야 하는지 항상 명확하게 보입니다.',
    imageSrc: '/landing/step2.gif',
    imageAlt: '대시보드와 캘린더 일정 관리 데모',
    fallback: '대시보드 · 캘린더 일정 확인',
    reverse: true,
  },
  {
    step: 'Step 03',
    title: ['매번 새로 쓰지 않고,', '잘 쓴 서류를 다시 활용합니다'],
    body:
      '자기소개서 항목, 면접 답변, 이력서를 저장하고 다음 지원에 바로 연결합니다. 준비할수록 더 빠르게 지원할 수 있습니다.',
    imageSrc: '/landing/step3.gif',
    imageAlt: '지원 자료 재사용 데모',
    fallback: '이력서 · 자기소개서 재사용',
    reverse: false,
  },
] as const

const faqs = [
  {
    question: '어떤 채용 플랫폼을 지원하나요?',
    answer:
      '잡코리아, 사람인, 원티드, 링크드인 등 주요 채용 플랫폼 URL을 지원합니다. 지원하지 않는 플랫폼의 경우 직접 입력 방식으로 지원 정보를 추가할 수 있습니다.',
  },
  {
    question: '공고 정보가 자동으로 채워지지 않으면 어떻게 하나요?',
    answer:
      '파싱에 실패하거나 일부 정보가 누락된 경우, 다음 단계에서 직접 수정하거나 수동으로 입력할 수 있습니다. 공고 URL 없이 처음부터 직접 입력하는 방식도 지원합니다.',
  },
  {
    question: '기존에 관리하던 지원 내역을 가져올 수 있나요?',
    answer:
      '현재 버전에서는 직접 입력 방식으로 기존 지원을 추가할 수 있습니다. CSV 가져오기 기능은 추후 지원 예정입니다.',
  },
  {
    question: '저장된 자기소개서와 이력서는 안전하게 관리되나요?',
    answer:
      '모든 데이터는 암호화되어 저장되며, 본인만 접근할 수 있습니다. 언제든지 데이터를 삭제하거나 계정을 탈퇴할 수 있습니다.',
  },
  {
    question: '모바일에서도 사용할 수 있나요?',
    answer: '현재는 데스크톱 환경에 최적화되어 있습니다. 모바일 대응은 추후 업데이트 예정입니다.',
  },
] as const

function DemoImage({
  src,
  alt,
  fallback,
  minHeight = 'min-h-[220px]',
}: {
  src?: string
  alt: string
  fallback: string
  minHeight?: string
}) {
  const [failed, setFailed] = useState(false)

  if (!src || failed) {
    return (
      <div className={`flex ${minHeight} flex-col items-center justify-center gap-3 bg-[var(--color-surface)] px-6 py-11 text-center`}>
        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-primary-soft)] px-3 py-1 text-[10px] font-bold tracking-[0.08em] text-[var(--color-primary)]">
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-primary)]" />
          GIF
        </span>
        <p className="max-w-[220px] text-[13px] leading-6 text-[var(--color-text-tertiary)]">{fallback}</p>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center gap-1.5 border-b border-[var(--color-border-subtle)] bg-[var(--color-surface)] px-4 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-[#F87171]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#FBBF24]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#34D399]" />
      </div>
      <Image
        src={src}
        alt={alt}
        width={1120}
        height={720}
        unoptimized
        className="block h-auto w-full"
        onError={() => setFailed(true)}
      />
    </div>
  )
}

export default function Home() {
  const [isScrolled, setIsScrolled] = useState(false)
  const [openFaqIndex, setOpenFaqIndex] = useState(0)
  const [isAuthenticated, setIsAuthenticated] = useState(false)

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10)
    handleScroll()
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    const supabase = createClient()
    let isMounted = true

    const syncAuthState = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (isMounted) {
        setIsAuthenticated(Boolean(user))
      }
    }

    void syncAuthState()

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (isMounted) {
        setIsAuthenticated(Boolean(session?.user))
      }
    })

    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [])

  return (
    <>
      <style jsx global>{`
        html {
          scroll-behavior: smooth;
        }
      `}</style>
      <div className="min-h-screen bg-white text-[var(--color-text-primary)]">
        <nav
        className={`sticky top-0 z-50 h-16 border-b border-[var(--color-border-subtle)] bg-white/92 backdrop-blur-[12px] transition-shadow ${
          isScrolled ? 'shadow-[0_1px_16px_rgba(0,0,0,0.06)]' : ''
        }`}
        >
          <div className="mx-auto flex h-full max-w-[var(--max-width-landing)] items-center gap-0 px-4 md:px-10">
            <Link href="/" className="mr-4 flex shrink-0 items-center gap-2 no-underline md:mr-12">
              <ApplyNoteLogo textClassName="text-[15px] md:text-[16px]" />
            </Link>

            <div className="hidden flex-1 items-center gap-0.5 md:flex">
              <a href="#flow" className="rounded-[var(--radius-sm)] px-3 py-1.5 text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]">
                기능
              </a>
              <a href="#faq" className="rounded-[var(--radius-sm)] px-3 py-1.5 text-[13px] font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)]">
                FAQ
              </a>
            </div>

            <div className="ml-auto flex items-center gap-1.5 md:gap-2">
              {!isAuthenticated ? (
                <Link href="/login" className="whitespace-nowrap rounded-[var(--radius-sm)] px-2 py-1.5 text-[12.5px] font-medium text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-surface)] hover:text-[var(--color-text-primary)] md:px-3 md:text-[13px]">
                  로그인
                </Link>
              ) : null}
              <Link href="/login" className="inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-[var(--radius)] bg-[var(--color-primary)] px-3 text-[12.5px] font-semibold text-white transition-colors hover:bg-[var(--color-primary-hover)] md:px-[18px] md:text-[13px]">
                시작하기 <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </nav>

      <section className="overflow-hidden bg-white px-0 py-16 pb-14 md:py-[100px] md:pb-20">
        <div className="mx-auto grid max-w-[var(--max-width-landing)] grid-cols-1 items-center gap-12 px-5 md:grid-cols-2 md:gap-[72px] md:px-10">
          <div className="text-center md:text-left">
            <span className="mb-5 inline-block rounded-full bg-[var(--color-primary-soft)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-primary)]">
              취업 지원 관리 도구
            </span>
            <h1 className="mb-5 text-[36px] leading-[1.12] font-bold tracking-[-0.03em] text-[var(--color-text-primary)] md:text-[50px]">
              흩어진 지원 정보를
              <br />
              <span className="text-[var(--color-primary)]">한 곳에서</span> 정리하세요
            </h1>
            <p className="mx-auto mb-9 max-w-[440px] text-[15px] leading-[1.7] text-[var(--color-text-secondary)] md:mx-0 md:text-[17px]">
              공고 URL 하나로 회사, 직무, 마감일이 자동으로 채워집니다. 일정과 자료까지 한 흐름에서 관리하세요.
            </p>
            <div className="flex items-center justify-center gap-3 md:justify-start">
              <Link href="/login" className="inline-flex h-11 items-center rounded-[var(--radius)] bg-[var(--color-primary)] px-[22px] text-[14px] font-semibold text-white transition-colors hover:bg-[var(--color-primary-hover)]">
                시작하기 →
              </Link>
            </div>
          </div>

          <div className="relative flex flex-col items-center gap-4 md:block">
            <div className="hidden md:absolute md:right-[-60px] md:top-[-40px] md:block md:h-[480px] md:w-[480px] md:rounded-full md:bg-[var(--color-primary-soft)] md:opacity-50" />
            <div className="relative z-10 w-full max-w-[560px] overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border-subtle)] bg-white shadow-[0_4px_32px_rgba(0,0,0,0.08),0_1px_4px_rgba(0,0,0,0.04)]">
              <DemoImage
                src="/landing/hero.png"
                alt="ApplyNote 데모"
                fallback="공고 URL 입력 → 자동 파싱 → 지원 관리 흐름"
                minHeight="min-h-[260px]"
              />
            </div>
          </div>
        </div>
      </section>

      <section id="flow" className="bg-[var(--color-surface)] py-24">
        <div className="mx-auto mb-[72px] max-w-[var(--max-width-landing)] px-10">
          <h2 className="mb-3 text-[36px] leading-[1.2] font-bold tracking-[-0.025em] text-[var(--color-text-primary)]">
            공고부터 회고까지, 한 흐름 안에서
          </h2>
          <p className="max-w-[480px] text-[16px] leading-[1.6] text-[var(--color-text-secondary)]">
            지원 과정에 필요한 정보와 준비물을 한곳에서 관리하세요.
          </p>
        </div>

        <div className="mx-auto flex max-w-[var(--max-width-landing)] flex-col px-10">
          {flowBlocks.map((block) => (
            <div
              key={block.step}
              className={`grid grid-cols-1 items-center gap-8 border-t border-[var(--color-border-subtle)] py-10 md:grid-cols-2 md:gap-20 md:py-14 last:border-b ${
                block.reverse ? 'md:[&>*:first-child]:order-2 md:[&>*:last-child]:order-1' : ''
              }`}
            >
              <div>
                <div className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-primary)] before:inline-block before:h-px before:w-5 before:bg-[var(--color-primary)] before:opacity-50 before:content-['']">
                  {block.step}
                </div>
                <h3 className="mb-3.5 text-[24px] leading-[1.3] font-bold tracking-[-0.02em] text-[var(--color-text-primary)]">
                  {block.title[0]}
                  <br />
                  {block.title[1]}
                </h3>
                <p className="max-w-[400px] text-[15px] leading-[1.75] text-[var(--color-text-secondary)]">{block.body}</p>
              </div>

              <div className="overflow-hidden rounded-[calc(var(--radius)+4px)] border border-[var(--color-border-subtle)] bg-white shadow-[0_2px_16px_rgba(0,0,0,0.05)]">
                <DemoImage src={block.imageSrc} alt={block.imageAlt} fallback={block.fallback} />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section id="faq" className="bg-white py-20">
        <div className="mx-auto max-w-[720px] px-10">
          <div className="mb-12 text-center">
            <h2 className="text-[36px] leading-[1.2] font-bold tracking-[-0.025em] text-[var(--color-text-primary)]">자주 묻는 질문</h2>
          </div>

          <div className="flex flex-col">
            {faqs.map((faq, index) => {
              const isOpen = openFaqIndex === index

              return (
                <div
                  key={faq.question}
                  className="cursor-pointer border-t border-[var(--color-border-subtle)] last:border-b"
                  onClick={() => setOpenFaqIndex(isOpen ? -1 : index)}
                >
                  <button
                    type="button"
                    className="flex w-full cursor-pointer items-center justify-between gap-4 py-5 text-left"
                  >
                    <span className="text-[15px] leading-[1.4] font-semibold text-[var(--color-text-primary)]">{faq.question}</span>
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[var(--color-border-subtle)] text-[var(--color-text-tertiary)] transition-all ${
                        isOpen ? 'rotate-45 border-[var(--color-primary)] bg-[var(--color-primary-soft)] text-[var(--color-primary)]' : ''
                      }`}
                    >
                      <svg width="10" height="10" viewBox="0 0 10 10" fill="none" aria-hidden="true">
                        <path d="M5 1V9M1 5H9" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                      </svg>
                    </span>
                  </button>
                  {isOpen ? (
                    <div className="max-w-[580px] pb-5 text-[14px] leading-[1.7] text-[var(--color-text-secondary)]">
                      {faq.answer}
                    </div>
                  ) : null}
                </div>
              )
            })}
          </div>
        </div>
      </section>

      <section className="bg-[#0F1117] py-24 text-center">
        <div className="mx-auto max-w-[var(--max-width-landing)] px-10">
          <div className="mb-4 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#6366F1]">지금 바로 시작하세요</div>
          <h2 className="mb-4 text-[36px] leading-[1.2] font-bold tracking-[-0.025em] text-white">지원 관리, 이제 한 곳에서</h2>
          <p className="mb-10 text-[16px] text-[#6B7280]">공고 URL 하나로 시작할 수 있습니다.</p>
          <Link href="/login" className="inline-flex h-[50px] items-center rounded-[var(--radius)] bg-white px-8 text-[15px] font-semibold text-[var(--color-text-primary)] transition-colors hover:bg-[var(--color-surface)]">
            시작하기 →
          </Link>
        </div>
      </section>

        <footer className="border-t border-[#1E2028] bg-[#0F1117] px-0 py-12 pb-7">
        <div className="mx-auto mb-10 grid max-w-[var(--max-width-landing)] grid-cols-[1.4fr_1fr_1fr_1fr] gap-10 px-10">
          <div>
            <Link href="/" className="mb-3 flex items-center gap-2 no-underline">
              <ApplyNoteLogo textClassName="text-[#E5E7EB]" />
            </Link>
            <p className="text-[13px] leading-[1.6] text-[#6B7280]">
              한국 구직자를 위한
              <br />
              취업 지원 관리 도구
            </p>
          </div>

          <div>
            <div className="mb-3.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#4B5563]">서비스</div>
            <ul className="flex list-none flex-col gap-2.5">
              <li><a href="#flow" className="text-[13px] text-[#6B7280] transition-colors hover:text-[#E5E7EB]">기능</a></li>
              <li><a href="#flow" className="text-[13px] text-[#6B7280] transition-colors hover:text-[#E5E7EB]">사용 흐름</a></li>
            </ul>
          </div>

          <div>
            <div className="mb-3.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#4B5563]">지원</div>
            <ul className="flex list-none flex-col gap-2.5">
              <li><a href="#faq" className="text-[13px] text-[#6B7280] transition-colors hover:text-[#E5E7EB]">FAQ</a></li>
              <li><Link href="/legal/privacy" className="text-[13px] text-[#6B7280] transition-colors hover:text-[#E5E7EB]">개인정보처리방침</Link></li>
              <li><Link href="/legal/terms" className="text-[13px] text-[#6B7280] transition-colors hover:text-[#E5E7EB]">이용약관</Link></li>
            </ul>
          </div>

          <div>
            <div className="mb-3.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#4B5563]">바로가기</div>
            <ul className="flex list-none flex-col gap-2.5">
              <li><Link href="/login" className="text-[13px] text-[#6B7280] transition-colors hover:text-[#E5E7EB]">로그인</Link></li>
              <li><Link href="/onboarding" className="text-[13px] text-[#6B7280] transition-colors hover:text-[#E5E7EB]">온보딩</Link></li>
            </ul>
          </div>
        </div>

        <div className="mx-auto flex max-w-[var(--max-width-landing)] items-center justify-between border-t border-[#1E2028] px-10 pt-5">
          <span className="text-[12px] text-[#4B5563]">© 2026 ApplyNote. All rights reserved.</span>
          <Link href="/login" className="flex items-center gap-1 text-[13px] font-semibold text-white transition-opacity hover:opacity-80">
            시작하기 →
          </Link>
        </div>
        </footer>
      </div>
    </>
  )
}
