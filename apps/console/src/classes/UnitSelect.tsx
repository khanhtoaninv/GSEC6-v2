// Bộ chọn Unit của trang lớp (Spec 10.4a mục 6a): mặc định Unit mới nhất có bài đã xuất bản.
interface Choice {
  unit: number | null;
  units: { unit: number; name: string | null }[];
}

export function UnitSelect({ value, onChange }: { value: Choice; onChange: (unit: number) => void }) {
  if (value.unit === null) return <p className="muted">Khối này chưa có bài nào được xuất bản.</p>;
  return (
    <label className="field">
      <span>Unit</span>
      <select value={value.unit} onChange={(e) => onChange(Number(e.target.value))}>
        {value.units.map((u) => (
          <option key={u.unit} value={u.unit}>
            {u.name ? `Unit ${u.unit} · ${u.name}` : `Unit ${u.unit}`}
          </option>
        ))}
      </select>
    </label>
  );
}
