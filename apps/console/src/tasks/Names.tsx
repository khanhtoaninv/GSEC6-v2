// Tên Unit, ghi chú cho AI và tên Lesson (Spec 3.2a): thông tin tùy chọn, để trống thì App hiện "Unit N", "Lesson N".
import type { Library } from '@gsec/content/private';
import { Button } from '@gsec/ui';
import { useState, type FormEvent } from 'react';
import type { Api } from '../app/apiClient';
import { errorText } from '../app/ui';

export interface Place {
  grade: number;
  unit: number;
  lesson: number;
}

export function Names({ api, lib, at, onDone, onClose }: { api: Api; lib: Library; at: Place; onDone: (text: string) => void; onClose: () => void }) {
  const u = lib.units.find((x) => x.grade === at.grade && x.unit === at.unit);
  const l = lib.lessons.find((x) => x.grade === at.grade && x.unit === at.unit && x.lesson === at.lesson);
  const [name, setName] = useState(u?.name ?? '');
  const [aiNotes, setNotes] = useState(u?.aiNotes ?? '');
  const [title, setTitle] = useState(l?.title ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const save = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (name !== (u?.name ?? '') || aiNotes !== (u?.aiNotes ?? '')) await api.setUnit({ grade: at.grade, unit: at.unit, name, aiNotes });
      if (title !== (l?.title ?? '')) await api.setLesson({ ...at, title });
      onDone(`Đã lưu tên Unit ${at.unit}, Lesson ${at.lesson}.`);
    } catch (x) {
      setError(errorText(x));
      setBusy(false);
    }
  };
  return (
    <form className="panel" aria-label={`Tên Unit ${at.unit}, Lesson ${at.lesson}`} onSubmit={(e) => void save(e)}>
      <h3>
        Khối {at.grade} · Unit {at.unit} · Lesson {at.lesson}
      </h3>
      <div className="row-form">
        <label className="field">
          <span>Tên Unit</span>
          <input value={name} maxLength={120} autoComplete="off" onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="field">
          <span>Tên Lesson</span>
          <input value={title} maxLength={120} autoComplete="off" onChange={(e) => setTitle(e.target.value)} />
        </label>
      </div>
      <label className="field field--wide">
        <span>Ghi chú cho AI: từ vựng và ngữ pháp của Unit</span>
        <textarea rows={3} value={aiNotes} maxLength={4000} onChange={(e) => setNotes(e.target.value)} />
      </label>
      {error && <p className="error small">{error}</p>}
      <div className="group__row">
        <Button surface="desktop" tier="main" variant="pri" type="submit" disabled={busy}>
          Lưu tên
        </Button>
        <Button surface="desktop" tier="main" onClick={onClose}>
          Đóng
        </Button>
      </div>
    </form>
  );
}
