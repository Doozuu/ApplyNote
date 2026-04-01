import { expect, test } from '@playwright/test'

test.describe('Capture Smoke Flows', () => {
  test('renders the dashboard capture page with key summary widgets', async ({ page }) => {
    await page.goto('/landing-capture/dashboard')

    await expect(page.getByText('안녕하세요, 김지원님')).toBeVisible()
    await expect(page.getByText('진행 중 지원')).toBeVisible()
    await expect(page.getByText('이번 주 일정').first()).toBeVisible()
    await expect(page.getByText('최근 활동')).toBeVisible()
  })

  test('opens a materials viewer from the capture page', async ({ page }) => {
    await page.goto('/landing-capture/materials')

    await expect(page.getByText('지원 자료').first()).toBeVisible()
    await page.getByText('카카오 프론트엔드 자기소개서').click()

    await expect(page.getByRole('dialog', { name: /자기소개서 보기/i })).toBeVisible()
    await expect(page.getByText('지원 동기를 알려주세요.')).toBeVisible()
    await expect(page.getByText('문제를 구조적으로 푸는 팀 문화와 사용자 중심 제품 경험에 기여하고 싶습니다.')).toBeVisible()
  })

  test('filters the calendar capture page by schedule type', async ({ page }) => {
    await page.goto('/landing-capture/calendar')

    await page.getByRole('button', { name: '목록' }).click()

    await expect(page.getByText('카카오 1차 면접').first()).toBeVisible()
    await expect(page.getByText('네이버 서류 마감').first()).toBeVisible()

    await page.getByRole('button', { name: '서류 마감', exact: true }).click()

    await expect(page.getByText('네이버 서류 마감').first()).toBeVisible()
    await expect(page.getByText('카카오 · 프론트엔드 개발자')).toHaveCount(0)
  })
})
