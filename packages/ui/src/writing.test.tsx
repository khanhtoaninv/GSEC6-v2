// @vitest-environment happy-dom
// Thành phần của bài Nói và Mở (Kế hoạch v2 12.3 bước 3.6): ô nhiều dòng, mic nhỏ, dải tiêu chí, card nguồn, giọng đọc.
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CriteriaStrip, DialogPair, MicButton, ReplayButton, Score, SourceCard, TextArea, countWords } from './index';
import { browserVoice, pickVoice } from './voice';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
const button = (name: string) => screen.getByRole<HTMLButtonElement>('button', { name });

describe('thành phần bài mở', () => {
  it('ô nhiều dòng: đếm từ, tắt trợ giúp của bàn phím', () => {
    const onChange = vi.fn();
    render(<TextArea label="Your paragraph" value="I  like\nit" onChange={onChange} count="3 words" />);
    const box = screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Your paragraph' });
    fireEvent.change(box, { target: { value: 'x' } });
    expect(onChange).toHaveBeenCalledWith('x');
    expect(box.getAttribute('autocorrect')).toBe('off');
    expect(screen.getByText('3 words')).toBeTruthy();
    expect([countWords(' I  like\nit '), countWords(' ')]).toEqual([3, 0]);
  });
  it('mic nhỏ và nút nghe lại nhỏ ở bậc 32px', () => {
    vi.stubGlobal('Audio', class { pause() {} });
    const onClick = vi.fn();
    render(
      <>
        <MicButton recording={false} label="Record line 1" onClick={onClick} />
        <MicButton recording label="Stop line 2" onClick={onClick} />
        <ReplayButton tier="secondary" wav={new Blob([])} labels={{ play: 'Replay', stop: 'Stop' }} />
      </>,
    );
    fireEvent.click(button('Record line 1'));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(button('Stop line 2').getAttribute('aria-pressed')).toBe('true');
    for (const n of ['Record line 1', 'Replay']) expect(button(n).className).toContain('g-btn--phone-secondary');
  });
  it('dải tiêu chí: có, thiếu, chưa chấm; trạng thái có chữ cho trình đọc màn hình', () => {
    render(<CriteriaStrip items={[{ text: 'Place', met: true }, { text: 'Activity', met: false }, { text: 'I like', met: null }]} labels={{ met: 'done', missing: 'missing' }} />);
    expect(screen.getAllByRole('listitem').map((x) => [x.className, x.textContent])).toEqual([
      ['g-cell g-cell--ok', 'Placedone'],
      ['g-cell g-cell--fixed', '•Activitymissing'],
      ['g-cell', 'I like'],
    ]);
  });
  it.each([
    ['list', 'OL', 'My school is big.I have a pen.'],
    ['paragraph', 'P', 'My school is big. I have a pen.'],
    ['cards', 'DL', 'PlaceMy school is big.I have a pen.'],
  ] as const)('card nguồn kiểu %s, thu gọn được', (look, tag, text) => {
    render(<SourceCard title="Your sentences" tag="Demo notes" note="Use these ideas." look={look} lines={[{ label: 'Place', text: 'My school is big.' }, { text: 'I have a pen.' }]} labels={{ show: 'Show', hide: 'Hide' }} />);
    const el = document.querySelector('.g-source');
    expect([el?.tagName, el?.textContent]).toEqual([tag, text]);
    fireEvent.click(button('Hide'));
    expect(document.querySelector('.g-source')).toBeNull();
    expect(button('Show').getAttribute('aria-expanded')).toBe('false');
  });
  it('điểm trần và cặp hội thoại', () => {
    render(
      <>
        <Score value={84} ok label="Score 84/100" />
        <DialogPair coach={{ label: 'Coach', text: 'Q' }} you={{ label: 'You', text: 'A' }} />
      </>,
    );
    expect(screen.getByRole('img', { name: 'Score 84/100' }).className).toContain('--ok');
    expect([...document.querySelectorAll('.g-side')].map((x) => x.textContent)).toEqual(['CoachQ', 'YouA']);
  });
});

describe('giọng đọc của máy', () => {
  const v = (lang: string, localService = true) => ({ lang, localService }) as SpeechSynthesisVoice;
  it('chỉ chọn giọng tiếng Anh chạy trên máy, ưu tiên Anh-Anh; không dùng giọng gửi chữ lên mạng', () => {
    expect(pickVoice([v('vi-VN'), v('en-US'), v('en_GB')])?.lang).toBe('en_GB');
    expect(pickVoice([v('en-GB', false), v('en-US')])?.lang).toBe('en-US');
    expect(pickVoice([v('en-GB', false), v('vi-VN')])).toBeNull();
  });
  it('đọc, dừng, đọc câu khác: mỗi lời đọc báo hết đúng một lần; không có giọng thì báo hết ngay', () => {
    const spoken: { text: string; onend?: () => void; rate?: number }[] = [];
    vi.stubGlobal('SpeechSynthesisUtterance', class { constructor(readonly text: string) {} });
    let voices: SpeechSynthesisVoice[] = [];
    const listeners = new Set<() => void>();
    const synth = {
      getVoices: () => voices,
      speak: (u: { text: string }) => spoken.push(u),
      cancel: vi.fn(),
      addEventListener: (_: string, f: () => void) => listeners.add(f),
      removeEventListener: (_: string, f: () => void) => listeners.delete(f),
    } as unknown as SpeechSynthesis;
    const voice = browserVoice(synth);
    const none = vi.fn();
    expect(voice.ready()).toBe(false);
    voice.speak('x', none);
    expect(none).toHaveBeenCalledTimes(1);
    voices = [v('en-GB')];
    expect(voice.ready()).toBe(true);
    const off = voice.subscribe(() => undefined);
    expect(listeners.size).toBe(1);
    off();
    expect(listeners.size).toBe(0);
    const [a, b] = [vi.fn(), vi.fn()];
    voice.speak('one', a);
    voice.speak('two', b);
    expect(a).toHaveBeenCalledTimes(1);
    spoken[0]?.onend?.();
    expect(b).not.toHaveBeenCalled();
    spoken[1]?.onend?.();
    voice.stop();
    expect([a.mock.calls.length, b.mock.calls.length]).toEqual([1, 1]);
    const silent = browserVoice(undefined);
    expect(silent.ready()).toBe(false);
    silent.subscribe(() => undefined)();
    silent.stop();
  });
});
