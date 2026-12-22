// Route lớp học của giáo viên và Admin (Spec 10.4, 10.4a). Quyền theo lớp nằm ở policy/classes.
import { ClassApi } from '@gsec/content';
import type { Context, Hono } from 'hono';
import { cancelInvite, createClass, endEnrollment, inviteStudent, listClasses, listInvites, listMembers, setClassGrade } from '../domain/classes';
import { openRecording } from '../domain/recordings';
import { attemptWork, classMistakes, classProgress, studentWork } from '../domain/results';
import type { AppEnv } from '../env';
import { teacherPolicy } from '../policy';
import { withClass, withMember } from '../policy/classes';
import { apiError } from '../security/errors';
import { RULES, limit } from '../security/limiter';
import { defineRoute } from './define';

const actor = (c: Context<AppEnv>) => c.get('user')?.id as string;

/** `?unit=`: thiếu hoặc sai thì để tầng nghiệp vụ chọn Unit mới nhất. */
const unitOf = (c: Context<AppEnv>) => {
  const q = c.req.query('unit');
  return q !== undefined && /^\d{1,2}$/.test(q) ? Number(q) : null;
};

export function classRoutes(app: Hono<AppEnv>): void {
  defineRoute(app, {
    method: 'get',
    path: '/api/classes',
    policy: teacherPolicy,
    handler: async (c) => {
      const rows = await listClasses(c.get('db'), c.get('user')?.role === 'admin' ? null : actor(c));
      return c.json({ classes: rows.map((k) => ClassApi.ClassSummary.parse(k)) });
    },
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/classes',
    policy: teacherPolicy,
    body: ClassApi.NewClass,
    handler: async (c, body) => {
      // Giáo viên chỉ tạo lớp cho mình; Admin phải nêu giáo viên.
      const teacherId = c.get('user')?.role === 'admin' ? body.teacherId : actor(c);
      const id = teacherId === undefined ? null : await createClass(c.get('db'), { teacherId, name: body.name, grade: body.grade }, actor(c));
      return id ? c.json({ id }, 201) : apiError(c, 400, 'invalid', { fields: ['teacherId'] });
    },
  });

  defineRoute(app, {
    method: 'get',
    path: '/api/classes/:id',
    policy: teacherPolicy,
    handler: (c) =>
      withClass(c, async (k) => {
        const [members, invites] = await Promise.all([listMembers(c.get('db'), k.id), listInvites(c.get('db'), k.id)]);
        return c.json(ClassApi.ClassDetail.parse({ ...k, members, invites }));
      }),
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/classes/:id/grade',
    policy: teacherPolicy,
    body: ClassApi.GradeRequest,
    handler: (c, body) =>
      withClass(c, async (k) => {
        await setClassGrade(c.get('db'), k, body.grade, actor(c));
        return c.json({ ok: true });
      }),
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/classes/:id/invites',
    policy: teacherPolicy,
    body: ClassApi.InviteRequest,
    handler: (c, body) =>
      withClass(c, async (k) => {
        const quota = await limit(c.env.LIMITER, `class:invite:${actor(c)}`, 'take', RULES.invites);
        if (!quota.allowed) return apiError(c, 429, 'rate_limited', { retryAfterMs: quota.retryAfterMs });
        const r = await inviteStudent(c.get('db'), k, body.username, actor(c));
        return r === 'sent' ? c.json({ ok: true }) : apiError(c, 409, 'conflict');
      }),
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/classes/:id/invites/:inviteId/cancel',
    policy: teacherPolicy,
    handler: (c) =>
      withClass(c, async (k) => {
        const ok = await cancelInvite(c.get('db'), k.id, c.req.param('inviteId') as string, actor(c));
        return ok ? c.json({ ok: true }) : apiError(c, 404, 'not_found');
      }),
  });

  defineRoute(app, {
    method: 'post',
    path: '/api/classes/:id/students/:studentId/remove',
    policy: teacherPolicy,
    handler: (c) =>
      withMember(c, async (k, s) => {
        await endEnrollment(c.get('db'), k.id, s.id, 'class.remove', actor(c));
        return c.json({ ok: true });
      }),
  });

  defineRoute(app, {
    method: 'get',
    path: '/api/classes/:id/progress',
    policy: teacherPolicy,
    handler: (c) => withClass(c, async (k) => c.json(ClassApi.ClassProgress.parse(await classProgress(c.get('db'), k, unitOf(c))))),
  });

  defineRoute(app, {
    method: 'get',
    path: '/api/classes/:id/mistakes',
    policy: teacherPolicy,
    handler: (c) => withClass(c, async (k) => c.json(ClassApi.ClassMistakes.parse(await classMistakes(c.get('db'), k, unitOf(c))))),
  });

  defineRoute(app, {
    method: 'get',
    path: '/api/classes/:id/students/:studentId',
    policy: teacherPolicy,
    handler: (c) => withMember(c, async (k, student) => c.json(ClassApi.StudentWork.parse({ student, grade: k.grade, ...(await studentWork(c.get('db'), k, student.id, unitOf(c))) }))),
  });

  defineRoute(app, {
    method: 'get',
    path: '/api/classes/:id/students/:studentId/attempts/:attemptId',
    policy: teacherPolicy,
    handler: (c) =>
      withMember(c, async (k, student) => {
        const r = await attemptWork(c.get('db'), k, student.id, c.req.param('attemptId') as string);
        return r ? c.json(ClassApi.AttemptWork.parse(r)) : apiError(c, 404, 'not_found');
      }),
  });

  defineRoute(app, {
    method: 'get',
    path: '/api/classes/:id/students/:studentId/attempts/:attemptId/recordings/:n',
    policy: teacherPolicy,
    handler: (c) =>
      withMember(c, async (k, student) => {
        // `n` đếm từ 1 như số câu trong bảng giáo viên đang xem.
        const n = Number(c.req.param('n'));
        if (!Number.isInteger(n) || n < 1) return apiError(c, 400, 'invalid');
        const file = await openRecording(c.get('db'), c.env.MEDIA, {
          grade: k.grade,
          studentId: student.id,
          attemptId: c.req.param('attemptId') as string,
          unit: n - 1,
          listenerId: actor(c),
        });
        return file ? c.body(file.body, 200, { 'Content-Type': 'audio/wav' }) : apiError(c, 404, 'not_found');
      }),
  });
}
