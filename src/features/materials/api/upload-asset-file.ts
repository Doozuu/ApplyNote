import { createClient } from '@/lib/supabase/client'

const ASSET_STORAGE_BUCKET = 'assets'

function sanitizeFileName(fileName: string) {
  return fileName.replace(/[^a-zA-Z0-9._-]/g, '-')
}

export async function uploadAssetFile(file: File) {
  const supabase = createClient()
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    throw new Error('로그인이 필요합니다.')
  }

  const path = `${user.id}/${Date.now()}-${sanitizeFileName(file.name)}`
  const { data, error } = await supabase.storage.from(ASSET_STORAGE_BUCKET).upload(path, file, {
    cacheControl: '3600',
    upsert: false,
  })

  if (error || !data?.path) {
    throw new Error(error?.message ?? '파일 업로드에 실패했습니다.')
  }

  return data.path
}
