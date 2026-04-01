'use client'

import type { ParsedPostingResponse } from '@/features/applications/api/parse-posting-url'
import { CreateApplicationDialog } from '@/features/applications/components/create-application-dialog'

interface CreateApplicationCaptureProps {
  initialStep: 'url' | 'preview' | 'direct'
  initialPostingUrlDraft?: string
  initialParsedPosting?: ParsedPostingResponse | null
  initialSelectedAssetIds?: string[]
}

export function CreateApplicationCapture({
  initialStep,
  initialPostingUrlDraft = '',
  initialParsedPosting = null,
  initialSelectedAssetIds = [],
}: CreateApplicationCaptureProps) {
  return (
    <CreateApplicationDialog
      open
      onClose={() => {}}
      initialStep={initialStep}
      initialPostingUrlDraft={initialPostingUrlDraft}
      initialParsedPosting={initialParsedPosting}
      initialSelectedAssetIds={initialSelectedAssetIds}
    />
  )
}
