// Audio và script của bài (Spec 13.1b, 11.2): nguồn, tải tệp, chia đoạn. Tệp tải lên gắn vào bản nháp; học sinh chỉ nghe
// được sau khi xuất bản.
import { Authoring } from '@gsec/content/private';
import { Button } from '@gsec/ui';
import { useEffect, useRef, useState } from 'react';
import { ApiError } from '../../../app/apiClient';
import { useAsk } from '../../../app/ask';
import { errorText } from '../../../app/ui';
import { NumberBox, SelectBox, TextBox } from './basic';
import { RowButtons, move } from './tables';
import type { Env } from './env';

type Segment = { label: string; start: number; end: number; script?: string };
interface Audio {
  file?: string;
  segments: Segment[];
}
type Source = 'sim' | 'file';

const SOURCES = [
  ['sim', 'Giả lập (chưa có tệp)'],
  ['file', 'Tải lên'],
] as const;
const NEXT_LENGTH = 5;
const round = (t: number) => Math.round(t * 10) / 10;

/** Nghe tệp đang chọn để lấy mốc; tải về một lần. */
function useFile(env: Env, file: string | undefined) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { api } = env;
  useEffect(() => {
    setUrl(null);
    setError(null);
    if (!file) return undefined;
    let made: string | null = null;
    let live = true;
    api
      .audio(file)
      .then((b) => {
        if (!live) return;
        made = URL.createObjectURL(b);
        setUrl(made);
      })
      .catch((e: unknown) => live && setError(errorText(e)));
    return () => {
      live = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [api, file]);
  return { url, error };
}

export function AudioBox({ value, env, onChange }: { value: unknown; env: Env; onChange: (v: Audio | undefined) => void }) {
  const audio = value as Audio | undefined;
  const ask = useAsk();
  const player = useRef<HTMLAudioElement>(null);
  const [source, setSource] = useState<Source>(audio?.file ? 'file' : 'sim');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const file = useFile(env, audio?.file);
  const latest = useRef(audio);
  latest.current = audio;
  // Tải tệp mất vài giây: ghi bằng hàm mới nhất để không đè lên chỗ người soạn vừa sửa.
  const save = useRef(onChange);
  save.current = onChange;

  const setKind = async (v: string | undefined) => {
    if (v === undefined) {
      if (!audio || (await ask({ title: 'Bỏ audio của bài này?', text: 'Toàn bộ script và các đoạn đã chia cũng mất.', yes: 'Bỏ audio', danger: true }))) save.current(undefined);
      return;
    }
    setSource(v as Source);
    if (!audio) onChange({ segments: [{ label: '1', start: 0, end: NEXT_LENGTH }] });
    else if (v === 'sim' && audio.file) onChange({ segments: audio.segments });
  };
  const upload = async (f: File | undefined) => {
    if (!f || !env.taskId) return;
    if (f.size > Authoring.MAX_AUDIO_BYTES) return setError('Tệp quá 10 MB.');
    setBusy(true);
    setError(null);
    try {
      const r = await env.api.uploadAudio(env.taskId, f);
      save.current({ file: r.file, segments: latest.current?.segments ?? [] });
    } catch (e) {
      setError(e instanceof ApiError && e.code === 'invalid' ? 'Chỉ nhận tệp MP3, M4A hoặc WAV, tối đa 10 MB.' : errorText(e));
    } finally {
      setBusy(false);
    }
  };
  const segments = audio?.segments ?? [];
  const put = (next: Segment[]) => audio && onChange({ ...audio, segments: next });
  const edit = (i: number, part: Partial<Segment>) =>
    put(
      segments.map((s, j) => {
        if (j !== i) return s;
        const next = { ...s, ...part };
        if (next.script === undefined) delete next.script;
        return next;
      }),
    );
  const mark = (i: number, side: 'start' | 'end') => player.current && edit(i, { [side]: round(player.current.currentTime) });
  const last = segments.at(-1);

  return (
    <fieldset id="part-audio" className="group" tabIndex={-1}>
      <legend>Audio và script</legend>
      <SelectBox label="Nguồn audio" value={audio ? source : ''} none="Không có audio" options={SOURCES} help="Gen AI có sau khi nối dịch vụ thật (3B)." onChange={(v) => void setKind(v)} />
      {audio && source === 'file' && (
        <>
          <label className="field field--wide">
            <span>Tệp MP3, M4A hoặc WAV, tối đa 10 MB</span>
            <input
              type="file"
              accept=".mp3,.m4a,.wav,audio/mpeg,audio/mp4,audio/wav"
              disabled={busy || !env.taskId}
              onChange={(e) => {
                void upload(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            {!env.taskId && <small>Lưu nháp bài trước, rồi mở lại để tải tệp.</small>}
          </label>
          {busy && <p className="muted small">Đang tải tệp lên…</p>}
          {audio.file && !file.url && !file.error && <p className="muted small">Đang mở tệp…</p>}
          {file.url && <audio ref={player} className="player player--wide" src={file.url} controls aria-label="Nghe tệp audio của bài" />}
        </>
      )}
      {(error ?? file.error) && (
        <p className="error small" role="status">
          {error ?? file.error}
        </p>
      )}
      {segments.map((s, i) => (
        <div key={i} className="group__item" data-path={`body.audio.segments.${i}`}>
          <div className="group__row">
            <TextBox label={`Đoạn ${i + 1} · nhãn`} value={s.label} onChange={(v) => edit(i, { label: v ?? '' })} />
            <NumberBox label="Bắt đầu (giây)" value={s.start} min={0} max={3600} step={0.1} onChange={(v) => edit(i, { start: v ?? 0 })} />
            <NumberBox label="Kết thúc (giây)" value={s.end} min={0} max={3600} step={0.1} onChange={(v) => edit(i, { end: v ?? 0 })} />
            <RowButtons what={`đoạn ${i + 1}`} at={i} count={segments.length} onMove={(to) => put(move(segments, i, to))} onRemove={() => put(segments.filter((_, j) => j !== i))} />
          </div>
          {file.url && (
            <div className="group__row">
              <Button surface="desktop" tier="sm" aria-label={`Lấy chỗ đang nghe làm bắt đầu đoạn ${i + 1}`} onClick={() => mark(i, 'start')}>
                Bắt đầu ở đây
              </Button>
              <Button surface="desktop" tier="sm" aria-label={`Lấy chỗ đang nghe làm kết thúc đoạn ${i + 1}`} onClick={() => mark(i, 'end')}>
                Kết thúc ở đây
              </Button>
            </div>
          )}
          <TextBox label={`Chữ của đoạn ${i + 1}`} value={s.script} long optional help="Học sinh chỉ thấy ở card kết thúc." onChange={(v) => edit(i, { script: v })} />
        </div>
      ))}
      {audio && (
        <Button surface="desktop" tier="sm" onClick={() => put([...segments, { label: String(segments.length + 1), start: last?.end ?? 0, end: (last?.end ?? 0) + NEXT_LENGTH }])}>
          + Đoạn
        </Button>
      )}
    </fieldset>
  );
}
