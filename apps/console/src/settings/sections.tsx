// Bốn mục của màn Cấu hình; trạng thái nằm ở `SettingsPage`.
import { CHAT_TEXTS, fillText } from '@gsec/content';
import { PARENT_TEXTS, resolveParentTexts, type Issue } from '@gsec/content/private';
import { Button } from '@gsec/ui';
import { useState } from 'react';
import { CheckBox, NumberBox, SelectBox } from '../tasks/editor/fields/basic';
import { TextRows, filterTexts, type TextItem } from '../texts/TextRows';

interface SectionProps<T> {
  value: T;
  onChange: (v: T) => void;
  issues: Issue[];
  canSave: boolean;
  canReset: boolean;
  onSave: () => void;
  onReset: () => void;
}

function SaveRow({ label, canSave, canReset, onSave, onReset }: Pick<SectionProps<unknown>, 'canSave' | 'canReset' | 'onSave' | 'onReset'> & { label: string }) {
  return (
    <div className="group__row">
      <Button surface="desktop" tier="main" variant="pri" disabled={!canSave} onClick={onSave}>
        {label}
      </Button>
      <Button surface="desktop" tier="main" disabled={!canReset} onClick={onReset}>
        Bỏ thay đổi
      </Button>
    </div>
  );
}

export const SERVICE_NAMES: Record<string, string> = {
  ai: 'AI xét bài mở',
  stt: 'Chuyển giọng nói thành chữ',
  pronunciation: 'Chấm phát âm',
  zalo: 'Tin Zalo cho phụ huynh',
};
export const SOURCE_NAMES: Record<string, string> = { simulated: 'Giả lập', off: 'Tắt' };

export function ServicesBox({ value, onChange, sources, ...save }: SectionProps<Record<string, string>> & { sources: readonly string[] }) {
  return (
    <fieldset className="group">
      <legend>Nguồn dịch vụ</legend>
      <small>Giả lập: chạy thử, không gửi gì ra ngoài. Tắt: App báo dịch vụ đang tạm dừng, học sinh vẫn làm tiếp được bằng cách khác.</small>
      <div className="group__row">
        {Object.entries(value).map(([k, v]) => (
          <SelectBox key={k} label={SERVICE_NAMES[k] ?? k} value={v} options={sources.map((s) => [s, SOURCE_NAMES[s] ?? s] as const)} onChange={(next) => next && onChange({ ...value, [k]: next })} />
        ))}
      </div>
      <SaveRow label="Lưu nguồn dịch vụ" {...save} />
    </fieldset>
  );
}

const LIMITS: Record<string, { label: string; max: number }> = {
  aiPerTask: { label: 'Lượt AI một mã', max: 1000 },
  aiPerDay: { label: 'Lượt AI tất cả các mã', max: 10_000 },
  audioSecondsPerDay: { label: 'Giây ghi âm', max: 86_400 },
};

export function LimitsBox({ value, onChange, ...save }: SectionProps<Record<string, number>>) {
  const bad = Object.entries(value).some(([k, v]) => !Number.isInteger(v) || v < 0 || v > (LIMITS[k]?.max ?? 0));
  return (
    <fieldset className="group">
      <legend>Hạn mức mỗi học sinh mỗi ngày</legend>
      <small>Đếm lại lúc 0 giờ. 900 giây ghi âm là 15 phút.</small>
      <div className="group__row">
        {Object.entries(value).map(([k, v]) => (
          <NumberBox key={k} label={LIMITS[k]?.label ?? k} value={v} min={0} max={LIMITS[k]?.max ?? 0} onChange={(n) => n !== undefined && onChange({ ...value, [k]: n })} />
        ))}
      </div>
      {bad && <p className="error small">Hạn mức là số nguyên từ 0 và không quá lớn.</p>}
      <SaveRow label="Lưu hạn mức" {...save} canSave={save.canSave && !bad} />
    </fieldset>
  );
}

const itemsOf = (base: Readonly<Record<string, readonly [string, string]>>): TextItem[] => Object.entries(base).map(([key, [usual, label]]) => ({ key, usual, label }));
const CHAT_ITEMS = itemsOf(CHAT_TEXTS);
const PARENT_ITEMS = itemsOf(PARENT_TEXTS);

export function TextsBox({ value, onChange, issues, ...save }: SectionProps<Record<string, string>>) {
  const [find, setFind] = useState('');
  const [only, setOnly] = useState(false);
  const rows = filterTexts(CHAT_ITEMS, value, find, only);
  return (
    <>
      <p className="muted small">Câu Coach nói trong màn chat, dùng chung cho mọi bài. Giữ nguyên các chỗ trong ngoặc nhọn. Chữ đậm {'<b>…</b>'} chỉ dùng ở lời Coach, không dùng ở nút, chip và báo cáo.</p>
      <div className="row-form">
        <label className="field">
          <span>Tìm câu</span>
          <input type="search" value={find} onChange={(e) => setFind(e.target.value)} />
        </label>
        <CheckBox label="Chỉ câu đã sửa" checked={only} onChange={setOnly} />
      </div>
      <SaveRow label="Lưu câu Coach" {...save} />
      {rows.length === 0 && <p className="muted">Không có câu nào khớp.</p>}
      <TextRows items={rows} value={value} issues={issues} onChange={onChange} />
    </>
  );
}

export function ParentBox({ value, onChange, issues, ...save }: SectionProps<Record<string, string>>) {
  const texts = resolveParentTexts(value);
  return (
    <>
      <p className="muted small">Khung tin do Zalo duyệt; ở đây chỉ sửa chữ App điền vào từng ô. Tin không ghi điểm. Mỗi ô tối đa 100 ký tự.</p>
      <TextRows items={PARENT_ITEMS} value={value} issues={issues} onChange={onChange} />
      <div className="sample" aria-label="Tin mẫu" role="group">
        <b>Tin mẫu</b>
        <p>Học sinh: (tên học sinh)</p>
        <p>{fillText(texts['parent.lesson'], { lesson: 1, unit: 1, grade: 6, title: ': Getting started' })}</p>
        <p>{fillText(texts['parent.progress'], { done: 1, total: 8, unit: 1 })}</p>
        <p>{fillText(texts['parent.good'], { skills: 'chọn đáp án đúng' })}</p>
      </div>
      <SaveRow label="Lưu chữ tin Zalo" {...save} />
    </>
  );
}
