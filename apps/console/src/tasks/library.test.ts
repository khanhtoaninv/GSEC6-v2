// @vitest-environment happy-dom
// Hàm nhỏ của Kho Task và trình soạn: nhãn, bài trước và sau, nhảy tới ô có lỗi, dòng trạng thái, làm nhiều bài.
import type { TaskRow } from '@gsec/content/private';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../app/apiClient';
import { runEach } from './BulkBar';
import { nearestPath, partOf } from './editor/parts';
import { stateText } from './editor/TaskEditor';
import { neighbours, readFilter, taskTags, writeFilter } from './library';

const row = (over: Partial<TaskRow>): TaskRow => ({ id: 't1', code: '60113', title: 'School things', formId: 'choose.matrix', status: 'published', archived: false, optional: false, version: 1, draft: false, provisional: false, needsReview: false, issues: [], ...over });

describe('Kho Task: hàm nhỏ', () => {
  it('nhãn chỉ nêu trạng thái khác bình thường', () => {
    const tags = (over: Partial<TaskRow>) => taskTags(row(over)).map((t) => t.text);
    expect(tags({})).toEqual([]);
    expect(tags({ status: 'draft', draft: true })).toEqual(['Nháp']);
    expect(tags({ draft: true, needsReview: true, provisional: true })).toEqual(['Có bản nháp', 'Cần rà lại', 'giả định']);
    expect(tags({ archived: true, status: 'draft' })).toEqual(['Đang ẩn']);
  });
  it('bài trước, bài sau theo danh sách đang lọc; bài không còn khớp thì theo Task ID', () => {
    const [a, b, c] = [row({ id: 'a', code: '60111' }), row({ id: 'b', code: '60112' }), row({ id: 'c', code: '60113' })];
    const ids = (x: ReturnType<typeof neighbours>) => [x.before?.id, x.after?.id];
    expect(ids(neighbours([c, b, a], b))).toEqual(['c', 'a']);
    expect(ids(neighbours([c, a], b))).toEqual(['a', 'c']);
    expect(ids(neighbours([a], undefined))).toEqual([undefined, undefined]);
  });
  it('tới ô có lỗi: đúng ô, rồi ô chứa nó, rồi ô nằm trong nó; phần của từng ô', () => {
    const paths = ['title', 'body.items', 'body.items.1', 'link.saveFor'];
    expect(nearestPath(paths, 'title')).toBe('title');
    expect(nearestPath(paths, 'body.items.1.key')).toBe('body.items.1');
    expect(nearestPath(paths, 'body.items.10.key')).toBe('body.items');
    expect(nearestPath(paths, 'link')).toBe('link.saveFor');
    expect(nearestPath(paths, 'provisional.flag')).toBeNull();
    expect(['title', 'body.items.0', 'body.audio.segments.0', 'body.frames.0.correction', 'overrides.texts', 'code'].map(partOf)).toEqual(['common', 'body', 'audio', 'fixes', 'own', 'manage']);
  });
  it('dòng trạng thái của trình soạn', () => {
    const at = { archived: false, status: 'published' as const, version: 2, liveVersion: 1, draft: true };
    expect(stateText(at, false, 0)).toBe('Học sinh đang làm v1 · bản nháp v2 chưa xuất bản');
    expect(stateText({ ...at, draft: false, version: 1 }, false, 0)).toBe('Học sinh đang làm v1 · chưa có thay đổi');
    expect(stateText({ ...at, status: 'draft' }, true, 2)).toBe('Nháp v2, học sinh chưa mở được · có thay đổi chưa lưu · còn 2 việc cần sửa');
  });
  it('bộ lọc ghi vào địa chỉ rồi đọc lại như cũ', () => {
    const f = { grade: '6', unit: '1', text: 'sch', archived: true, todo: false };
    expect(readFilter(writeFilter(f))).toEqual(f);
  });
  it('làm nhiều bài: một bài lỗi không chặn bài sau', async () => {
    const work = vi.fn().mockRejectedValueOnce(new ApiError(0, 'offline')).mockResolvedValue(undefined);
    const step = vi.fn();
    expect(await runEach([row({ code: '60111' }), row({ code: '60112' })], work, step)).toEqual([{ code: '60111', why: 'Chưa kết nối được máy chủ.' }]);
    expect(step.mock.calls).toEqual([[1], [2]]);
  });
});
