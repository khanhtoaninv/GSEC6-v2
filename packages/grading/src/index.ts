// Hàm chấm thuần theo Task Form, chạy ở máy chủ (ADR 0002). App học sinh không được import.
export { GRADERS, graderFor } from './graders';
export type { BatchGrader, FinishCore, Grader, MoveOn, SaveGrader, ScaleGrader, SequenceGrader, UnitRecord, UnitVerdict } from './graders';
export { choicesOf, currentStep, finishChoose, firstTry, initChoose, lockedFor, repair } from './choose';
export type { ChooseBody, ChooseState } from './choose';
export { accepted, normalize } from './compare';
export { GradingError } from './errors';
export { isDone } from './ladder';
export type { StepTexts } from './ladder';
export { hintFor } from './hints';
export { same, tryLabel } from './labels';
export { finishNoKey, saveChoice } from './noKey';
export type { NoKeyBody } from './noKey';
export { countItems } from './form';
export { hasPhrase } from './phrases';
export type { Reading } from './scale';
