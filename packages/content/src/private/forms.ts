// Danh mục phần riêng của 14 Task Form.
import chooseBank from '../forms/choose-bank/private';
import chooseMatrix from '../forms/choose-matrix/private';
import chooseNoKey from '../forms/choose-noKey/private';
import openAsk from '../forms/open-ask/private';
import openDialog from '../forms/open-dialog/private';
import openForm from '../forms/open-form/private';
import openPara from '../forms/open-para/private';
import openTalk from '../forms/open-talk/private';
import openWrite from '../forms/open-write/private';
import orderLabel from '../forms/order-label/private';
import orderPieces from '../forms/order-pieces/private';
import repeat from '../forms/repeat/private';
import shortBlanks from '../forms/short-blanks/private';
import shortSentence from '../forms/short-sentence/private';
import type { FormId } from '../public/formDef';
import type { FormModule } from './formModule';

/** Phần riêng của 14 Task Form, theo id. */
export const FORM_MODULES = {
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
} as const;

export function formModule(id: FormId): FormModule<unknown> {
  return FORM_MODULES[id] as unknown as FormModule<unknown>;
}
