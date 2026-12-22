// Hàm chấm thuần theo Task Form, chạy ở máy chủ (ADR 0002). App học sinh không được import.
export {
  GradingError,
  choicesOf,
  currentStep,
  finishChoose,
  firstTry,
  initChoose,
  isDone,
  lockedFor,
  repair,
} from './choose';
export type { ChooseBody, ChooseState, StepTexts } from './choose';
export { hintFor } from './hints';
export { same, tryLabel } from './labels';
export { finishNoKey, saveChoice } from './noKey';
export type { NoKeyBody } from './noKey';
