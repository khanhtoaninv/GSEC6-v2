// Route nhận âm thanh của lượt làm (Kế hoạch v2 12.3 bước 3.4, 3.7): kiểm tệp, kiểm đúng đơn vị đang làm, rồi gọi dịch vụ.
import { AttemptApi } from '@gsec/content';
import type { Context, Hono } from 'hono';
import { saveState } from '../domain/learning';
import { keepRecording } from '../domain/recordings';
import { anonIdOf, assessReading, assessTalk, transcribe } from '../domain/services';
import type { AppEnv } from '../env';
import { learnerPolicy } from '../policy';
import { apiError, logError } from '../security/errors';
import { MAX_WAV_BYTES, readLimited, splitWav, wavDuration } from '../security/wav';
import { finishWith, serviceCtx, withGrader, type Loaded } from './attempt';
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

/** Lưu bản ghi khi phụ huynh đồng ý. Không lưu được thì ghi lỗi, học sinh vẫn làm bài tiếp. */
async function keep(c: Context<AppEnv>, l: Loaded, item: number, audio: { wav: Uint8Array; durationMs: number }): Promise<void> {
  const { id: attemptId, studentId } = l.attempt;
  await keepRecording(c.get('db'), c.env.MEDIA, { attemptId, studentId, item, wav: audio.wav, durationMs: audio.durationMs }).catch((e: unknown) => logError(c, e));
}

const badItem = (c: Context<AppEnv>) => apiError(c, 400, 'invalid', { fields: ['item'] });
const badAudio = (c: Context<AppEnv>) => apiError(c, 400, 'invalid', { fields: ['(body)'] });

export function speechRoutes(app: Hono<AppEnv>): void {
  defineRoute(app, {
    method: 'post',
    path: '/api/attempts/:id/transcribe',
    policy: learnerPolicy,
    handler: (c) =>
      withGrader(c, ['sequence', 'rubric', 'form'], async (l, g) => {
        // Bài nói và biểu mẫu luôn dùng micro, không khai báo cách nhập.
        const sound = g.flow === 'rubric' ? g.sound : undefined;
        if (!sound && g.flow !== 'form' && !speaks(l.doc.body, l.params)) return apiError(c, 404, 'not_found');
        const item = itemOf(c);
        const { state } = l.attempt;
        if (item === undefined || !(g.flow === 'form' ? g.hears(l.doc.body, state, item) : g.at(state) === item)) return badItem(c);
        const audio = await audioOf(c, l);
        if (!audio) return badAudio(c);
        const heard = await transcribe(serviceCtx(c), audio);
        await keep(c, l, item, audio);
        if (sound?.needs(l.doc.body, item)) {
          // Điểm phát âm chỉ nằm ở trạng thái lượt làm, không gửi về App (Spec 8.5: bài mở không hiện điểm).
          const score = await assessTalk(serviceCtx(c), audio.anonId, splitWav(audio.wav, AttemptApi.RECORDING.readMaxMs));
          await saveState(c.get('db'), l.attempt, sound.note(state, score));
        }
        return c.json(AttemptApi.TranscribeResponse.parse(heard));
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
        const reading = await assessReading(serviceCtx(c), { ...audio, ...g.plan(body, l.attempt.state, item) });
        await keep(c, l, item, audio);
        const { state, ok, done, label, score } = g.apply(body, l.attempt.state, item, reading, l);
        const step = ok ? null : g.step(body, state, l);
        const finish = done ? await finishWith(c, l, g.finish(body, state)) : null;
        if (!done) await saveState(c.get('db'), l.attempt, state);
        return c.json(AttemptApi.ReadResponse.parse({ ok, item, score, label, step, finish, simulated: reading.simulated }));
      }),
  });
}
