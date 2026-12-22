// Nghe lại bản vừa thu, từ bộ nhớ máy (Spec 11.1). Không tự phát.
import { useEffect, useRef, useState } from 'react';
import { IconButton } from './Button';
import { Listen, Play, Square } from './icons';

/** `secondary` là nút loa 32px cạnh mic của bài đọc theo mẫu (Spec 8.4). */
export function ReplayButton({
  wav,
  labels,
  tier = 'main',
  paused = false,
  disabled = false,
}: {
  wav: Blob;
  labels: { play: string; stop: string };
  tier?: 'main' | 'secondary';
  paused?: boolean;
  disabled?: boolean;
}) {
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
  const size = tier === 'main' ? 18 : 16;
  const Icon = tier === 'main' ? Play : Listen;
  return (
    <IconButton surface="phone" tier={tier} label={playing ? labels.stop : labels.play} disabled={disabled} onClick={toggle}>
      {playing ? <Square size={size} aria-hidden="true" /> : <Icon size={size} aria-hidden="true" />}
    </IconButton>
  );
}
