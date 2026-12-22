// Che tên học sinh trong bài làm trước khi gửi ra ngoài (Kế hoạch v2 12.3.3, mô hình đe dọa T8).
// Che: họ tên trong hồ sơ (từ hai chữ liền nhau trở lên, có dấu hay không dấu), tên gọi viết hoa, và phần sau
// "My name is…". Không che riêng chữ họ ("Nguyen" cũng nằm trong tên trường, và tên trường là tiêu chí của 60165).

export const NAME_MARK = '[name]';

const plain = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
const fold = (s: string) => plain(s).toLowerCase();

/** Tên gọi không dấu trùng một từ tiếng Anh: đứng riêng thì không đủ căn cứ để che. */
const ENGLISH = new Set(
  'an do hung long son my dung to me so men tin sang bang van ban can may la no he hang ham hat tan man then thin bay bat on'.split(' '),
);

interface Word {
  text: string;
  start: number;
  end: number;
}

function words(s: string): Word[] {
  return [...s.matchAll(/[\p{L}\p{M}]+/gu)].map((m) => ({ text: m[0], start: m.index, end: m.index + m[0].length }));
}

const INTRO = /\b(?:my\s+(?:full\s+|first\s+|last\s+)?name(?:['’]s|\s+is)|i\s+am\s+called|i['’]m\s+called|call\s+me)\s+/giu;
/** Chữ nối tiếp sau tên trong câu giới thiệu. */
const AFTER_NAME = new Set(['and', 'i', 'from', 'in', 'at', 'but', 'my', 'we', 'it', 'she', 'he', 'this', 'the', 'nice', 'or']);
const MAX_NAME_WORDS = 5;

/** Che phần sau "My name is…" tới dấu câu hoặc chữ nối; chữ đầu tiên luôn bị che. */
function maskIntro(s: string): string {
  let out = '';
  let at = 0;
  for (const m of s.matchAll(INTRO)) {
    const from = m.index + m[0].length;
    if (from < at) continue;
    let end = from;
    for (const [i, w] of words(s.slice(from)).slice(0, MAX_NAME_WORDS).entries()) {
      const gap = s.slice(end, from + w.start);
      if (i > 0 && (/[^\s'’-]/.test(gap) || AFTER_NAME.has(w.text.toLowerCase()))) break;
      if (i === 0 && gap !== '') break;
      end = from + w.end;
    }
    if (end === from) continue;
    out += s.slice(at, from) + NAME_MARK;
    at = end;
  }
  return out + s.slice(at);
}

const INTRODUCES = /(?:\bi\s+am|\bi['’]m|\bname\s+is|\bname['’]s|\bcalled|\bcall\s+me)\s+$/i;

function shouldMaskAlone(w: Word, given: string, before: string): boolean {
  if (fold(w.text) !== given) return false;
  // Có dấu tiếng Việt thì chắc chắn không phải từ tiếng Anh.
  if (plain(w.text) !== w.text) return true;
  const capital = /^\p{Lu}/u.test(w.text);
  // "I am an…" là mạo từ, "I am An" là tên.
  return ENGLISH.has(given) ? capital && INTRODUCES.test(before) : capital || INTRODUCES.test(before);
}

export function maskNames(text: string, fullName: string | null | undefined): string {
  const s = maskIntro(text.normalize('NFC'));
  const name = words(fullName?.normalize('NFC') ?? '').map((w) => fold(w.text));
  const given = name.at(-1);
  if (!given) return s;
  const ws = words(s);
  let out = '';
  let at = 0;
  for (let i = 0; i < ws.length; ) {
    let run = 0;
    for (let k = 0; k < name.length; k++) {
      let n = 0;
      while (k + n < name.length && i + n < ws.length && fold((ws[i + n] as Word).text) === name[k + n] && (n === 0 || /^\s+$/.test(s.slice((ws[i + n - 1] as Word).end, (ws[i + n] as Word).start)))) n++;
      run = Math.max(run, n);
    }
    const first = ws[i] as Word;
    if (run >= 2 || shouldMaskAlone(first, given, s.slice(0, first.start))) {
      const last = ws[i + Math.max(run, 1) - 1] as Word;
      out += s.slice(at, first.start) + NAME_MARK;
      at = last.end;
      i += Math.max(run, 1);
    } else i++;
  }
  return out + s.slice(at);
}
