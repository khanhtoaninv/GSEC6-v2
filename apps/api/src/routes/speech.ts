// Route nhận âm thanh của lượt làm (Kế hoạch v2 12.3 bước 3.4): kiểm tệp, kiểm đúng đơn vị đang làm, rồi gọi dịch vụ.
import { AttemptApi } from '@gsec/content';
import { graderFor } from '@gsec/grading';
import type { Hono } from 'hono';
import { loadAttempt } from '../domain/learning';
import { QuotaError, ServiceError, anonIdOf, transcribe } from '../domain/services';
import type { AppEnv } from '../env';
import { learnerPolicy } from '../policy';
import { apiError } from '../security/errors';
import { MAX_WAV_BYTES, readLimited, wavDuration } from '../security/wav';
import { defineRoute } from './define';

/** Bài có nhận câu trả lời bằng giọng nói không: dữ liệu bài thắng tham số Task Form. */
function speaks(body: unknown, params: Record<string, unknown>): boolean {
  const modes = (body as { modes?: unknown }).modes ?? params.modes;
  return Array.isArray(modes) && modes.includes('speak');
}

export function speechRoutes(app: Hono<AppEnv>): void {
  defineRoute(app, {
    method: 'post',
    path: '/api/attempts/:id/transcribe',
    policy: learnerPolicy,
    handler: async (c) => {
      const item = AttemptApi.ItemQuery.safeParse(c.req.query('item'));
      if (!item.success) return apiError(c, 400, 'invalid', { fields: ['item'] });
      const userId = c.get('user')?.id as string;
      const l = await loadAttempt(c.get('db'), c.req.param('id') as string, userId);
      const g = l && graderFor(l.doc.form);
      if (!l || g?.flow !== 'sequence' || !speaks(l.doc.body, l.params)) return apiError(c, 404, 'not_found');
      if (g.at(l.attempt.state) !== item.data) return apiError(c, 400, 'invalid', { fields: ['item'] });
      const wav = await readLimited(c.req.raw.body, MAX_WAV_BYTES);
      const durationMs = wav && wavDuration(wav);
      if (!wav || durationMs === null) return apiError(c, 400, 'invalid', { fields: ['(body)'] });
      try {
        const ctx = { db: c.get('db'), limiter: c.env.LIMITER, userId };
        const r = await transcribe(ctx, { anonId: await anonIdOf(l.attempt.id), wav, durationMs });
        return c.json(AttemptApi.TranscribeResponse.parse(r));
      } catch (e) {
        if (e instanceof QuotaError) return apiError(c, 429, 'rate_limited');
        if (e instanceof ServiceError) return apiError(c, 503, 'service_down');
        throw e;
      }
    },
  });
}
