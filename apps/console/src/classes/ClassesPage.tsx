// Trang Giáo viên (Spec 10.4): Lớp của tôi → một lớp (học sinh, tiến độ, câu sai nhiều) → một học sinh.
// Admin thấy mọi lớp và tạo lớp cho một giáo viên (Spec 13.1 mục 1).
import type { Api } from '../app/apiClient';
import type { Nav } from '../app/nav';
import { ClassList } from './ClassList';
import { CLASS_TABS, ClassPage, type Tab } from './ClassPage';
import { StudentPage } from './StudentPage';

const isTab = (s: string | undefined): s is Tab => s !== undefined && s in CLASS_TABS;

/** Địa chỉ: `<lớp>/<phần>` hoặc `<lớp>/student/<học sinh>?unit=…`, đều là id nội bộ. */
export function ClassesPage({ api, admin, nav }: { api: Api; admin: boolean; nav: Nav }) {
  const [id, part, studentId] = nav.path;
  if (id === undefined) return <ClassList api={api} admin={admin} onOpen={(k) => nav.go([k], {})} />;
  if (part === 'student' && studentId !== undefined) {
    // Có Unit nghĩa là đi từ bảng tiến độ: nút quay lại về đúng bảng đó.
    const unit = Number(nav.query.unit) || null;
    return <StudentPage api={api} classId={id} studentId={studentId} firstUnit={unit} onBack={() => nav.go([id, unit === null ? 'members' : 'progress'], {})} />;
  }
  return (
    <ClassPage
      key={id}
      api={api}
      classId={id}
      tab={isTab(part) ? part : 'members'}
      onTab={(t) => nav.go([id, t], {}, true)}
      onBack={() => nav.go([], {})}
      onStudent={(s, unit) => nav.go([id, 'student', s], unit === null ? {} : { unit: String(unit) })}
    />
  );
}
