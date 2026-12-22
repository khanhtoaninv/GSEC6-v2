// Đọc và sửa một trường theo đường dẫn (`words.min`), không đổi đối tượng cũ. Dùng cho trạng thái của trình soạn.
type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => v !== null && typeof v === 'object' && !Array.isArray(v);

export function getPath(owner: unknown, path: string): unknown {
  let v = owner;
  for (const k of path.split('.')) {
    if (v === null || typeof v !== 'object') return undefined;
    v = (v as Obj)[k];
  }
  return v;
}

/** Ghi `value`; `undefined` là bỏ trường, và bỏ luôn đối tượng chứa nó nếu không còn gì. */
export function setPath<T>(owner: T, path: string, value: unknown): T {
  const [head = '', ...rest] = path.split('.');
  const o: Obj = isObj(owner) ? { ...owner } : {};
  let next = value;
  if (rest.length > 0) {
    next = setPath(o[head], rest.join('.'), value);
    if (value === undefined && isObj(next) && Object.keys(next).length === 0) next = undefined;
  }
  if (next === undefined) delete o[head];
  else o[head] = next;
  return o as T;
}
