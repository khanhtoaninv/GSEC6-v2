// Phiên xem trước (Spec 13.1b, luật 5): chờ 400 ms sau lần sửa cuối rồi mở lại bài qua API; chấm từng bước cũng qua API,
// trạng thái chấm giữ ở đây và không có lượt làm nào được ghi.
import type { Finish, FirstResponse, KeepResponse, OpenTask, ReadResponse, RepairResponse, UnitResponse } from '@gsec/content';
import type { FormLayer, PreviewStep, TaskDoc } from '@gsec/content/private';
import type { TaskApi } from '@gsec/task-ui';
import { useEffect, useState } from 'react';
import type { Api } from '../../app/apiClient';
import { errorText } from '../../app/ui';

export const PREVIEW_DELAY_MS = 400;

export interface Session {
  /** Đổi mỗi lần mở lại, để module bài bắt đầu từ đầu. */
  key: number;
  open: Extract<OpenTask, { status: 'ready' }>;
  api: TaskApi;
}

type Send = (state: unknown, step: PreviewStep) => ReturnType<Api['preview']>;

function playApi(send: Send, first: unknown): TaskApi {
  let state = first;
  const step = async <T>(s: PreviewStep): Promise<T> => {
    const r = await send(state, s);
    state = r.state;
    return r.reply as T;
  };
  return {
    first: (answers, unchecked = false) => step<FirstResponse>({ do: 'first', answers, unchecked }),
    repair: (item, answer) => step<RepairResponse>({ do: 'repair', item, answer }),
    unit: (item, answer, mode) => step<UnitResponse>({ do: 'unit', item, answer, mode }),
    // Bộ ghi âm giả lập không có tiếng để gửi: chữ để trống, người soạn gõ câu muốn thử.
    transcribe: async () => ({ text: '', simulated: true }),
    read: (item) => step<ReadResponse>({ do: 'read', item }),
    keep: (item, unchecked, work) => step<KeepResponse>({ do: 'keep', item, unchecked, ...work }),
    save: (choice, other) => step<Finish>({ do: 'save', choice, ...(other === undefined ? {} : { other }) }),
  };
}

/**
 * `ready`: bài không còn lỗi cấu trúc. Còn lỗi thì giữ bản xem trước gần nhất.
 * `layer`: chữ và tham số Task Form đang soạn; bỏ trống thì dùng bản đang chạy.
 */
export function usePreview(api: Api, doc: TaskDoc, ready: boolean, layer?: FormLayer) {
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (!ready) return undefined;
    let live = true;
    const send: Send = (state, step) => (layer ? api.preview(doc, state, step, layer) : api.preview(doc, state, step));
    const timer = setTimeout(() => {
      send(null, { do: 'open' })
        .then((r) => {
          if (!live) return;
          setError(null);
          setSession((s) => ({ key: (s?.key ?? 0) + 1, open: r.reply as Session['open'], api: playApi(send, r.state) }));
        })
        .catch((e: unknown) => live && setError(errorText(e)));
    }, PREVIEW_DELAY_MS);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [api, doc, ready, round, layer]);
  return { session, error, restart: () => setRound((n) => n + 1) };
}
