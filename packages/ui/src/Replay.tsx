// Nghe lại bản vừa thu, từ bộ nhớ máy (Spec 11.1). Không tự phát.
import { useEffect, useRef, useState } from 'react';
import { IconButton } from './Button';
import { Play, Square } from './icons';

export function ReplayButton({ wav, labels, paused = false, disabled = false }: { wav: Blob; labels: { play: string; stop: string }; paused?: boolean; disabled?: boolean }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  useEffect(() => {
    const url = URL.createObjectURL(wav);
    const el = new Audio(url);
    el.onended = el.onpause = () => setPlaying(false);
    audio.current = el;
    return () => {
      el.onended = el.onpause = null;
      el.pause();
      URL.revokeObjectURL(url);
      setPlaying(false);
    };
  }, [wav]);
  useEffect(() => {
    if (paused) audio.current?.pause();
  }, [paused]);
  const toggle = () => {
    const el = audio.current;
    if (!el) return;
    if (playing) return el.pause();
    el.currentTime = 0;
    setPlaying(true);
    el.play().catch(() => setPlaying(false));
  };
  return (
    <IconButton surface="phone" tier="main" label={playing ? labels.stop : labels.play} disabled={disabled} onClick={toggle}>
      {playing ? <Square size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
    </IconButton>
  );
}
