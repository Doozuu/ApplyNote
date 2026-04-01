import { beforeEach, describe, expect, it, vi } from 'vitest'
import { uploadAssetFile } from './upload-asset-file'

const { mockGetUser, mockUpload } = vi.hoisted(() => ({
  mockGetUser: vi.fn(),
  mockUpload: vi.fn(),
}))

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    auth: {
      getUser: mockGetUser,
    },
    storage: {
      from: () => ({
        upload: mockUpload,
      }),
    },
  }),
}))

describe('uploadAssetFile', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetUser.mockResolvedValue({ data: { user: { id: 'user-123' } }, error: null })
    mockUpload.mockResolvedValue({ data: { path: 'user-123/123456789-resume.pdf' }, error: null })
    vi.spyOn(Date, 'now').mockReturnValue(123456789)
  })

  it('uploads to the authenticated user folder and returns the storage path', async () => {
    const file = new File(['resume'], 'resume.pdf', { type: 'application/pdf' })

    const path = await uploadAssetFile(file)

    expect(mockUpload).toHaveBeenCalledWith('user-123/123456789-resume.pdf', file, {
      cacheControl: '3600',
      upsert: false,
    })
    expect(path).toBe('user-123/123456789-resume.pdf')
  })
})
