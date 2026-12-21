// Danh mục phần công khai của 14 Task Form.
import type { z } from 'zod';
import * as chooseBank from '../forms/choose-bank/public';
import * as chooseMatrix from '../forms/choose-matrix/public';
import * as chooseNoKey from '../forms/choose-noKey/public';
import * as openAsk from '../forms/open-ask/public';
import * as openDialog from '../forms/open-dialog/public';
import * as openForm from '../forms/open-form/public';
import * as openPara from '../forms/open-para/public';
import * as openTalk from '../forms/open-talk/public';
import * as openWrite from '../forms/open-write/public';
import * as orderLabel from '../forms/order-label/public';
import * as orderPieces from '../forms/order-pieces/public';
import * as repeat from '../forms/repeat/public';
import * as shortBlanks from '../forms/short-blanks/public';
import * as shortSentence from '../forms/short-sentence/public';
import type { FormDef, FormId } from './formDef';

/** Phần công khai của 14 Task Form, theo id. Thêm dạng mới = thêm một dòng ở đây. */
export const PUBLIC_FORMS = {
  'choose.matrix': chooseMatrix,
  'choose.bank': chooseBank,
  'choose.noKey': chooseNoKey,
  'order.label': orderLabel,
  'order.pieces': orderPieces,
  'short.blanks': shortBlanks,
  'short.sentence': shortSentence,
  repeat,
  'open.write': openWrite,
  'open.talk': openTalk,
  'open.form': openForm,
  'open.para': openPara,
  'open.dialog': openDialog,
  'open.ask': openAsk,
} as const satisfies Record<FormId, { def: FormDef; publicBody: z.ZodType }>;

export function formDef(id: FormId): FormDef {
  return PUBLIC_FORMS[id].def;
}

export const FORM_DEFS: readonly FormDef[] = Object.values(PUBLIC_FORMS).map((m) => m.def);
