// Phần RIÊNG của @gsec/content (có đáp án): chỉ dùng ở API, công cụ và console Admin.
// App học sinh không được import (luật phụ thuộc 1, Kế hoạch v2 mục 2.3).
export { Correction, CorrectionStatus, Hint, PhraseGroup, PrivateAudio, Provisional, SourceRef } from '../common/private';
export { checkTask } from './check';
export type { CheckContext, CheckResult } from './check';
export { FORM_MODULES, formModule } from './forms';
export type { FormModule } from './formModule';
export type { Issue, IssueLevel } from './report';
export { TaskDoc } from './task';
export { toPublic } from './toPublic';
export * as Authoring from './authoring';
export type { Library, Partner, PreviewResponse, PreviewStep, TaskDetail, TaskRow } from './authoring';
export { FORM_EDITORS, newTask } from './editor';
export { COMMON_FIELDS } from './editor/fields';
export type { Field, FormEditor, ListField } from './editor/fields';
export { getPath, setPath } from './editor/path';
export { approveAll, correctionSlots, emptySlots, phraseTests, putCorrections } from './editor/authored';
export type { CorrectionSlot, PhraseTest } from './editor/authored';
export { coverageOf, hasData } from './editor/coverage';
export type { CoverageRow } from './editor/coverage';
