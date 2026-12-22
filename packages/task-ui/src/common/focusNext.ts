// Phím Enter trong card nhiều ô chữ (Spec 8.3).
/** Enter: sang ô chữ kế tiếp trong card; ở ô cuối thì chỉ đóng bàn phím (học sinh tự bấm Submit). */
export function focusNext(input: HTMLInputElement | null) {
  const all = [...(input?.closest('.g-card')?.querySelectorAll('input') ?? [])];
  const next = input ? all[all.indexOf(input) + 1] : undefined;
  if (next) next.focus();
  else input?.blur();
}
