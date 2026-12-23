// Thanh phát bài nghe tổng (Spec 5.4; Bộ tiêu chuẩn A3b) và mục Script ở card kết thúc.
import { Play, Square } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { formatTime, type Player } from './audio';

function usePlayer(player: Player) {
  const [s, setS] = useState({ t: player.time(), playing: player.playing() });
  useEffect(() => player.subscribe((e) => setS({ t: e.t, playing: e.playing })), [player]);
  return s;
}

export interface Segment {
  label: string;
  start: number;
  end: number;
}

export interface ListenBarProps {
  player: Player;
  /** `first`: lượt 1 bắt buộc nghe hết; `free`: lượt 2 trở đi, kéo được, có mốc đoạn. */
  pass: 'first' | 'free';
  segments: Segment[];
  onFirstDone?: () => void;
  labels: { play: string; stop: string; seek: string; part: (label: string) => string };
}

export function ListenBar({ player, pass, segments, onFirstDone, labels }: ListenBarProps) {
  const { t, playing } = usePlayer(player);
  const [part, setPart] = useState<number | null>(null);
  useEffect(
    () =>
      player.subscribe((e) => {
        if (e.ended && pass === 'first') onFirstDone?.();
        if (!e.playing) setPart(null);
      }),
    [player, pass, onFirstDone],
  );
  const toggle = () => {
    if (playing) {
      player.stop();
      if (pass === 'first') player.seek(0);
    } else {
      setPart(null);
      player.play();
    }
  };
  const pct = player.duration > 0 ? (t / player.duration) * 100 : 0;
  return (
    <div className="g-listen">
      <button type="button" className="g-btn g-btn--phone-main g-btn--soft g-btn--round g-listen__play" aria-label={playing ? labels.stop : labels.play} onClick={toggle}>
        {playing ? <Square size={18} aria-hidden="true" /> : <Play size={18} fill="currentColor" aria-hidden="true" />}
      </button>
      <div className="g-listen__track">
        {pass === 'first' ? (
          <div className="g-listen__bar" role="progressbar" aria-label={labels.seek} aria-valuemin={0} aria-valuemax={Math.round(player.duration)} aria-valuenow={Math.round(t)}>
            <div className="g-listen__fill" style={{ width: `${pct}%` }} />
          </div>
        ) : (
          <>
            <input
              className="g-listen__range"
              type="range"
              min={0}
              max={player.duration}
              step={0.1}
              value={t}
              aria-label={labels.seek}
              style={{ ['--g-pct' as string]: `${pct}%` }}
              onChange={(e) => player.seek(Number(e.target.value))}
            />
            <div className="g-listen__marks">
              {segments.map((s, i) => (
                <button
                  key={i}
                  type="button"
                  className={part === i ? 'g-mark g-mark--on' : 'g-mark'}
                  style={{ left: `${(s.start / player.duration) * 100}%` }}
                  aria-label={labels.part(s.label)}
                  onClick={() => {
                    player.stop();
                    player.seek(s.start);
                    setPart(i);
                    player.play(s.end);
                  }}
                >
                  <span className="g-mark__tick" aria-hidden="true" />
                  <span className="g-mark__n">{s.label}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
      <span className="g-listen__time">{formatTime(t)}</span>
    </div>
  );
}

export interface ScriptSegment extends Segment {
  text: string;
}

interface Word {
  text: string;
  start: number;
  seg: number;
}

/** Chia chữ của đoạn thành từ, thời điểm mỗi từ chia đều theo độ dài chữ (Bộ tiêu chuẩn A3b). */
export function scriptWords(segments: ScriptSegment[]): Word[] {
  const out: Word[] = [];
  segments.forEach((s, seg) => {
    const words = s.text.split(/\s+/).filter(Boolean);
    const total = words.reduce((n, w) => n + w.length + 1, 0) || 1;
    let acc = 0;
    for (const w of words) {
      out.push({ text: w, start: s.start + ((s.end - s.start) * acc) / total, seg });
      acc += w.length + 1;
    }
  });
  return out;
}

/** Mục Script: thanh phát phụ màu xám (không kéo, không mốc) và toàn văn; chạm chữ để nghe từ đó. */
export function ScriptView({ player, segments, labels }: { player: Player; segments: ScriptSegment[]; labels: { play: string; stop: string; tap: string } }) {
  const { t, playing } = usePlayer(player);
  const words = useMemo(() => scriptWords(segments), [segments]);
  useEffect(() => () => player.stop(), [player]);
  const current = words.findLastIndex((w) => w.start <= t);
  return (
    <div className="g-script">
      <div className="g-listen g-listen--plain">
        <button
          type="button"
          className="g-btn g-btn--phone-main g-btn--round"
          aria-label={playing ? labels.stop : labels.play}
          onClick={() => (playing ? player.stop() : player.play())}
        >
          {playing ? <Square size={18} aria-hidden="true" /> : <Play size={18} fill="currentColor" aria-hidden="true" />}
        </button>
        <div className="g-listen__bar" aria-hidden="true">
          <div className="g-listen__fill g-listen__fill--plain" style={{ width: `${player.duration ? (t / player.duration) * 100 : 0}%` }} />
        </div>
      </div>
      <p className="g-help">{labels.tap}</p>
      {segments.map((s, si) => (
        <p key={si} className="g-script__seg">
          <span className="g-script__label">{s.label}</span>
          {words.map((w, wi) =>
            w.seg === si ? (
              <button
                key={wi}
                type="button"
                className={['g-word', wi === current && (playing || t > 0) ? 'g-word--now' : '', wi < current ? 'g-word--read' : ''].filter(Boolean).join(' ')}
                onClick={() => {
                  player.stop();
                  player.seek(w.start);
                  player.play();
                }}
              >
                {w.text}
              </button>
            ) : null,
          )}
        </p>
      ))}
    </div>
  );
}
