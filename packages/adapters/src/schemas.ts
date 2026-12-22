// Lược đồ kết quả: mọi trả lời của dịch vụ (kể cả bản thật sau này) phải qua đây, sai thì coi là lỗi dịch vụ.
import { z } from 'zod';
import type { JudgeRequest, JudgeResult, PronunciationResult, SuggestRequest, Suggestions } from './types';

const sentence = z.string().trim().min(1).max(300);

/** Đúng đủ các tiêu chí đã hỏi, mỗi tiêu chí một lần; góp ý không quá `maxTips`. */
export function judgeSchema(req: Pick<JudgeRequest, 'criteria' | 'maxTips'>): z.ZodType<JudgeResult> {
  const ids = req.criteria.map((c) => c.id).sort();
  return z
    .object({
      praise: sentence.nullable(),
      criteria: z.array(z.object({ id: z.string(), met: z.boolean() })),
      tips: z.array(sentence).max(req.maxTips),
    })
    .refine((r) => JSON.stringify(r.criteria.map((c) => c.id).sort()) === JSON.stringify(ids), { message: 'Thiếu hoặc thừa tiêu chí.' });
}

/** Đủ một lời sửa cho mỗi mục đã hỏi. */
export const suggestSchema = (req: SuggestRequest): z.ZodType<Suggestions> => z.array(z.object({ en: sentence, vi: sentence })).length(req.items.length);

export const TranscriptSchema: z.ZodType<{ text: string }> = z.object({ text: z.string().max(4000) });

export const PronunciationSchema: z.ZodType<PronunciationResult> = z.object({
  score: z.number().min(0).max(100),
  weak: z.array(z.string()),
});

export const SentSchema: z.ZodType<{ messageId: string }> = z.object({ messageId: z.string().min(1).max(200) });
