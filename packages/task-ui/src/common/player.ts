// Bộ phát của một bài: có tệp audio và App tải được thì phát tệp thật, không thì giả lập theo mốc các đoạn.
import { filePlayer, simulatedPlayer, type Player } from '@gsec/ui';
import { useSyncExternalStore } from 'react';
import type { TaskCtx } from '../types';

export type PlayerCtx = Pick<TaskCtx, 'clock' | 'audioRate' | 'loadAudio'>;

/** Bài không có đoạn nào thì không có gì để phát: null. */
export function playerOf(segments: readonly { end: number }[] | undefined, file: string | undefined, { clock, audioRate, loadAudio }: PlayerCtx): Player | null {
  if (!segments?.length) return null;
  const duration = Math.max(...segments.map((s) => s.end));
  return file && loadAudio ? filePlayer(() => loadAudio(file), duration, clock, audioRate) : simulatedPlayer(duration, clock, audioRate);
}

/** Đang phát giả lập không; đổi được giữa chừng khi tệp thật không tải được. */
export const useSimulated = (player: Player) => useSyncExternalStore(player.subscribe, () => player.simulated);
