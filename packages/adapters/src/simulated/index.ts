// Bản Giả lập của các dịch vụ (Spec 11.1: nguồn mặc định): kết quả cố định theo nội dung để test và duyệt tay được.
import type { Adapters, AiJudge, ParentMessenger, PronunciationAssessor, Reply, SpeechToText } from '../types';

const reply = <T>(value: T): Reply<T> => ({ value, model: 'simulated', promptVersion: 'sim-1', costMicros: 0 });

/** Chấm bằng quy tắc từ khóa của người soạn; tiêu chí không có quy tắc thì coi là đạt. */
export const simulatedAi: AiJudge = {
  judge: async (req) => {
    const criteria = req.criteria.map((c) => ({ id: c.id, met: c.ruleMet ?? true }));
    // Không tự nghĩ góp ý: App dùng lời sửa của người soạn khi `tips` trống.
    return reply({ praise: null, criteria, tips: [] });
  },
  /** Chữ mẫu từ điều kiện của người soạn, luôn có dấu "…" nên không xuất bản được tới khi người soạn viết lại (Q8 của GĐ4). */
  suggest: async ({ items }) =>
    reply(
      items.map(({ prompt, expect }) => {
        const [first] = expect;
        const phrase = first?.phrases[0];
        const about = (first?.label ?? prompt).slice(0, 120);
        return phrase
          ? { en: `Check "${about}". Try using "${phrase.slice(0, 80)}": …`, vi: `Xem lại phần "${about}". Thử dùng "${phrase.slice(0, 80)}": …` }
          : { en: `Check this part again: "${about}". …`, vi: `Xem lại phần này: "${about}". …` };
      }),
    ),
};

/** Không nghe thật: trả trống để học sinh gõ câu vừa nói. */
export const simulatedStt: SpeechToText = {
  transcribe: async () => reply({ text: '' }),
};

const DEFAULT_SCORE = 80;
const RETRY_BONUS = 12;
const RETRY_CAP = 95;

/** Điểm của người soạn; mỗi lần đọc lại cộng 12, việc cộng dừng ở 95. */
export const simulatedPronunciation: PronunciationAssessor = {
  assess: async ({ sim, retry }) => {
    const base = sim?.score ?? DEFAULT_SCORE;
    return reply({ score: Math.max(base, Math.min(RETRY_CAP, base + retry * RETRY_BONUS)), weak: sim?.weak ?? [] });
  },
};

/** Không gửi gì ra ngoài: dòng `notification` ở cơ sở dữ liệu là nhật ký của tin. */
export const simulatedZalo: ParentMessenger = {
  send: async ({ trackingId }) => reply({ messageId: `sim-${trackingId}` }),
};

export const simulated: Adapters = { ai: simulatedAi, stt: simulatedStt, pronunciation: simulatedPronunciation, zalo: simulatedZalo };
