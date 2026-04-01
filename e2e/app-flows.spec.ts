import { expect, test } from '@playwright/test'

test.describe('App Capture Flows', () => {
  test('creates an application from the direct input flow', async ({ page }) => {
    await page.goto('/landing-capture/create-direct')

    await expect(page.getByText('직접 입력')).toBeVisible()

    await page.getByLabel('회사명').fill('카카오')
    await page.getByLabel('직무명').fill('프론트엔드 개발자')
    await page.getByLabel('지원 플랫폼').selectOption('wanted')
    await page.getByLabel('현재 단계').selectOption('applied')

    await page.getByRole('button', { name: '저장하기' }).click()

    await expect(page.getByText('지원이 저장되었어요')).toBeVisible()
  })

  test('parses a posting url and moves to the preview step', async ({ page }) => {
    await page.goto('/landing-capture/create-url')

    await page.getByRole('button', { name: '공고 불러오기' }).click()

    await expect(page.getByText('공고를 불러왔어요')).toBeVisible()
    await expect(page.getByText('카카오')).toBeVisible()
    await expect(page.getByText('프론트엔드 개발자').first()).toBeVisible()
    await expect(page.getByRole('button', { name: '다음 단계로 이동' })).toBeVisible()
  })

  test('updates basic settings fields from the settings capture page', async ({ page }) => {
    await page.goto('/landing-capture/settings')

    await expect(page.getByText('로그인 방식')).toBeVisible()
    await expect(page.getByText('이메일 링크')).toBeVisible()

    await page.getByRole('button', { name: '수정' }).first().click()
    await page.getByLabel('이름').fill('김지원 테스트')
    await page.getByRole('button', { name: '저장' }).first().click()

    await expect(page.getByText('이름이 저장되었어요')).toBeVisible()

    await page.getByRole('button', { name: '가이드 다시 보기' }).click()
    await expect(page.getByText('대시보드 가이드를 다시 볼 수 있게 설정했어요')).toBeVisible()
  })

  test('opens a linked asset from the application detail capture page', async ({ page }) => {
    await page.goto('/landing-capture/application-detail')

    await expect(page.getByText('공고 정보')).toBeVisible()
    await expect(page.getByText('지원 자료')).toBeVisible()

    await page.getByText('카카오 프론트엔드 자기소개서').click()

    await expect(page.getByRole('dialog', { name: /자기소개서 보기/i })).toBeVisible()
    await expect(page.getByText('지원 동기를 알려주세요.')).toBeVisible()
  })
})
