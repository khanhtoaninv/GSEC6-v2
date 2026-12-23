// @vitest-environment happy-dom
// Module dựng lại từ bài làm dở (Spec 4.5): phần đã nộp hiện lại, màn đang làm đúng chỗ, gửi tiếp đúng câu.
import { defaultText, formDef, formTextKeys, type PublicTask, type Resume, type UnitResponse } from '@gsec/content';
import { simulatedRecorder } from '@gsec/ui';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TaskView } from './TaskView';
import type { TaskApi } from './types';

afterEach(cleanup);

const base = { title: 'x', intro: { heading: 'Task', body: 'Do it.' }, introVi: '' };
function setup(task: PublicTask, resume: Resume, api: Partial<TaskApi> = {}) {
  const texts = Object.fromEntries(formTextKeys(formDef(task.form).textGroups).map((k) => [k, defaultText(k) ?? '']));
  const calls = { first: vi.fn(), repair: vi.fn(), save: vi.fn(), transcribe: vi.fn(), read: vi.fn(), keep: vi.fn(), unit: vi.fn(), ...api } as TaskApi;
  render(<TaskView task={task} ctx={{ texts, params: { stepMs: 0, nudgeMs: 2600, modes: ['speak', 'type'], defaultMode: 'type' }, api: calls, recorder: simulatedRecorder(), resume, onDone: vi.fn(), onReset: vi.fn() }} />);
  return calls;
}
const step = { item: 1, n: 2, tryNo: 3, hint: 'Look again.', vi: null };
const next: UnitResponse = { ok: true, item: 1, label: 'third', step: null, finish: null };

describe('làm tiếp bài dở', () => {
  it('viết câu: ô 1 đã xong xem lại được, câu 2 ở bước sửa, gửi đúng câu 2', async () => {
    const task = { ...base, code: '60133', form: 'short.sentence', body: { unit: 'Sentence', items: [{}, {}, {}] } } as PublicTask;
    const unit = vi.fn().mockResolvedValue(next);
    setup(task, { flow: 'sequence', done: [{ answer: 'I go.', label: 'first' }], step, last: { answer: 'We plays' } }, { unit });
    expect(screen.getByText('Sentence 2')).toBeTruthy();
    expect(screen.getByText('Look again.')).toBeTruthy();
    fireEvent.change(screen.getByRole('textbox', { name: /^Sentence/ }), { target: { value: 'We play.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await waitFor(() => expect(unit).toHaveBeenCalledWith(1, 'We play.', 'type'));
    await screen.findByText('3/3');
  });

  it('Hỏi–đáp: lời đã nói hiện lại, You said là câu chưa đạt gần nhất', () => {
    const task = { ...base, code: '60145', form: 'open.dialog', body: { how: 'Answer.', questions: [{ q: 'Q1?', field: 'Name' }, { q: 'Q2?', field: 'Time' }] } } as unknown as PublicTask;
    setup(task, { flow: 'sequence', done: [{ answer: '', label: 'practise', example: 'By bus.' }], step, last: { answer: 'I am not sure' } });
    expect(screen.getByText('By bus.')).toBeTruthy();
    expect(screen.getByText(/I am not sure/)).toBeTruthy();
  });

  it('bài nghe đã nộp lượt đầu: không bắt nghe lại, vào thẳng bước sửa', () => {
    const task = { ...base, code: '60123', form: 'choose.matrix', body: { labels: ['a', 'b'], display: 'box', items: [{}, {}], audio: { segments: [{ label: '1', start: 0, end: 2 }] } } } as unknown as PublicTask;
    setup(task, { flow: 'batch', results: [{ n: 1, answer: 'a', ok: false }, { n: 2, answer: 'a', ok: false }], fixed: ['b', null], last: 'a', step: { ...step, order: 2, count: 2, locked: ['a'] } });
    expect(screen.getByTestId('try-again-card')).toBeTruthy();
    expect(screen.queryByTestId('work-card')).toBeNull();
  });

  it('biểu mẫu: dòng đang sửa có sẵn chữ mới nhất', () => {
    const task = { ...base, code: '60154', form: 'open.form', body: { cardTitle: 'Card', help: 'Fill in.', fields: [{ label: 'School', kind: 'text' }, { label: 'Clubs', kind: 'text' }] } } as unknown as PublicTask;
    setup(task, { flow: 'batch', results: [{ n: 1, answer: 'A', ok: true }, { n: 2, answer: 'chess', ok: false }], fixed: [null, null], last: 'chess, football', step: { ...step, order: 1, count: 1, locked: [], canRetry: true } });
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'Clubs' }).value).toBe('chess, football');
  });
});
