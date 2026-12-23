// Danh sách chữ sửa được, dùng ở trang Task Form và Cấu hình: ô nào khác mặc định thì có dấu và nút "Về mặc định".
// `value` chỉ giữ các câu khác mặc định, nên câu không sửa luôn theo mặc định của App.
import type { Issue } from '@gsec/content/private';
import { Button } from '@gsec/ui';
import { TextBox } from '../tasks/editor/fields/basic';

export interface TextItem {
  key: string;
  /** Nơi câu này hiện. */
  label: string;
  usual: string;
  /** Các bài có chữ riêng cho câu này. */
  overriddenBy?: string[] | undefined;
}

/** Đặt một câu; gõ lại đúng mặc định thì coi như không sửa. */
export function putText(value: Record<string, string>, item: Pick<TextItem, 'key' | 'usual'>, text: string | undefined): Record<string, string> {
  const { [item.key]: _old, ...rest } = value;
  return text === undefined || text === item.usual ? rest : { ...rest, [item.key]: text };
}

export function filterTexts(items: readonly TextItem[], value: Record<string, string>, find: string, onlyEdited: boolean): TextItem[] {
  const q = find.trim().toLowerCase();
  return items.filter((x) => (!onlyEdited || x.key in value) && (!q || `${x.key} ${x.label} ${x.usual} ${value[x.key] ?? ''}`.toLowerCase().includes(q)));
}

export function OverrideNote({ codes }: { codes: string[] | undefined }) {
  return codes?.length ? <p className="muted small">Bài có chữ riêng: {codes.join(', ')}</p> : null;
}

export function TextRows({ items, value, issues, onChange }: { items: readonly TextItem[]; value: Record<string, string>; issues: readonly Issue[]; onChange: (v: Record<string, string>) => void }) {
  return (
    <>
      {items.map((x) => {
        const edited = x.key in value;
        return (
          <div key={x.key} className="override">
            <TextBox label={x.label} value={value[x.key] ?? x.usual} blank long={x.usual.length > 70} help={edited ? `Mặc định: ${x.usual}` : undefined} onChange={(v) => onChange(putText(value, x, v ?? ''))} />
            {edited && (
              <>
                <span className="tagline">Đã sửa</span>
                <Button surface="desktop" tier="sm" aria-label={`Về mặc định: ${x.label}`} onClick={() => onChange(putText(value, x, undefined))}>
                  Về mặc định
                </Button>
              </>
            )}
            {issues
              .filter((i) => i.path === `texts.${x.key}`)
              .map((i) => (
                <p key={i.message} className="error small">
                  {i.message}
                </p>
              ))}
            <OverrideNote codes={x.overriddenBy} />
          </div>
        );
      })}
    </>
  );
}
