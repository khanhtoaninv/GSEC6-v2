// Nút nghe ngắn 32px bên trái nội dung (Spec 5.2). Máy không có giọng đọc dùng được thì không hiện.
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { IconButton } from './Button';
import { Listen, Square } from './icons';
import type { Voice } from './voice';

export function ListenButton({ voice, text, paused = false }: { voice: Voice; text: string; paused?: boolean }) {
  const ready = useSyncExternalStore(voice.subscribe, voice.ready);
  const [on, setOn] = useState(false);
  /** Lần đọc gần nhất: lời đọc cũ kết thúc muộn không tắt nhầm nút. */
  const turn = useRef(0);
  useEffect(() => {
    if (paused) voice.stop();
  }, [paused, voice]);
  useEffect(() => () => voice.stop(), [voice, text]);
  if (!ready) return null;
  return (
    <IconButton
      surface="phone"
      tier="secondary"
      variant="soft"
      label={on ? 'Stop' : 'Listen'}
      onClick={() => {
        if (on) return voice.stop();
        const mine = ++turn.current;
        setOn(true);
        voice.speak(text, () => {
          if (turn.current === mine) setOn(false);
        });
      }}
    >
      {on ? <Square size={14} aria-hidden="true" /> : <Listen size={16} aria-hidden="true" />}
    </IconButton>
  );
}
