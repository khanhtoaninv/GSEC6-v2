// Gói module dạng bài cho App học sinh (và xem trước của Admin sau này). Không gọi mạng, không có đáp án.
export { TaskView } from './TaskView';
export { MODULES, isSupported, moduleFor } from './registry';
export type { TaskApi, TaskCtx, TaskProps, Work } from './types';
export { FinishCard, finishLine } from './common/FinishCard';
