// mount(task, ctx): hiện module của dạng bài. App chỉ gọi thành phần này, không biết chi tiết dạng.
import type { PublicTask } from '@gsec/content';
import { moduleFor } from './registry';
import type { TaskCtx } from './types';

export function TaskView({ task, ctx }: { task: PublicTask; ctx: TaskCtx }) {
  const Module = moduleFor(task.form);
  if (!Module) return null;
  return <Module task={task} ctx={ctx} />;
}
