// Bài làm dở khi mở lại App (Spec 4.5): câu hỏi của Coach và lời mở bài dùng chung với lúc mở mã mới.
import type { ReadyTask, Source } from '@gsec/content';
import { t } from '../app/chatTexts';
import { newId, type Item } from './model';

/** Coach hỏi làm tiếp hay làm lại; bài chỉ mở khi học sinh chọn. */
export function resumeAsk(code: string): Item[] {
  return [
    { id: newId(), kind: 'coach', text: t('chat.resume', { code }), vi: t('chat.resumeVi', { code }) },
    {
      id: newId(),
      kind: 'chips',
      chosen: null,
      chips: [
        { id: 'resume', label: t('chat.keepGoing'), action: { kind: 'resume', code } },
        { id: 'restart', label: t('chat.startAgain'), action: { kind: 'restart', code } },
      ],
    },
  ];
}

/** Chưa có bài lưu ở mã nguồn: Coach nhắc mã đó, App vẫn cho làm với ghi chú mẫu (D6). */
function missingSource(source: Source | undefined): Item[] {
  if (!source || source.saved || !source.code) return [];
  return [{ id: newId(), kind: 'coach', text: t('chat.sourceMissing', { code: source.code }), vi: t('chat.sourceMissingVi', { code: source.code }) }];
}

/** Lời Coach trước card bài: mã và tên bài, hướng dẫn, nhắc mã nguồn. */
export function taskIntro({ task, source }: ReadyTask): Item[] {
  return [
    { id: newId(), kind: 'coach', text: `<b>${task.code}</b> · ${task.title}` },
    { id: newId(), kind: 'coach', text: task.intro.body, vi: task.introVi || undefined },
    ...missingSource(source),
  ];
}
