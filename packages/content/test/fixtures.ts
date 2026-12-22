/**
 * Một Task đầy đủ, hợp lệ, xuất bản được cho mỗi Task Form (dùng trong test).
 * Mọi giá trị nằm ở trường RIÊNG đều chứa chữ "SECRET" để test chứng minh bản công khai không lộ.
 */
import type { FormId } from '../src/public/formDef';

const H = ['SECRET hint 1', 'SECRET hint 2', 'SECRET gợi ý 3'];
const C = { en: 'SECRET fix', vi: 'SECRET sửa', status: 'approved' };

function base(code: string, form: FormId) {
  return {
    code,
    title: `Title ${code}`,
    form,
    intro: { heading: 'Heading', body: 'Do it in your <b>book</b>.' },
    introVi: 'Làm trong sách.',
    tag: 'SECRET tag',
    sourceRef: { page: 12, task: '2', itemCount: 3 },
    provisional: { flag: false, notes: ['SECRET note'] },
  };
}

export const FIXTURES: Record<FormId, Record<string, unknown>> = {
  'choose.matrix': {
    ...base('60113', 'choose.matrix'),
    body: {
      labels: ['T', 'F'],
      items: [
        { key: 'T', h: H },
        { key: 'F', h: H },
      ],
      fullLines: ['SECRET line 1', 'SECRET line 2'],
      audio: { segments: [{ label: '1', start: 0, end: 3, script: 'SECRET script line.' }] },
      sim: { answers: ['SECRET'] },
    },
  },
  'choose.bank': {
    ...base('60121', 'choose.bank'),
    body: {
      bank: ['art', 'music', 'maths'],
      reuse: 1,
      items: [{ key: 'art' }, { key: 'music' }],
      h: H,
      fullLines: ['SECRET a', 'SECRET b'],
    },
  },
  'choose.noKey': {
    ...base('60186', 'choose.noKey'),
    body: { options: ['Help a new friend', 'Join a club'], allowOther: true },
  },
  'order.label': {
    ...base('60164', 'order.label'),
    body: {
      groups: [
        {
          labels: ['1', '2', '3'],
          fixedFirst: true,
          key: ['3', '1', '2'],
          sentences: { '1': 'SECRET s1', '2': 'SECRET s2', '3': 'SECRET s3' },
          h: H,
        },
      ],
    },
  },
  'order.pieces': {
    ...base('60163', 'order.pieces'),
    body: {
      unit: 'Sentence',
      items: [{ key: 'SECRET I go to school.', pieces: ['SECRET I', 'SECRET go'], why: 'SECRET', h: H }],
    },
  },
  'short.blanks': {
    ...base('60131', 'short.blanks'),
    body: {
      items: [{ blanks: 2, accept: [['SECRET do'], ['SECRET study']] }],
      h: H,
      fullLines: ['SECRET full'],
    },
  },
  'short.sentence': {
    ...base('60174', 'short.sentence'),
    body: { unit: 'Sentence', modes: ['type'], items: [{ accept: ['SECRET answer.'], h: H }] },
  },
  repeat: {
    ...base('60125', 'repeat'),
    body: {
      unitName: 'Sentence',
      focusLabel: '/ɑː/ and /ʌ/',
      units: [{ text: 'SECRET Read this.', focus: ['SECRET'], vi: 'SECRET', sim: { score: 80 } }],
      sounds: { 'SECRET /ɑː/': ['SECRET art'] },
      tips: { 'SECRET art': 'SECRET tip' },
      audio: { segments: [{ label: '1', start: 0, end: 2 }] },
    },
  },
  'open.write': {
    ...base('60115', 'open.write'),
    link: { saveFor: '60116' },
    body: {
      frames: [{ stem: 'My school is', rules: [{ label: 'SECRET', phrases: ['SECRET big'] }], correction: C }],
    },
  },
  'open.talk': {
    ...base('60116', 'open.talk'),
    link: { from: '60115' },
    body: {
      time: '30–45 seconds',
      prompt: 'Tell me about your school.',
      followUp: 'What do you like most?',
      sourceStyle: 'list',
      demoNotes: ['My school is big.'],
      rubric: [{ criterion: 'SECRET main ideas' }],
      aiInstructions: 'SECRET',
    },
  },
  'open.form': {
    ...base('60154', 'open.form'),
    link: { saveFor: '60155' },
    body: {
      cardTitle: 'My school card',
      help: 'Write one line each.',
      checkNote: 'SECRET',
      fields: [
        { label: 'School', kind: 'choice', choices: ['A', 'B'], role: 'school' },
        { label: 'Fact', kind: 'text', role: 'fact', correction: C },
      ],
      schools: [{ name: 'A', facts: [['SECRET fact']], activities: [['SECRET act']] }],
    },
  },
  'open.para': {
    ...base('60165', 'open.para'),
    link: { saveFor: '60166' },
    body: {
      cardTitle: 'My paragraph',
      help: 'Write 40–50 words.',
      words: { min: 40, max: 50 },
      criteria: [{ short: 'Name', label: 'Your name', keywords: [['SECRET name']], example: 'SECRET', correction: C }],
    },
  },
  'open.dialog': {
    ...base('60145', 'open.dialog'),
    body: {
      how: 'Answer with the card.',
      questions: [{ q: 'What is his name?', field: 'Name', keywords: ['SECRET Nam'], model: 'SECRET His name is Nam.', h: H }],
    },
  },
  'open.ask': {
    ...base('60146', 'open.ask'),
    body: {
      fields: [
        {
          field: 'Name',
          questionKeywords: ['SECRET name'],
          model: 'SECRET What is your name?',
          answer: 'SECRET My name is Mai.',
          h: H,
        },
      ],
    },
  },
};

/** Tên trường chỉ được có ở phần riêng. Bản công khai có trường này là lộ. */
export const PRIVATE_FIELD_NAMES = [
  'key',
  'accept',
  'fullLines',
  'sim',
  'h',
  'correction',
  'model',
  'answer',
  'keywords',
  'questionKeywords',
  'rules',
  'why',
  'pieces',
  'sentences',
  'rubric',
  'aiInstructions',
  'schools',
  'role',
  'checkNote',
  'text',
  'focus',
  'vi',
  'sounds',
  'tips',
  'example',
  'message',
  'script',
  'tag',
  'provisional',
  'sourceRef',
  'overrides',
];

export function clone<T>(v: T): T {
  return structuredClone(v);
}
