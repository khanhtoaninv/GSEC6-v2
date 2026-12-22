// Phần CÔNG KHAI của @gsec/content: dùng được ở App học sinh. Không chứa đáp án.
export { PLACEHOLDER, InputMode, Audio } from '../common/public';
export { FORM_IDS, FormId, paramFields, paramsSchemaOf } from './formDef';
export type { BaseType, Flow, FormDef, Grading, ParamName, Params } from './formDef';
export { FORM_DEFS, PUBLIC_FORMS, formDef } from './forms';
export { PublicTask } from './task';
export {
  CHAT_TEXTS,
  FORM_TEXTS,
  TEXT_GROUPS,
  defaultText,
  fillText,
  formTextKeys,
  textProblems,
  validateText,
  varsOf,
} from './texts/catalog';
export type { ChatTextKey, FormTextKey, TextGroup, TextProblem } from './texts/catalog';
export { resolveChatTexts, resolveFormTexts, resolveParams } from './texts/resolve';
export type { Layer } from './texts/resolve';
export * as AttemptApi from './api/attempt';
export type { Answer, Finish, FirstResponse, ItemResult, KeepResponse, ReadResponse, RepairResponse, RepairStep, Resume, TranscribeResponse, TryLabel, UnitResponse, UnitStep } from './api/attempt';
export { placesOf } from './places';
export type { Place } from './places';
export * as ClassApi from './api/classes';
export type { AttemptWork, ClassCard, ClassDetail, ClassMistakes, ClassPreview, ClassProgress, ClassSummary, MyClasses, ProgressCell, ResultSummary, StudentWork } from './api/classes';
export * as ReportApi from './api/reports';
export type { Report } from './api/reports';
export * as ProblemApi from './api/problems';
export { SKILLS, SKILL_NAMES } from './skills';
export * as SessionApi from './api/session';
export type { CurrentAttempt, Me, OpenTask, ReadyTask, Source, TaskList } from './api/session';
