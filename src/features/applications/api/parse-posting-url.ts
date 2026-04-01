export interface ParsedPostingResponse {
  sourceUrl: string
  companyName: string | null
  roleName: string | null
  postingTitle: string | null
  postingSummary: string | null
  deadlineAt: string | null
  sourcePlatform: 'saramin' | 'jobkorea' | 'wanted' | 'linkedin' | 'company_site' | 'other'
  parserName: string
}

export async function parsePostingUrl(sourceUrl: string) {
  const res = await fetch('/api/posting-parse', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sourceUrl }),
  })

  const body = await res.json()

  if (!res.ok) {
    throw new Error(body?.error?.message ?? '공고를 불러오지 못했습니다.')
  }

  return body as { success: true; data: ParsedPostingResponse }
}
