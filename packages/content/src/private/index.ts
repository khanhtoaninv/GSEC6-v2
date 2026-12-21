// Phần RIÊNG của @gsec/content (có đáp án): chỉ dùng ở API, công cụ và console Admin.
// App học sinh không được import (luật phụ thuộc 1, Kế hoạch v2 mục 2.3).
export { Correction, Hint, PhraseGroup, Provisional, SourceRef } from '../common/private';
export { checkTask } from './check';
export type { CheckContext, CheckResult } from './check';
export { FORM_MODULES, formModule } from './forms';
export type { FormModule } from './formModule';
export type { Issue, IssueLevel } from './report';
export { TaskDoc } from './task';
export { toPublic } from './toPublic';
