// Route nhận âm thanh của lượt làm (Kế hoạch v2 12.3 bước 3.4, 3.7): kiểm tệp, kiểm đúng đơn vị đang làm, rồi gọi dịch vụ.
import { AttemptApi } from '@gsec/content';
import type { Context, Hono } from 'hono';
import { saveState } from '../domain/learning';
import { anonIdOf, assessReading, transcribe, type ServiceCtx } from '../domain/services';
import type { AppEnv } from '../env';
import { learnerPolicy } from '../policy';
import { apiError } from '../security/errors';
import { MAX_WAV_BYTES, readLimited, wavDuration } from '../security/wav';
import { finishWith, withGrader, type Loaded } from './attempt';
import { defineRoute } from './define';

/** Bài có nhận câu trả lời bằng giọng nói không: dữ liệu bài thắng tham số Task Form. */
function speaks(body: unknown, params: Record<string, unknown>): boolean {
  const modes = (body as { modes?: unknown }).modes ?? params.modes;
  return Array.isArray(modes) && modes.includes('speak');
}

const itemOf = (c: Context<AppEnv>) => AttemptApi.ItemQuery.safeParse(c.req.query('item')).data;

/** Bản ghi trong thân yêu cầu, đã kiểm định dạng và thời lượng; sai thì null. */
async function audioOf(c: Context<AppEnv>, l: Loaded, maxMs?: number) {
  const wav = await readLimited(c.req.raw.body, MAX_WAV_BYTES);
  const durationMs = wav && wavDuration(wav, maxMs);
  return wav && durationMs !== null ? { anonId: await anonIdOf(l.attempt.id), wav, durationMs } : null;
}

const ctxOf = (c: Context<AppEnv>): ServiceCtx => ({ db: c.get('db'), limiter: c.env.LIMITER, userId: c.get('user')?.id as string });
const badItem = (c: Context<AppEnv>) => apiError(c, 400, 'invalid', { fields: ['item'] });
const badAudio = (c: Context<AppEnv>) => apiError(c, 400, 'invalid', { fields: ['(body)'] });

export function speechRoutes(app: Hono<AppEnv>): void {
  defineRoute(app, {
    method: 'post',
    path: '/api/attempts/:id/transcribe',
    policy: learnerPolicy,
    handler: (c) =>
      withGrader(c, ['sequence'], async (l, g) => {
        if (!speaks(l.doc.body, l.params)) return apiError(c, 404, 'not_found');
        if (g.at(l.attempt.state) !== itemOf(c)) return badItem(c);
        const audio = await audioOf(c, l);
        if (!audio) return badAudio(c);
        return c.json(AttemptApi.TranscribeResponse.parse(await transcribe(ctxOf(c), audio)));
      }),
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/attempts/:id/read',
    policy: learnerPolicy,
    handler: (c) =>
      withGrader(c, ['scale'], async (l, g) => {
        const item = itemOf(c);
        if (item === undefined || g.at(l.attempt.state) !== item) return badItem(c);
        const audio = await audioOf(c, l, AttemptApi.RECORDING.readMaxMs);
        if (!audio) return badAudio(c);
        const { body } = l.doc;
        const reading = await assessReading(ctxOf(c), { ...audio, ...g.plan(body, l.attempt.state, item) });
        const { state, ok, done, label, score } = g.apply(body, l.attempt.state, item, reading, l);
        const step = ok ? null : g.step(body, state, l);
        const finish = done ? await finishWith(c, l, g.finish(body, state)) : null;
        if (!done) await saveState(c.get('db'), l.attempt, state);
        return c.json(AttemptApi.ReadResponse.parse({ ok, item, score, label, step, finish, simulated: reading.simulated }));
      }),
  });
}
