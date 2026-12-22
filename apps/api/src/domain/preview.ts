// Xem trước của Admin (luật 5; Spec 13.1b): chấm bằng đúng bộ chấm của học sinh nhưng không ghi lượt làm nào. Trạng thái nằm
// ở console. AI và chấm phát âm luôn dùng bản Giả lập để không tốn tiền và không trừ hạn mức.
import { simulated } from '@gsec/adapters';
import { AttemptApi, SessionApi, formDef, resolveFormTexts, resolveParams } from '@gsec/content';
import { checkFormLayer, checkTask, toPublic, type Authoring, type FormLayer, type Issue, type PreviewResponse, type TaskDoc } from '@gsec/content/private';
import { graderFor, type Grader } from '@gsec/grading';
import type { z } from 'zod';
import type { Db } from './db';
import { formLayer } from './drafts';
import { FLOWS, finishCard, playFirst, playKeep, playRead, playRepair, playUnit, type Outcome, type Play } from './play';
import { demoSource } from './saved';

type Step = z.output<typeof Authoring.PreviewStep>;
type Flow = Grader['flow'];

const never = new AbortController().signal;
const judge: Parameters<typeof playFirst>[3] = async (ask) => (await simulated.ai.judge({ ...ask, anonId: 'preview' }, never)).value;

const REPLIES = {
  first: AttemptApi.FirstResponse,
  repair: AttemptApi.RepairResponse,
  unit: AttemptApi.UnitResponse,
  keep: AttemptApi.KeepResponse,
  read: AttemptApi.ReadResponse,
} as const;

/** Bộ chấm của bài nếu bước này thuộc khuôn luồng của nó. */
function graderOf<F extends Flow>(doc: TaskDoc, flows: readonly F[]): Extract<Grader, { flow: F }> | null {
  const g = graderFor(doc.form);
  return g && (flows as readonly Flow[]).includes(g.flow) ? (g as Extract<Grader, { flow: F }>) : null;
}

async function run(p: Play, step: Exclude<Step, { do: 'open' | 'save' }>): Promise<Outcome | null> {
  switch (step.do) {
    case 'first': {
      const g = graderOf(p.doc, FLOWS.first);
      return g && playFirst(p, g, step, judge);
    }
    case 'repair': {
      const g = graderOf(p.doc, FLOWS.repair);
      return g && playRepair(p, g, step, judge);
    }
    case 'unit': {
      const g = graderOf(p.doc, FLOWS.unit);
      return g && playUnit(p, g, step, judge);
    }
    case 'keep': {
      const g = graderOf(p.doc, FLOWS.keep);
      return g && playKeep(p, g, step);
    }
    case 'read': {
      const g = graderOf(p.doc, FLOWS.read);
      if (!g) return null;
      const audio = { anonId: 'preview', wav: new Uint8Array(), durationMs: 0 };
      const { value } = await simulated.pronunciation.assess({ ...audio, ...g.plan(p.doc.body, p.state, step.item) }, never);
      return playRead(p, g, step.item, { ...value, simulated: true });
    }
  }
}

export type PreviewResult = ({ ok: true } & PreviewResponse) | { ok: false; issues: Issue[] };

/** `draft`: chữ và tham số Task Form đang soạn; bỏ trống thì dùng bản đang chạy. */
export async function previewStep(db: Db, raw: Record<string, unknown>, state: unknown, step: Step, draft?: FormLayer): Promise<PreviewResult> {
  const check = checkTask(raw);
  const doc = check.task;
  if (!check.valid || !doc) return { ok: false, issues: check.issues.filter((i) => i.level === 'error') };
  const def = formDef(doc.form);
  const wrong = draft ? checkFormLayer(doc.form, draft) : [];
  if (wrong.length) return { ok: false, issues: wrong };
  const layer = draft ?? (await formLayer(db, doc.form));
  const texts = resolveFormTexts(def, layer, doc.overrides);
  const params = resolveParams(def, layer, doc.overrides) as Record<string, unknown>;
  const after = { next: null, unitDone: false };
  if (step.do === 'open') {
    const source = demoSource(doc);
    const aiSimulated = def.grading === 'rubric' ? true : undefined;
    return { ok: true, state: graderFor(doc.form)?.init(doc.body) ?? null, reply: SessionApi.OpenTask.parse({ status: 'ready', task: toPublic(doc), texts, params, source, aiSimulated }) };
  }
  if (step.do === 'save') {
    const g = graderOf(doc, FLOWS.save);
    return g ? { ok: true, state: null, reply: finishCard(doc, g.save(doc.body, step.choice, step.other).core, after) } : { ok: false, issues: [] };
  }
  // Bước chấm cần trạng thái mà bước `open` đã trả về.
  if (state === null || state === undefined) return { ok: false, issues: [] };
  const o = await run({ doc, texts, params, state }, step);
  if (!o) return { ok: false, issues: [] };
  return { ok: true, state: o.state, reply: REPLIES[step.do].parse({ ...o.reply, finish: o.end ? finishCard(doc, o.end.core, after) : null }) };
}
