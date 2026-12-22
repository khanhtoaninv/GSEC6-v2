// Danh mục phần soạn của 14 Task Form và khung bài mới.
import chooseBank from '../../forms/choose-bank/editor';
import chooseMatrix from '../../forms/choose-matrix/editor';
import chooseNoKey from '../../forms/choose-noKey/editor';
import openAsk from '../../forms/open-ask/editor';
import openDialog from '../../forms/open-dialog/editor';
import openForm from '../../forms/open-form/editor';
import openPara from '../../forms/open-para/editor';
import openTalk from '../../forms/open-talk/editor';
import openWrite from '../../forms/open-write/editor';
import orderLabel from '../../forms/order-label/editor';
import orderPieces from '../../forms/order-pieces/editor';
import repeat from '../../forms/repeat/editor';
import shortBlanks from '../../forms/short-blanks/editor';
import shortSentence from '../../forms/short-sentence/editor';
import { PLACEHOLDER } from '../../common/public';
import type { FormId } from '../../public/formDef';
import { TaskDoc } from '../task';
import type { FormEditor } from './fields';

export const FORM_EDITORS: Record<FormId, FormEditor> = {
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
};

/** Khung bài mới (Spec 13.1c): lưu nháp được ngay; mọi chỗ chưa nhập ghi "…" nên chưa xuất bản được. */
export function newTask(form: FormId, code: string): TaskDoc {
  return TaskDoc.parse({
    code,
    title: PLACEHOLDER,
    form,
    intro: { heading: PLACEHOLDER, body: PLACEHOLDER },
    introVi: PLACEHOLDER,
    tag: '',
    provisional: { flag: false, notes: [] },
    body: structuredClone(FORM_EDITORS[form].blank),
  });
}
