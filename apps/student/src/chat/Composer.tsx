// Ô nhập "Ask your Coach…" (A2): nút gửi icon máy bay giấy xám; ô chỉ có số thì nút gửi tím.
import { Icons } from '@gsec/ui';
import { useState, type FormEvent } from 'react';
import { UI } from '../app/ui';
import { onlyDigits } from './resolve';

export function Composer({ placeholder, onSend }: { placeholder: string; onSend: (text: string) => void }) {
  const [text, setText] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    onSend(text);
    setText('');
  };
  const digits = onlyDigits(text);
  return (
    <form className="composer" onSubmit={submit}>
      <input
        className="ask"
        value={text}
        placeholder={placeholder}
        aria-label={placeholder}
        maxLength={300}
        enterKeyHint="send"
        autoComplete="off"
        onChange={(e) => setText(e.target.value)}
      />
      <button type="submit" className={digits ? 'send send--code' : 'send'} aria-label={UI.menu.send} disabled={!text.trim()}>
        <Icons.Send size={20} aria-hidden="true" />
      </button>
    </form>
  );
}
