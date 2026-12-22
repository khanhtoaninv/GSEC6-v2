import { describe, expect, it, vi } from 'vitest';
import { SentSchema, ServiceError, ServiceSources, TranscriptSchema, adapterFor, judgeSchema, maskNames, runService, simulated, suggestSchema, type JudgeRequest, type Reply } from './index';

const signal = new AbortController().signal;
const reply = (text: string): Reply<{ text: string }> => ({ value: { text }, model: 'm1', promptVersion: 'p1', costMicros: 7 });
const stt = { service: 'stt', schema: TranscriptSchema } as const;

describe('runService', () => {
  it('được thì trả giá trị và dòng nhật ký', async () => {
    let t = 100;
    const r = await runService({ ...stt, now: () => (t += 50) }, async () => reply('hello'));
    expect(r).toEqual({ ok: true, value: { text: 'hello' }, record: { service: 'stt', status: 'ok', latencyMs: 50, model: 'm1', promptVersion: 'p1', costMicros: 7 } });
  });
  it('mất kết nối thì thử lại đúng một lần', async () => {
    const once = vi.fn().mockRejectedValueOnce(new TypeError('fetch failed')).mockResolvedValueOnce(reply('ok'));
    expect(await runService(stt, once)).toMatchObject({ ok: true, value: { text: 'ok' } });
    const down = vi.fn().mockRejectedValue(new TypeError('fetch failed'));
    expect(await runService(stt, down)).toMatchObject({ ok: false, error: { kind: 'down' }, record: { status: 'down', model: null } });
    expect(down).toHaveBeenCalledTimes(2);
  });
  it('quá giờ thì hủy yêu cầu, báo timeout, không thử lại', async () => {
    const seen: AbortSignal[] = [];
    const slow = vi.fn((s: AbortSignal) => {
      seen.push(s);
      return new Promise<never>(() => undefined);
    });
    expect(await runService({ ...stt, timeoutMs: 10 }, slow)).toMatchObject({ ok: false, error: { kind: 'timeout' } });
    expect(slow).toHaveBeenCalledTimes(1);
    expect(seen[0]?.aborted).toBe(true);
  });
  it('sai lược đồ và AI từ chối là lỗi dịch vụ, không thử lại', async () => {
    expect(await runService(stt, async () => ({ ...reply('x'), value: { txt: 'x' } as never }))).toMatchObject({ ok: false, error: { kind: 'invalid' }, record: { costMicros: 7 } });
    const refused = vi.fn().mockRejectedValue(new ServiceError('refused', 'ai'));
    expect(await runService(stt, refused)).toMatchObject({ ok: false, record: { status: 'refused' } });
    expect(refused).toHaveBeenCalledTimes(1);
  });
});

const judge: JudgeRequest = {
  anonId: 'a',
  prompt: 'My school is ___.',
  answer: 'My school is big.',
  criteria: [
    { id: 'c1', text: 'Uses the frame', ruleMet: true },
    { id: 'c2', text: 'At school', ruleMet: false },
    { id: 'c3', text: 'Language', ruleMet: null },
  ],
  maxTips: 1,
};

describe('Giả lập', () => {
  it('AI chấm theo quy tắc của người soạn, không tự nghĩ lời khen hay góp ý', async () => {
    const r = await simulated.ai.judge(judge, signal);
    expect(r.value).toEqual({ praise: null, tips: [], criteria: [{ id: 'c1', met: true }, { id: 'c2', met: false }, { id: 'c3', met: true }] });
    expect(judgeSchema(judge).safeParse(r.value).success).toBe(true);
  });
  it('sinh đủ một lời sửa cho mỗi mục, dùng cụm từ đầu tiên của người soạn', async () => {
    const req = { items: [{ prompt: 'My school is in ___.', expect: [{ label: 'Place', phrases: ['is in'] }] }, { prompt: 'One activity', expect: [] }] };
    const { value } = await simulated.ai.suggest(req, signal);
    expect(suggestSchema(req).safeParse(value).success).toBe(true);
    expect(suggestSchema(req).safeParse(value.slice(1)).success).toBe(false);
    expect(value[0]?.en).toContain('is in');
    // Chữ mẫu phải bị chặn xuất bản tới khi người soạn viết lại (Q8 của GĐ4).
    expect(value.every((v) => v.en.includes('…') && v.vi.includes('…'))).toBe(true);
    expect(value[1]?.vi).toContain('One activity');
  });
  it('Zalo không gửi gì, trả mã giả lập theo mã tin', async () => {
    const r = await simulated.zalo.send({ trackingId: 't1', phone: '0900000000', params: { student: 'An', lesson: 'Lesson 1', progress: '6/6', highlight: '' } }, signal);
    expect(SentSchema.parse(r.value)).toEqual({ messageId: 'sim-t1' });
  });
  it('chuyển giọng nói thành chữ trả trống', async () => {
    expect((await simulated.stt.transcribe({ anonId: 'a', wav: new Uint8Array(), durationMs: 1000 }, signal)).value.text).toBe('');
  });
  it('điểm phát âm: của người soạn, đọc lại cộng 12, dừng ở 95, không bao giờ giảm', async () => {
    const at = async (score: number | undefined, retry: number) =>
      (await simulated.pronunciation.assess({ anonId: 'a', wav: new Uint8Array(), durationMs: 1000, reference: 'art', sim: { score, weak: ['art'] }, retry }, signal)).value.score;
    expect([await at(58, 0), await at(58, 1), await at(58, 9), await at(98, 0), await at(98, 2), await at(undefined, 0)]).toEqual([58, 70, 95, 98, 98, 80]);
  });
});

describe('nguồn dịch vụ', () => {
  it('mặc định Giả lập; tắt thì báo lỗi, không lặng lẽ thay bằng Giả lập; nguồn lạ bị từ chối', () => {
    const s = ServiceSources.parse({});
    expect(s).toEqual({ ai: 'simulated', stt: 'simulated', pronunciation: 'simulated', zalo: 'simulated' });
    expect(adapterFor('stt', s)).toBe(simulated.stt);
    expect(() => adapterFor('stt', { ...s, stt: 'off' })).toThrow(ServiceError);
    expect(ServiceSources.safeParse({ ai: 'azure' }).success).toBe(false);
    expect(ServiceSources.safeParse({ tts: 'simulated' }).success).toBe(false);
  });
});

describe('lược đồ kết quả giám khảo', () => {
  const ok = { praise: 'Good.', criteria: [{ id: 'c1', met: true }, { id: 'c2', met: true }, { id: 'c3', met: true }], tips: ['Add one more idea.'] };
  it.each([
    ['thiếu tiêu chí', { ...ok, criteria: ok.criteria.slice(1) }],
    ['tiêu chí lạ', { ...ok, criteria: [...ok.criteria.slice(1), { id: 'zz', met: true }] }],
    ['tiêu chí lặp', { ...ok, criteria: [...ok.criteria, { id: 'c1', met: false }] }],
    ['quá nhiều góp ý', { ...ok, tips: ['a', 'b'] }],
    ['góp ý quá dài', { ...ok, tips: ['x'.repeat(301)] }],
  ])('%s thì sai', (_, v) => {
    expect(judgeSchema(judge).safeParse(ok).success).toBe(true);
    expect(judgeSchema(judge).safeParse(v).success).toBe(false);
  });
});

describe('che tên', () => {
  it.each([
    ['họ tên đủ, có dấu và không dấu', 'I am Nguyễn Văn Bình. NGUYEN VAN BINH!', 'I am [name]. [name]!'],
    ['hai chữ liền nhau trong họ tên', 'Hi, Van Binh here.', 'Hi, [name] here.'],
    ['tên gọi viết hoa, tên gọi có dấu', 'My friends call Binh every day. bình too', 'My friends call [name] every day. [name] too'],
    ['câu giới thiệu với tên bất kỳ', "My name is Lan Anh and I study at Le Loi School.", 'My name is [name] and I study at Le Loi School.'],
    ['chữ thường do máy nghe', 'my name is tran thi mai i am in class 6a', 'my name is [name] i am in class 6a'],
    ["dạng rút gọn và dấu câu", "My name's Hoa. My full name is Hoa Le, from Hue.", "My name's [name]. My full name is [name], from Hue."],
    ['tên trường cùng họ vẫn giữ', 'I study at Nguyen Du Secondary School in Ha Noi.', 'I study at Nguyen Du Secondary School in Ha Noi.'],
    ['tên người khác trong bài không phải của học sinh', 'His name is Nam. He is in class 6A.', 'His name is Nam. He is in class 6A.'],
  ])('%s', (_, text, masked) => {
    expect(maskNames(text, 'Nguyễn Văn Bình')).toBe(masked);
  });
  it('tên gọi trùng từ tiếng Anh: không che nhầm mạo từ, vẫn che khi tự giới thiệu', () => {
    expect(maskNames('An art class starts. I am an excellent student.', 'Trần An')).toBe('An art class starts. I am an excellent student.');
    expect(maskNames("I'm An. Tran An is me. Ân", 'Trần An')).toBe("I'm [name]. [name] is me. [name]");
  });
  it('không có hồ sơ thì vẫn che câu giới thiệu; câu dở dang không hỏng', () => {
    expect(maskNames('My name is Nam.', null)).toBe('My name is [name].');
    expect(maskNames('My name is ', null)).toBe('My name is ');
    expect(maskNames('My name is ... ok', '')).toBe('My name is ... ok');
  });
});
