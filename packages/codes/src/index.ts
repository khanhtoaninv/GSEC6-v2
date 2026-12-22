// Phân tích và ghép mã bài, mã báo cáo, mã lớp.
export {
  LIMITS,
  formatCode,
  isValidAddress,
  lessonReportCode,
  parseCode,
  parseTaskCode,
  unitReportCode,
} from './code';
export type { CodeError, ParseResult, ParsedCode, TaskAddress } from './code';
export { CLASS_CODE, newClassCode, parseClassCode } from './classCode';
export { isShortCode, resolveShortCode } from './shortCode';
export type { ShortCodeResult } from './shortCode';
