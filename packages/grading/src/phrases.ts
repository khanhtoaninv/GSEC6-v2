// So cụm từ khóa (Kế hoạch v2 12.3.2 F7; Spec 13.1b "chip"): khớp NGUYÊN TỪ, mở dạng rút gọn (it's = it is), đọc số viết
// bằng chữ (six A = 6A), để câu đúng ý khác cách viết vẫn được nhận mà "art" không khớp trong "start".
import { normalize } from './compare';

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const NUMBER = new Map([...ONES.map((w, i) => [w, i] as const), ...TENS.map((w, i) => [w, (i + 2) * 10] as const)]);

/** Dạng rút gọn; `'s` chỉ mở sau đại từ và từ để hỏi, còn lại là sở hữu cách (friend's name). */
const SHORT: [RegExp, string][] = [
  [/\b(it|he|she|that|there|here|what|who|where|when|why|how)'s\b/g, '$1 is'],
  [/\bcan't\b/g, 'can not'],
  [/\bcannot\b/g, 'can not'],
  [/\bwon't\b/g, 'will not'],
  [/n't\b/g, ' not'],
  [/'m\b/g, ' am'],
  [/'re\b/g, ' are'],
  [/'ll\b/g, ' will'],
  [/'ve\b/g, ' have'],
  [/'d\b/g, ' would'],
];

/** Các từ của câu sau khi mở dạng rút gọn (dùng để đếm số từ). */
export function wordsOf(s: string): string[] {
  let t = normalize(s).replace(/[-\u2013\u2014/]/g, ' ');
  for (const [re, to] of SHORT) t = t.replace(re, to);
  return t.split(/\s+/).filter(Boolean);
}

/** Gộp số viết bằng chữ: twenty five → 25; seven hundred and twenty → 720; seven thirty giữ là 7 30 (giờ). */
function joinNumbers(words: string[]): string[] {
  const out: string[] = [];
  let i = 0;
  const under100 = (): number | null => {
    const n = NUMBER.get(words[i] ?? '');
    if (n === undefined) return null;
    i++;
    const unit = NUMBER.get(words[i] ?? '');
    if (n < 20 || unit === undefined || unit < 1 || unit > 9) return n;
    i++;
    return n + unit;
  };
  while (i < words.length) {
    let n = under100();
    if (n === null) {
      out.push(words[i++] as string);
      continue;
    }
    if (words[i] === 'hundred') {
      i++;
      const back = i;
      if (words[i] === 'and') i++;
      const rest = under100();
      if (rest === null) i = back;
      n = n * 100 + (rest ?? 0);
    }
    out.push(String(n));
  }
  return out;
}

function tokens(s: string): string[] {
  return joinNumbers(wordsOf(s))
    .join(' ')
    .replace(/'s\b/g, " 's")
    .replace(/(\d)(?=[a-z])/g, '$1 ')
    .replaceAll(':', ' ')
    .split(/\s+/)
    .filter(Boolean);
}

/** Câu có chứa cụm này không, so từng từ liền nhau. */
export function hasPhrase(answer: string, phrase: string): boolean {
  const p = tokens(phrase);
  return p.length > 0 && ` ${tokens(answer).join(' ')} `.includes(` ${p.join(' ')} `);
}

/** Nhóm cụm từ: có ít nhất một cụm. */
export const hasAny = (answer: string, group: readonly string[]) => group.some((p) => hasPhrase(answer, p));
