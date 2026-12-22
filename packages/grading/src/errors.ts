/** Câu trả lời sai thể thức hoặc sai thứ tự (API trả 400), khác với câu trả lời chưa đúng. */
export class GradingError extends Error {
  override name = 'GradingError';
}
