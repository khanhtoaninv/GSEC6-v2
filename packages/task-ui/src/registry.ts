// Danh mục module dạng bài (Kế hoạch v2 bước 1.6): Task Form → module. Dạng chưa có trả null (App báo chat.later).
import type { FormId } from '@gsec/content';
import type { ComponentType } from 'react';
import { ChooseBatch } from './choose/ChooseBatch';
import { ChooseNoKey } from './choose/NoKey';
import { BlanksBatch } from './blanks/BlanksBatch';
import { OrderBatch } from './order/OrderBatch';
import { SentenceSequence } from './sequence/SentenceSequence';
import { AskSequence } from './dialog/AskSequence';
import { DialogSequence } from './dialog/DialogSequence';
import { RepeatSequence } from './repeat/RepeatSequence';
import { FormBatch } from './open/FormBatch';
import { ParaSequence } from './open/ParaSequence';
import { TalkSequence } from './open/TalkSequence';
import { WriteSequence } from './open/WriteSequence';
import type { TaskProps } from './types';

// Mỗi module nhận đúng biến thể bài của dạng mình; danh mục giữ kiểu chung.
type AnyModule = ComponentType<TaskProps<never>>;

export const MODULES: Partial<Record<FormId, AnyModule>> = {
  'choose.matrix': ChooseBatch,
  'choose.bank': ChooseBatch,
  'choose.noKey': ChooseNoKey,
  'order.label': OrderBatch,
  'order.pieces': SentenceSequence,
  'short.blanks': BlanksBatch,
  'short.sentence': SentenceSequence,
  repeat: RepeatSequence,
  'open.write': WriteSequence,
  'open.talk': TalkSequence,
  'open.form': FormBatch,
  'open.para': ParaSequence,
  'open.dialog': DialogSequence,
  'open.ask': AskSequence,
};

export function moduleFor(form: FormId): ComponentType<TaskProps> | null {
  return (MODULES[form] as ComponentType<TaskProps> | undefined) ?? null;
}

export function isSupported(form: FormId): boolean {
  return moduleFor(form) !== null;
}
