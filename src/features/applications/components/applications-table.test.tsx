import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ApplicationsTable } from './applications-table'
import type { ApplicationListItemVm } from '../types'

const item: ApplicationListItemVm = {
  id: 'app-1',
  companyName: '네이버',
  roleName: 'Frontend Engineer',
  companyInitial: '네',
  currentStage: 'applied',
  stageLabel: '지원 완료',
  stageBadgeClass: 'bg-blue-100 text-blue-700',
  resultStatus: 'pending',
  resultLabel: '결과 대기',
  resultBadgeClass: 'bg-slate-100 text-slate-700',
  deadlineAt: '2026-04-10',
  deadlineLabel: '2026.04.10',
  ddayLabel: 'D-10',
  ddayClass: 'bg-orange-100 text-orange-700',
  lastActivityAt: '2026-03-31T10:00:00Z',
  endedAt: null,
  updatedLabel: '오늘',
}

describe('ApplicationsTable', () => {
  it('calls onDeleteClick when the delete button is clicked', async () => {
    const user = userEvent.setup()
    const onDeleteClick = vi.fn()

    render(<ApplicationsTable items={[item]} onDeleteClick={onDeleteClick} />)

    await user.click(screen.getByRole('button', { name: '네이버 삭제' }))

    expect(onDeleteClick).toHaveBeenCalledWith('app-1')
  })

  it('calls onResultClick when the result badge is clicked', async () => {
    const user = userEvent.setup()
    const onResultClick = vi.fn()

    render(<ApplicationsTable items={[item]} onResultClick={onResultClick} />)

    await user.click(screen.getByRole('button', { name: '결과 대기' }))

    expect(onResultClick).toHaveBeenCalledWith('app-1', 'pending', expect.any(Object))
  })
})
