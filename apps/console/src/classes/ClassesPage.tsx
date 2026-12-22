// Trang Giáo viên (Spec 10.4): Lớp của tôi → một lớp (học sinh, tiến độ, câu sai nhiều) → một học sinh.
// Admin thấy mọi lớp và tạo lớp cho một giáo viên (Spec 13.1 mục 1).
import { useState } from 'react';
import type { Api } from '../app/apiClient';
import { ClassList } from './ClassList';
import { ClassPage, type Tab } from './ClassPage';
import { StudentPage } from './StudentPage';

type View = { kind: 'list' } | { kind: 'class'; id: string; tab: Tab } | { kind: 'student'; id: string; studentId: string; unit: number | null };

export function ClassesPage({ api, admin }: { api: Api; admin: boolean }) {
  const [view, setView] = useState<View>({ kind: 'list' });
  if (view.kind === 'list') return <ClassList api={api} admin={admin} onOpen={(id) => setView({ kind: 'class', id, tab: 'members' })} />;
  if (view.kind === 'class') {
    return (
      <ClassPage
        api={api}
        classId={view.id}
        firstTab={view.tab}
        onBack={() => setView({ kind: 'list' })}
        onStudent={(studentId, unit) => setView({ kind: 'student', id: view.id, studentId, unit })}
      />
    );
  }
  // Có Unit nghĩa là đi từ bảng tiến độ: nút quay lại về đúng bảng đó.
  const from: Tab = view.unit === null ? 'members' : 'progress';
  return <StudentPage api={api} classId={view.id} studentId={view.studentId} firstUnit={view.unit} onBack={() => setView({ kind: 'class', id: view.id, tab: from })} />;
}
