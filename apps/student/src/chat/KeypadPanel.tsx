// Keypad nối với danh sách mã (Spec 4.1): 5 số hoặc 3 số cuối; chip Lesson của Lesson đang gõ.
import type { TaskList } from '@gsec/content';
import { Keypad } from '@gsec/ui';
import { useState } from 'react';
import { keypadChips, keypadTarget } from './resolve';

export function KeypadPanel({
  list,
  lastLesson,
  onClose,
  onOpen,
  texts,
}: {
  list: TaskList | null;
  lastLesson: number;
  onClose: () => void;
  onOpen: (code: string) => void;
  texts: { enter: string };
}) {
  const [value, setValue] = useState('');
  const target = keypadTarget(value, list);
  return (
    <Keypad
      value={value}
      onChange={setValue}
      title={target.title}
      canOpen={target.code !== null}
      onOpen={() => target.code && onOpen(target.code)}
      onClose={onClose}
      chips={keypadChips(value, list, lastLesson)}
      onChip={(code) => onOpen(code)}
      labels={{ open: 'Open', close: 'Close', delete: 'Delete', enter: texts.enter, lessons: 'Lesson' }}
    />
  );
}
