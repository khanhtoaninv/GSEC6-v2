// Ô nhập từng tham số hành vi (Spec 13.1c), dùng ở trang Task Form và phần ghi đè của từng bài.
import type { ParamName } from '@gsec/content';
import { ModesBox, NumberBox, SelectBox } from './basic';

export const PARAM_NAMES: Record<ParamName, string> = {
  stepMs: 'Thời gian chuyển card (ms)',
  nudgeMs: 'Thời gian hiện lời nhắc (ms)',
  viFromTry: 'Lần thử bắt đầu có nút Tiếng Việt',
  display: 'Hình thức',
  modes: 'Cách nhập được phép',
  defaultMode: 'Cách nhập mở sẵn',
  pass: 'Điểm đạt theo tên đơn vị',
  q2Sec: 'Thời lượng câu hỏi thêm (giây)',
  minWords: 'Số từ tối thiểu mỗi câu',
};
const RANGE: Partial<Record<ParamName, [number, number]>> = { stepMs: [200, 3000], nudgeMs: [500, 10_000], viFromTry: [1, 3], minWords: [1, 20] };

export function ParamInput({ name, value, onChange }: { name: ParamName; value: unknown; onChange: (v: unknown) => void }) {
  const label = PARAM_NAMES[name];
  if (name === 'display') return <SelectBox label={label} value={String(value)} options={[['table', 'Bảng'], ['box', 'Hộp']]} onChange={(v) => v && onChange(v)} />;
  if (name === 'defaultMode') return <SelectBox label={label} value={String(value)} options={[['speak', 'Nói'], ['type', 'Gõ']]} onChange={(v) => v && onChange(v)} />;
  if (name === 'modes') return <ModesBox label={label} value={value} required onChange={(v) => v && onChange(v)} />;
  if (name === 'pass') {
    const pass = value as Record<string, number>;
    return Object.keys(pass).map((k) => <NumberBox key={k} label={`${label} · ${k}`} value={pass[k]} min={0} max={100} onChange={(v) => onChange({ ...pass, [k]: v })} />);
  }
  if (name === 'q2Sec') {
    const [from, to] = value as [number, number];
    return (
      <>
        <NumberBox label={`${label} · từ`} value={from} min={1} max={60} onChange={(v) => onChange([v, to])} />
        <NumberBox label={`${label} · đến`} value={to} min={1} max={60} onChange={(v) => onChange([from, v])} />
      </>
    );
  }
  const [min, max] = RANGE[name] ?? [0, 10_000];
  return <NumberBox label={label} value={value} min={min} max={max} onChange={onChange} />;
}
