// Màn chat học sinh (Spec 4): header, luồng tin và card bài, keypad, ô Ask your Coach.
import type { Finish, Me, MyClasses, ReadyTask, Resume, TaskList } from '@gsec/content';
import { TaskView, isSupported, type TaskCtx } from '@gsec/task-ui';
import { Bubble, ChipRow, DoneLine, Icons, browserVoice, useChatAnchor } from '@gsec/ui';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ApiError, type Api } from '../app/apiClient';
import { t } from '../app/chatTexts';
import { prefs } from '../app/prefs';
import { appRecorder } from '../app/recorder';
import { UI } from '../app/ui';
import { ClassesScreen } from '../classes/ClassesScreen';
import { ProblemScreen } from '../problem/ProblemScreen';
import { LessonDone, ReportCard } from '../report/ReportCard';
import { reportChips } from '../report/model';
import { Composer } from './Composer';
import { Header } from './Header';
import { KeypadPanel } from './KeypadPanel';
import { MenuPanel } from './MenuPanel';
import { activeTask, closeOldChips, collapseTasks, newId, type ChipAction, type ChipSpec, type Item, type TaskItem } from './model';
import { resolveInput } from './resolve';
import { resumeAsk, taskIntro } from './resume';

/** Lời Coach về lớp học lúc mở App (Spec 10.4a mục 7): báo lời mời, hoặc nhắc một lần khi chưa ở lớp nào. */
function classNotes(mine: MyClasses): Item[] {
  const invite = mine.invites[0];
  if (invite) {
    return [
      { id: newId(), kind: 'coach', text: t('chat.invited'), vi: t('chat.invitedVi', { class: invite.name }) },
      { id: newId(), kind: 'chips', chosen: null, chips: [{ id: 'invite', label: t('chat.seeInvite'), action: { kind: 'classes' } }] },
    ];
  }
  return mine.classes.length ? [] : [{ id: newId(), kind: 'coach', text: t('chat.classNudge'), vi: t('chat.classNudgeVi') }];
}

export interface ChatProps {
  api: Api;
  me: Me;
  onSignOut: () => void;
  onExpired: () => void;
  /** Tốc độ audio giả lập (e2e đặt nhanh hơn). */
  audioRate?: number;
}

export function Chat({ api, me, onSignOut, onExpired, audioRate }: ChatProps) {
  const [items, setItems] = useState<Item[]>(() => [
    { id: newId(), kind: 'coach', text: me.displayName ? t('chat.hello', { name: me.displayName }) : t('chat.helloNoName') },
    { id: newId(), kind: 'coach', text: t('chat.intro'), vi: t('chat.introVi') },
  ]);
  const [list, setList] = useState<TaskList | null>(null);
  const [mine, setMine] = useState<MyClasses | null>(null);
  const [keypad, setKeypad] = useState(false);
  const [menu, setMenu] = useState(false);
  /** Màn phủ lên khung chat. */
  const [sheet, setSheet] = useState<'classes' | 'problem' | null>(null);
  const [lastLesson, setLastLesson] = useState(1);
  const scroller = useRef<HTMLElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const { pinToBottom } = useChatAnchor(scroller, content);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  /** Mã làm dở của lần trước, chưa chọn làm tiếp hay làm lại; `began` khi đã mở một bài ở lần này. */
  const unfinished = useRef<string | null>(null);
  const began = useRef(false);

  const fail = useCallback(
    (e: unknown) => {
      if (e instanceof ApiError && e.status === 401) onExpired();
      else setItems((xs) => [...xs, { id: newId(), kind: 'coach', text: t('chat.offline'), vi: t('chat.offlineVi') }]);
    },
    [onExpired],
  );

  const loadList = useCallback(() => {
    api.tasks().then(setList).catch(fail);
  }, [api, fail]);
  useEffect(loadList, [loadList]);

  // Không tải được lớp thì bỏ qua: việc học không phụ thuộc lớp. Admin học thử không có lớp.
  const loadClasses = useCallback(async () => {
    if (me.role !== 'student') return null;
    const r = await api.classes().catch(() => null);
    if (r) setMine(r);
    return r;
  }, [api, me.role]);
  useEffect(() => {
    let live = true;
    // Không hỏi được bài dở thì thôi: học sinh vẫn mở mã như thường.
    void Promise.all([api.current().catch(() => null), loadClasses()]).then(([cur, r]) => {
      if (!live) return;
      const code = !began.current && cur && isSupported(cur.open.task.form) ? cur.open.task.code : null;
      if (code) unfinished.current = code;
      // Bài làm dở quan trọng hơn lời nhắc về lớp; lời mời vẫn có dấu ở nút ☰.
      const notes = code ? resumeAsk(code) : r ? classNotes(r) : [];
      // Học sinh đã bắt đầu gõ hoặc mở bài thì không chen thêm lời nhắc.
      if (notes.length) setItems((xs) => (xs.every((x) => x.kind === 'coach') ? [...xs, ...notes] : xs));
    });
    return () => {
      live = false;
    };
  }, [api, loadClasses]);
  const menuButton = useRef<HTMLButtonElement>(null);
  const closeMenu = useCallback(() => {
    setMenu(false);
    menuButton.current?.focus();
  }, []);
  const openClasses = () => {
    setMenu(false);
    setSheet('classes');
    void loadClasses();
  };
  const openProblem = () => {
    setMenu(false);
    setSheet('problem');
  };
  const closeSheet = () => {
    setSheet(null);
    // Khung chat còn `inert` tới lần vẽ sau nên chờ rồi mới trả tiêu điểm.
    requestAnimationFrame(() => menuButton.current?.focus());
  };

  const add = (...more: Item[]) => setItems((xs) => [...closeOldChips(xs), ...more]);

  const taskItem = (open: ReadyTask, attemptId: string, run: number, resume?: Resume): TaskItem => {
    const { task, texts, params, source, aiSimulated } = open;
    began.current = true;
    unfinished.current = null;
    setLastLesson(Number(task.code[3]));
    return { id: newId(), kind: 'task', code: task.code, title: task.title, task, texts, params, source, aiSimulated, attemptId, resume, run, done: false };
  };

  const startTask = async (code: string, run = 0) => {
    const open = await api.open(code);
    // API có thể mới hơn bản App: dạng chưa có module ở máy này cũng báo chat.later.
    if (open.status === 'later' || !isSupported(open.task.form)) {
      const title = open.status === 'later' ? open.title : open.task.title;
      add({ id: newId(), kind: 'coach', text: `<b>${code}</b> · ${title}` }, { id: newId(), kind: 'coach', text: t('chat.later'), vi: t('chat.laterVi') });
      return;
    }
    const { attemptId } = await api.start(code, run > 0);
    const item = taskItem(open, attemptId, run);
    if (run > 0) {
      setItems((xs) => xs.map((x) => (x.kind === 'task' && x.code === code ? item : x)));
      return;
    }
    add(...taskIntro(open), item);
  };

  /** Làm tiếp bài dở. Hỏi lại máy chủ vì bài có thể đã làm tiếp hoặc xong ở máy khác; không còn thì mở như mã mới. */
  const resumeTask = async (code: string) => {
    try {
      const cur = await api.current();
      if (cur?.open.task.code === code) add(...taskIntro(cur.open), taskItem(cur.open, cur.attemptId, 0, cur.progress));
      else await doOpen(code);
    } catch (e) {
      fail(e);
    }
  };

  const openCode = async (code: string) => {
    const cur = activeTask(itemsRef.current);
    if (cur) {
      add(
        { id: newId(), kind: 'coach', text: cur.code === code ? t('chat.restart', { code }) : t('chat.switch', { cur: cur.code, code }) },
        {
          id: newId(),
          kind: 'chips',
          chosen: null,
          chips: [
            { id: 'keep', label: t('chat.keepGoing'), action: { kind: 'keep' } },
            cur.code === code
              ? { id: 'restart', label: t('chat.startAgain'), action: { kind: 'restart', code } }
              : { id: 'switch', label: t('chat.switchBtn'), action: { kind: 'switch', code } },
          ],
        },
      );
      return;
    }
    // Gõ lại đúng mã đang dở của lần trước: hỏi, không lặng lẽ bỏ phần đã nộp.
    if (unfinished.current === code) add(...resumeAsk(code));
    else await doOpen(code);
  };

  const doOpen = async (code: string) => {
    const cur = activeTask(itemsRef.current);
    if (cur) api.abandon(cur.attemptId).catch(() => undefined);
    setItems((xs) => collapseTasks(xs, { done: (c) => t('chat.doneLine', { code: c }), notDone: (c) => t('chat.notFinished', { code: c }) }));
    try {
      await startTask(code);
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) add({ id: newId(), kind: 'coach', text: t('chat.notFound', { code }), vi: t('chat.notFoundVi') });
      else fail(e);
    }
  };

  /** Báo cáo chỉ để xem: bài đang làm dở vẫn giữ nguyên. */
  const openReport = async (code: string) => {
    try {
      const report = await api.report(code);
      pinToBottom();
      add({ id: newId(), kind: 'report', report }, { id: newId(), kind: 'chips', chosen: null, chips: reportChips(report) });
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) add({ id: newId(), kind: 'coach', text: t('chat.notFound', { code }), vi: t('chat.reportNotFoundVi') });
      else fail(e);
    }
  };

  const send = (raw: string) => {
    const text = raw.trim();
    if (!text) return;
    pinToBottom();
    add({ id: newId(), kind: 'me', text });
    const r = resolveInput(text, list);
    if (r.kind === 'open') void openCode(r.code);
    else if (r.kind === 'which') {
      add(
        { id: newId(), kind: 'coach', text: t('chat.which', { n: r.codes.length, digits: r.digits }) },
        {
          id: newId(),
          kind: 'chips',
          chosen: null,
          chips: r.codes.map((c) => ({ id: c, label: t('chat.whichChip', { code: c, unit: Number(c.slice(1, 3)) }), action: { kind: 'open', code: c } })),
        },
      );
    } else if (r.kind === 'noEnd') add({ id: newId(), kind: 'coach', text: t('chat.noEnd', { digits: r.digits }), vi: t('chat.noEndVi') });
    else if (r.kind === 'report') void openReport(r.code);
    else if (r.kind === 'digits') add({ id: newId(), kind: 'coach', text: t('chat.digits'), vi: t('chat.digitsVi') });
    else add({ id: newId(), kind: 'coach', text: t('chat.fixed'), vi: t('chat.fixedVi') });
  };

  const chip = (rowId: string, chipId: string, action: ChipAction, label: string) => {
    pinToBottom();
    setItems((xs) => xs.map((x) => (x.id === rowId && x.kind === 'chips' ? { ...x, chosen: chipId } : x)));
    if (action.kind === 'keypad') {
      setKeypad(true);
      return;
    }
    if (action.kind === 'classes') {
      openClasses();
      return;
    }
    add({ id: newId(), kind: 'me', text: label });
    // Chip ở báo cáo có thể bấm khi đang làm dở một bài: hỏi trước như khi gõ mã (Spec 4.4).
    if (action.kind === 'open') void openCode(action.code);
    else if (action.kind === 'resume') void resumeTask(action.code);
    else if (action.kind === 'switch' || action.kind === 'restart') void doOpen(action.code);
    else if (action.kind === 'report') void openReport(action.code);
  };

  const finished = (item: TaskItem, f: Finish) => {
    setItems((xs) => xs.map((x) => (x.id === item.id && x.kind === 'task' ? { ...x, done: true } : x)));
    loadList();
    const next = f.next;
    const done: Item[] = f.lessonDone ? [{ id: newId(), kind: 'lessonDone', ...f.lessonDone }] : [];
    const say: Item = next
      ? { id: newId(), kind: 'coach', text: t('chat.next', { code: next.code }) }
      : { id: newId(), kind: 'coach', text: t('chat.unitDone', { unit: Number(item.code.slice(1, 3)) }) };
    const chips: ChipSpec[] = [];
    if (f.lessonDone) chips.push({ id: 'report', label: t('chat.seeReport', { rc: f.lessonDone.report }), action: { kind: 'report', code: f.lessonDone.report } });
    if (next) {
      chips.push(
        // Có chip báo cáo ở trước thì xuống hàng, giữ Enter code đi cùng mũi tên.
        { id: 'keypad', label: t('chat.enterCode'), icon: 'keyboard', newRow: f.lessonDone !== undefined && f.lessonDone !== null, action: { kind: 'keypad' } },
        { id: 'next', label: '', icon: 'arrow', aria: next.code, action: { kind: 'open', code: next.code } },
      );
    }
    add(...done, say, ...(chips.length ? [{ id: newId(), kind: 'chips' as const, chosen: null, chips }] : []));
  };

  const ctxFor = (item: TaskItem): TaskCtx => ({
    texts: item.texts,
    params: item.params,
    source: item.source,
    aiSimulated: item.aiSimulated,
    resume: item.resume,
    audioRate,
    loadAudio: api.audio,
    recorder: appRecorder(),
    voice: browserVoice(),
    prefs,
    api: {
      first: (answers, unchecked) => api.first(item.attemptId, answers, unchecked),
      repair: (i, a) => api.repair(item.attemptId, i, a),
      unit: (i, a, mode) => api.unit(item.attemptId, i, a, mode),
      transcribe: (i, wav) => api.transcribe(item.attemptId, i, wav),
      read: (i, wav) => api.read(item.attemptId, i, wav),
      keep: (i, unchecked, work) => api.keep(item.attemptId, i, unchecked, work),
      save: (choice, other) => api.save(item.attemptId, choice, other),
    },
    onDone: (f) => finished(item, f),
    onReset: () => {
      pinToBottom();
      startTask(item.code, item.run + 1).catch(fail);
    },
    onActivity: pinToBottom,
  });

  const placeholder = t('chat.placeholder');
  const ctxCache = useMemo(() => new Map<string, TaskCtx>(), []);

  return (
    <>
      <div className="frame" inert={sheet !== null}>
        <Header
          status={t('chat.ready')}
          task={activeTask(items)}
          keypadLabel={t('chat.enterCode')}
          onKeypad={() => setKeypad((k) => !k)}
          menuOpen={menu}
          menuRef={menuButton}
          invited={(mine?.invites.length ?? 0) > 0}
          onMenu={() => {
            if (!menu) void loadClasses();
            setMenu(!menu);
          }}
        />
        {menu && <MenuPanel invites={mine?.invites.length ?? 0} onClasses={openClasses} onProblem={openProblem} onSignOut={onSignOut} onClose={closeMenu} />}
        <main className="chat" ref={scroller}>
          {/* Trình đọc màn hình đọc tin mới; card bài tự có dòng báo riêng nên không đọc lại từng thay đổi bên trong. */}
          <div
            className={items.some((x) => x.kind === 'task' || x.kind === 'line' || x.kind === 'report') ? 'chat__inner chat__inner--task' : 'chat__inner'}
            ref={content}
            role="log"
            aria-live="polite"
            aria-label={UI.chatLog}
          >
            {items.map((it) => {
              if (it.kind === 'coach') return <Bubble key={it.id} who="coach" text={it.text} vi={it.vi} />;
              if (it.kind === 'me') return <Bubble key={it.id} who="me" text={it.text} />;
              if (it.kind === 'lessonDone') return <LessonDone key={it.id} lesson={it.lesson} report={it.report} />;
              if (it.kind === 'report')
                return (
                  <div key={it.id} className="chat__report">
                    <ReportCard report={it.report} />
                  </div>
                );
              if (it.kind === 'line') return <DoneLine key={it.id} text={it.text} done={it.done} />;
              if (it.kind === 'chips')
                return (
                  <ChipRow
                    key={it.id}
                    chosen={it.chosen}
                    chips={it.chips.map((c) => ({
                      id: c.id,
                      aria: c.aria,
                      newRow: c.newRow,
                      label: (
                        <>
                          {c.icon === 'keyboard' && <Icons.Keyboard size={16} aria-hidden="true" />}
                          {c.label}
                          {c.icon === 'arrow' && <Icons.ArrowRight size={16} aria-hidden="true" />}
                        </>
                      ),
                    }))}
                    onPick={(id) => {
                      const c = it.chips.find((x) => x.id === id);
                      if (c) chip(it.id, id, c.action, c.label || c.aria || '');
                    }}
                  />
                );
              const key = `${it.id}-${it.run}-${it.attemptId}`;
              let ctx = ctxCache.get(key);
              if (!ctx) {
                ctx = ctxFor(it);
                ctxCache.set(key, ctx);
              }
              return (
                <div key={key} className="chat__task" aria-live="off">
                  <TaskView task={it.task} ctx={ctx} />
                </div>
              );
            })}
          </div>
        </main>
        {keypad && (
          <KeypadPanel
            list={list}
            lastLesson={lastLesson}
            onClose={() => setKeypad(false)}
            onOpen={(code) => {
              setKeypad(false);
              send(code);
            }}
            texts={{ enter: t('chat.enterCode') }}
          />
        )}
        <Composer placeholder={placeholder} onSend={send} />
      </div>
      {sheet === 'problem' && <ProblemScreen api={api} code={items.findLast((x) => x.kind === 'task')?.code ?? null} onClose={closeSheet} onExpired={onExpired} />}
      {sheet === 'classes' && (
        <ClassesScreen
          api={api}
          data={mine}
          onChanged={() => {
            void loadClasses();
            loadList();
          }}
          onClose={closeSheet}
          onExpired={onExpired}
        />
      )}
    </>
  );
}
