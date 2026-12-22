// Audio bài nghe (T7, F5 của GĐ4): kiểm loại và cỡ tệp, học sinh chỉ nghe được bản đã xuất bản, tệp dùng chung giữa phiên bản.
import { setPath, type Library, type TaskDetail, type TaskDoc } from '@gsec/content/private';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { audioKind } from '../src/security/audioFile';
import { createHarness, type Harness } from './helpers/api';
import { wavOf } from './helpers/wav';

let h: Harness;
let admin = '';
let student = '';
let id = '';

const bytes = (...head: number[]) => {
  const b = new Uint8Array(400);
  b.set(head);
  return b;
};
const ascii = (s: string) => [...s].map((c) => c.charCodeAt(0));
const MP3 = bytes(...ascii('ID3'));

beforeAll(async () => {
  h = await createHarness();
  await h.user('admin', 'quantri', 'quan-tri-vien-2026');
  await h.user('student', 'anh', 'hocsinh-an-1');
  admin = (await h.login('quantri', 'quan-tri-vien-2026')).cookie;
  student = (await h.login('anh', 'hocsinh-an-1')).cookie;
  const lib = (await h.call('GET', '/api/admin/tasks', { cookie: admin })).json as unknown as Library;
  id = lib.tasks.find((t) => t.code === '60111')?.id as string;
});
afterAll(async () => h.dispose());

const upload = (raw: Uint8Array, cookie = admin, task = id) => h.call('POST', `/api/admin/tasks/${task}/audio`, { cookie, raw });
const detail = async () => (await h.call('GET', `/api/admin/tasks/${id}`, { cookie: admin })).json as unknown as TaskDetail;
const save = async (change: (d: TaskDoc) => TaskDoc) => {
  const d = await detail();
  const r = await h.call('POST', `/api/admin/tasks/${id}/draft`, { cookie: admin, body: { base: d.updatedAt, doc: change(d.doc) } });
  expect(r.status, r.text).toBe(200);
};
const publish = async () => expect((await h.call('POST', `/api/admin/tasks/${id}/publish`, { cookie: admin })).status).toBe(200);
const listen = (file: string, cookie = student) => h.call('GET', `/api/audio/${file}`, { cookie });
const stored = () => [...h.files.keys()].filter((k) => k.startsWith('audio/')).sort();

describe('loại tệp', () => {
  it('nhận theo byte đầu tệp', () => {
    expect(audioKind(MP3)).toBe('mp3');
    expect(audioKind(bytes(0xff, 0xfb))).toBe('mp3');
    expect(audioKind(bytes(0, 0, 0, 24, ...ascii('ftypM4A ')))).toBe('m4a');
    expect(audioKind(wavOf(500))).toBe('wav');
    for (const bad of [bytes(...ascii('<html>')), bytes(...ascii('OggS')), bytes(0xff, 0xd8), bytes(0, 0, 0, 24, ...ascii('ftypheic')), new Uint8Array(3)]) expect(audioKind(bad)).toBeNull();
  });

  it('tệp sai loại, quá cỡ 400; bài lạ 404; học sinh 403; không ghi gì lên R2', async () => {
    expect((await upload(bytes(...ascii('<script>')))).status).toBe(400);
    const big = new Uint8Array(10 * 1024 * 1024 + 1);
    big.set(ascii('ID3'));
    expect((await upload(big)).status).toBe(400);
    expect((await upload(MP3, admin, 'khong-co')).status).toBe(404);
    expect((await upload(MP3, student)).status).toBe(403);
    expect(stored()).toEqual([]);
  });
});

describe('tệp theo phiên bản', () => {
  let file = '';

  it('tải lên tạo bản nháp; học sinh nghe được sau khi lưu và xuất bản', async () => {
    const r = await upload(MP3);
    expect(r.status).toBe(201);
    file = r.json.file as string;
    expect(await detail()).toMatchObject({ draft: true, liveVersion: 1 });
    expect((await listen(file)).status).toBe(404);
    expect((await listen(file, admin)).status).toBe(200);
    await save((d) => setPath(d, 'body.audio.file', file));
    expect((await listen(file)).status).toBe(404);
    await publish();
    const heard = await listen(file);
    expect(heard.status).toBe(200);
    expect(heard.headers.get('Content-Type')).toBe('audio/mpeg');
    expect(heard.headers.get('Cache-Control')).toContain('immutable');
    expect((await h.call('GET', '/api/tasks/60111', { cookie: student })).json.task.body.audio.file).toBe(file);
  });

  it('bản mới dùng lại tệp cũ; bỏ tệp ở bản nháp thì tệp của bản đang chạy vẫn còn', async () => {
    await save((d) => ({ ...d, title: 'Bản 3' }) as TaskDoc);
    await publish();
    expect(stored()).toEqual([`audio/${file}`]);
    await save((d) => setPath(d, 'body.audio.file', undefined));
    expect(stored()).toEqual([`audio/${file}`]);
    expect((await listen(file)).status).toBe(200);
  });

  it('tệp tải lên rồi không dùng thì bị dọn ở lần lưu sau; xóa hẳn bài thì xóa tệp', async () => {
    const extra = (await upload(MP3)).json.file as string;
    expect(stored()).toHaveLength(2);
    await save((d) => ({ ...d, title: 'Bản 4' }) as TaskDoc);
    expect(stored()).not.toContain(`audio/${extra}`);
    expect((await h.call('DELETE', `/api/admin/tasks/${id}`, { cookie: admin })).status).toBe(200);
    expect(stored()).toEqual([]);
    expect((await listen(file)).status).toBe(404);
  });

  it('không mở được tệp khác trên R2 qua đường dẫn này', async () => {
    h.files.set('rec/a/0.wav', wavOf(500));
    for (const f of ['..%2Frec%2Fa%2F0.wav', 'rec%2Fa%2F0.wav', `${crypto.randomUUID()}.mp3`]) expect((await listen(f, admin)).status).toBe(404);
  });
});
