// So lược đồ Task với các ô của trình soạn: trường nào chưa có ô thì hiện ra ở bảng phủ (`pnpm coverage:doc`).
import { z } from 'zod';
import type { FormId } from '../../public/formDef';
import { TaskDoc } from '../task';
import { FORM_EDITORS } from './index';
import { COMMON_FIELDS, NO_FIELD, SECTION_PATHS, type Field } from './fields';

const join = (a: string, b: string) => (a && b ? `${a}.${b}` : a || b);

/** Mọi trường của một lược đồ; mảng đối tượng ghi `items[].key`, bảng tên → giá trị tính là một trường. */
export function schemaPaths(schema: z.ZodType, path = ''): string[] {
  if (schema instanceof z.ZodOptional) return schemaPaths(schema.unwrap() as z.ZodType, path);
  if (schema instanceof z.ZodObject) {
    const shape = Object.entries(schema.shape as Record<string, z.ZodType>);
    return shape.flatMap(([k, v]) => schemaPaths(v, join(path, k)));
  }
  if (schema instanceof z.ZodArray) {
    const item = schema.element as z.ZodType;
    return item instanceof z.ZodObject ? schemaPaths(item, `${path}[]`) : [path];
  }
  return [path];
}

export interface Covered {
  path: string;
  label: string;
  kind: string;
}

/** Trường mà các ô ghi được. Ô ghép và ô một đối tượng (audio, lời sửa…) phủ cả cây con. */
export function fieldPaths(fields: readonly Field[], owner = ''): Covered[] {
  return fields.flatMap((f): Covered[] => {
    const path = join(owner, f.path);
    if (f.kind === 'orderRows' || f.kind === 'blanks') return f.covers.map((c) => ({ path: join(path, c), label: f.label, kind: f.kind }));
    if (f.kind !== 'list') return [{ path, label: f.label, kind: f.kind }];
    const mirror = f.mirror ? [{ path: join(owner, f.mirror.path), label: f.mirror.label, kind: 'text' }] : [];
    return [...(f.fields.length ? fieldPaths(f.fields, `${path}[]`) : [{ path, label: f.label, kind: 'list' }]), ...mirror];
  });
}

export interface CoverageRow {
  path: string;
  label: string;
  /** Kiểu ô, `section` là màn riêng; null khi không có ô. */
  kind: string | null;
  /** Lý do đã chốt cho trường không có ô. */
  exempt: string | null;
}

/** Bảng phủ của một Task Form, đủ mọi trường của lược đồ. */
export function coverageOf(form: FormId): CoverageRow[] {
  const variant = TaskDoc.options.find((o) => o.shape.form.value === form) as unknown as z.ZodType;
  const covered: Covered[] = [
    ...fieldPaths(COMMON_FIELDS),
    ...fieldPaths(FORM_EDITORS[form].fields, 'body'),
    ...Object.entries(SECTION_PATHS).map(([path, label]) => ({ path, label, kind: 'section' })),
  ];
  const within = (path: string, c: string) => path === c || path.startsWith(`${c}.`) || path.startsWith(`${c}[]`);
  return schemaPaths(variant).map((path) => {
    const hit = covered.find((c) => within(path, c.path));
    return { path, label: hit?.label ?? NO_FIELD[path] ?? '', kind: hit?.kind ?? null, exempt: hit ? null : (NO_FIELD[path] ?? null) };
  });
}

/** Giá trị có dữ liệu ở đường dẫn này không (`[]` là một phần tử bất kỳ). */
export function hasData(value: unknown, path: string): boolean {
  const visit = (v: unknown, keys: string[]): boolean => {
    const [head, ...rest] = keys;
    if (head === undefined) return v !== undefined && v !== '' && !(Array.isArray(v) && v.length === 0);
    const list = head.endsWith('[]');
    const child = (v as Record<string, unknown> | null | undefined)?.[list ? head.slice(0, -2) : head];
    return list ? Array.isArray(child) && child.some((x) => visit(x, rest)) : visit(child, rest);
  };
  return visit(value, path.split('.'));
}
