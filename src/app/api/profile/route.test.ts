import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DELETE, PATCH } from './route'

vi.mock('@/lib/supabase/server', () => ({ createClient: vi.fn() }))
vi.mock('@/lib/supabase/admin', () => ({ createAdminClient: vi.fn() }))

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

const mockGetUser = vi.fn()
const mockSignOut = vi.fn()
const mockProfileUpdate = vi.fn()
const mockDeleteUser = vi.fn()

const mockSupabase = {
  auth: {
    getUser: mockGetUser,
    signOut: mockSignOut,
  },
  from: vi.fn(() => ({
    update: vi.fn(() => ({
      eq: mockProfileUpdate,
    })),
  })),
}

const mockAdminClient = {
  auth: {
    admin: {
      deleteUser: mockDeleteUser,
    },
  },
}

beforeEach(() => {
  vi.clearAllMocks()
  mockGetUser.mockResolvedValue({ data: { user: { id: 'user-1' } }, error: null })
  mockProfileUpdate.mockResolvedValue({ error: null })
  mockDeleteUser.mockResolvedValue({ error: null })
  mockSignOut.mockResolvedValue({ error: null })
  ;(createClient as ReturnType<typeof vi.fn>).mockResolvedValue(mockSupabase)
  ;(createAdminClient as ReturnType<typeof vi.fn>).mockReturnValue(mockAdminClient)
})

function makePatchRequest(body: unknown) {
  return new Request('http://localhost/api/profile', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
}

describe('/api/profile', () => {
  it('PATCH로 프로필을 수정할 수 있다', async () => {
    const response = await PATCH(makePatchRequest({ name: '코덱스' }))

    expect(response.status).toBe(200)
    expect(mockProfileUpdate).toHaveBeenCalled()
  })

  it('DELETE로 회원 탈퇴를 처리한다', async () => {
    const response = await DELETE()
    const json = await response.json()

    expect(response.status).toBe(200)
    expect(json.success).toBe(true)
    expect(mockDeleteUser).toHaveBeenCalledWith('user-1')
    expect(mockSignOut).toHaveBeenCalled()
  })
})
