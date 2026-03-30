import { z } from 'zod'

export const magicLinkSchema = z.object({
  email: z.string().email('유효한 이메일을 입력해주세요.'),
})

export type MagicLinkInput = z.infer<typeof magicLinkSchema>
