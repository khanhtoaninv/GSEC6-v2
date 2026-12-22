// Lời sửa AI nháp → người duyệt, và ô "Thử câu" cho từ khóa (Spec 13.1a).
import { approveAll, correctionSlots, emptySlots, phraseTests, putCorrections, type TaskDoc } from '@gsec/content/private';
import { Button } from '@gsec/ui';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Api } from '../../app/apiClient';
import { errorText } from '../../app/ui';
import { typed } from './fields/env';

export function Corrections({ api, doc, onDoc }: { api: Api; doc: TaskDoc; onDoc: (d: TaskDoc) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(doc);
  latest.current = doc;
  const slots = correctionSlots(doc);
  if (slots.length === 0) return null;
  const empty = emptySlots(doc);
  const drafts = slots.filter((s) => s.value?.status === 'ai_draft').length;
  const suggest = async () => {
    setBusy(true);
    setError(null);
    try {
      const { corrections } = await api.suggestCorrections(empty.map((s) => ({ prompt: s.prompt, expect: s.expect.map((e) => ({ label: e.label, phrases: typed(e.phrases) })) })));
      // Trong lúc chờ, người soạn có thể đã viết hoặc xóa vài ô: chỉ điền ô vẫn còn trống.
      const still = new Set(emptySlots(latest.current).map((s) => s.path));
      onDoc(putCorrections(latest.current, empty.flatMap((s, i) => (still.has(s.path) && corrections[i] ? [{ path: s.path, value: { ...corrections[i], status: 'ai_draft' as const } }] : []))));
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <fieldset className="group">
      <legend>Lời sửa sau lần đầu sai</legend>
      <p className="small muted">
        {slots.length} ô · {empty.length} ô trống · {drafts} lời AI nháp chưa duyệt. Còn lời chưa duyệt thì không xuất bản được ở staging và production. Khi AI đang là giả lập, lời sinh ra là chữ mẫu có dấu "…" và phải viết lại.
      </p>
      <div className="group__row">
        <Button surface="desktop" tier="sm" disabled={busy || empty.length === 0} onClick={() => void suggest()}>
          Sinh lời sửa ({empty.length} ô trống)
        </Button>
        <Button surface="desktop" tier="sm" disabled={drafts === 0} onClick={() => onDoc(approveAll(doc))}>
          Duyệt tất cả ({drafts})
        </Button>
      </div>
      {error && (
        <p className="error small" role="status">
          {error}
        </p>
      )}
    </fieldset>
  );
}

const TRY_DELAY_MS = 400;

/** Gõ một câu để xem điều kiện nào đạt, nhờ cụm nào. So khớp ở API, đúng hàm chấm của học sinh. */
export function TrySentence({ api, doc }: { api: Api; doc: TaskDoc }) {
  const [text, setText] = useState('');
  const [hits, setHits] = useState<(string | null)[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const tests = useMemo(() => phraseTests(doc).map((t) => ({ label: t.label, groups: t.groups.map((g) => typed(g)) })), [doc]);
  useEffect(() => {
    setHits(null);
    if (!text.trim() || tests.length === 0) return undefined;
    let live = true;
    const timer = setTimeout(() => {
      api
        .tryPhrases(text, tests.flatMap((t) => t.groups))
        .then((r) => {
          if (!live) return;
          setHits(r.hits);
          setError(null);
        })
        .catch((e: unknown) => live && setError(errorText(e)));
    }, TRY_DELAY_MS);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [api, text, tests]);
  if (tests.length === 0) return null;
  let at = 0;
  return (
    <fieldset className="group">
      <legend>Thử câu</legend>
      <label className="field field--wide">
        <span>Câu của học sinh</span>
        <input value={text} maxLength={1200} autoComplete="off" onChange={(e) => setText(e.target.value)} />
      </label>
      {error && <p className="error small">{error}</p>}
      {hits && (
        <ul className="tries" aria-live="polite">
          {tests.map((t, i) => {
            const mine = t.groups.map(() => hits[at++] ?? null);
            const ok = mine.length > 0 && mine.every((h) => h !== null);
            return (
              <li key={i} className={ok ? 'tries__ok' : undefined}>
                {ok ? '✓' : '–'} {t.label}: {mine.map((h) => (h === null ? 'không khớp' : `khớp "${h}"`)).join(' · ') || 'chưa có từ khóa'}
              </li>
            );
          })}
        </ul>
      )}
    </fieldset>
  );
}
