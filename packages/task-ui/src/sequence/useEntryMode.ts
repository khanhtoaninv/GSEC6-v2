// Cách nhập Speak/Type của bài, nhớ lần chọn gần nhất theo dạng bài trên máy (Bộ tiêu chuẩn A3).
import type { EntryMode } from '@gsec/ui';
import { useState } from 'react';
import type { TaskCtx } from '../types';
import { firstMode, modesOf } from './model';

export function useEntryMode(form: string, body: { modes?: EntryMode[] | undefined; defaultMode?: EntryMode | undefined }, ctx: TaskCtx) {
  const key = `mode.${form}`;
  const [modes] = useState(() => modesOf(body, ctx.params, ctx.recorder !== undefined));
  const [mode, setMode] = useState(() => firstMode(modes, ctx.prefs?.get(key), body.defaultMode, ctx.params.defaultMode));
  const onMode = (m: EntryMode) => {
    setMode(m);
    ctx.prefs?.set(key, m);
  };
  return { modes, mode, onMode };
}
