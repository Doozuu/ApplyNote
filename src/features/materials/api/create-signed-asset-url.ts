import { createClient } from '@/lib/supabase/client'

const ASSET_STORAGE_BUCKET = 'assets'

export async function createSignedAssetUrl(path: string) {
  const supabase = createClient()
  const { data, error } = await supabase.storage.from(ASSET_STORAGE_BUCKET).createSignedUrl(path, 600)

  if (error || !data?.signedUrl) {
    throw new Error(error?.message ?? '파일 URL을 생성하지 못했습니다.')
  }

  return data.signedUrl
}
