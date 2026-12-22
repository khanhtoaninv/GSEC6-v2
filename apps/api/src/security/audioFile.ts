// Nhận tệp audio bài nghe (mô hình đe dọa T7): nhận loại theo byte đầu tệp, không tin tên hay `Content-Type` người gửi khai.
export const AUDIO_TYPES = { mp3: 'audio/mpeg', m4a: 'audio/mp4', wav: 'audio/wav' } as const;
export type AudioKind = keyof typeof AUDIO_TYPES;

const text = (b: Uint8Array, at: number, n: number) => String.fromCharCode(...b.subarray(at, at + n));

/** MP3 (thẻ ID3 hoặc khung MPEG Layer III), M4A, WAV; loại khác thì null. */
export function audioKind(bytes: Uint8Array): AudioKind | null {
  if (bytes.byteLength < 128) return null;
  if (text(bytes, 0, 4) === 'RIFF' && text(bytes, 8, 4) === 'WAVE') return 'wav';
  if (text(bytes, 4, 4) === 'ftyp' && ['M4A ', 'mp42', 'mp41', 'isom', 'iso2'].includes(text(bytes, 8, 4))) return 'm4a';
  if (text(bytes, 0, 3) === 'ID3') return 'mp3';
  const [a = 0, b = 0] = bytes;
  // 11 bit đồng bộ, rồi phiên bản khác "dự trữ" và Layer III.
  return a === 0xff && (b & 0xe0) === 0xe0 && (b & 0x18) !== 0x08 && (b & 0x06) === 0x02 ? 'mp3' : null;
}
