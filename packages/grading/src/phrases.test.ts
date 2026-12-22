// So cụm từ khóa (Kế hoạch v2 12.3.2 F7).
import { describe, expect, it } from 'vitest';
import { hasAny, hasPhrase, wordsOf } from './phrases';

describe('so cụm từ khóa', () => {
  it.each([
    ["It's in Da Nang.", 'it is in', true],
    ['It is in Da Nang.', "it's in", true],
    ['He\u2019s in class six A.', '6a', true],
    ['He is in class 6A', 'six a', true],
    ['The lesson will start.', 'art', false],
    ['I like art!', 'art', true],
    ["What's your friend's name?", 'name', true],
    ["My friend's here", 'friend is', false],
    ["Nam's my friend", 'nam', true],
    ['There are twenty-five classes', '25 classes', true],
    ['It has seven hundred and twenty students.', '720 students', true],
    ['three hundred', '300', true],
    ['one hundred and more', '100 and more', true],
    ['School starts at seven thirty', '7:30', true],
    ['School starts at 7.30', '7:30', true],
    ['until 4 p.m.', '4 p.m.', true],
    ['until four o\u2019clock', "4 o'clock", true],
    ["Students can't swim", 'can not', true],
    ["They don't walk, they'll cycle", 'do not walk', true],
    ['after-school club', 'after school', true],
    ['class 16 a', '6a', false],
    ['anything', '...', false],
  ])('"%s" có "%s": %s', (answer, phrase, want) => expect(hasPhrase(answer, phrase)).toBe(want));

  it('nhóm: một cụm là đủ', () => {
    expect(hasAny('I love it', ['i like', 'i love'])).toBe(true);
    expect(hasAny('I hate it', ['i like', 'i love'])).toBe(false);
  });
  it('đếm từ sau khi mở dạng rút gọn; số và sở hữu cách vẫn là một từ', () => {
    expect(wordsOf("What's her name?")).toHaveLength(4);
    expect(wordsOf("He's in class 6A.")).toHaveLength(5);
    expect(wordsOf('  ')).toHaveLength(0);
  });
});
