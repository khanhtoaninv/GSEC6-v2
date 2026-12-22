// Route báo cáo Lesson và Unit (Spec 10.3): bản học sinh theo mã báo cáo, bản đầy đủ cho giáo viên của lớp.
import { parseCode } from '@gsec/codes';
import { ReportApi } from '@gsec/content';
import type { Hono } from 'hono';
import { buildReport, studentReport, type ReportPlace } from '../domain/reports';
import type { AppEnv } from '../env';
import { learnerPolicy, teacherPolicy } from '../policy';
import { withMember } from '../policy/classes';
import { apiError } from '../security/errors';
import { defineRoute } from './define';

/** Khối, Unit, Lesson của một mã báo cáo; mã bài hoặc mã sai thì null. */
function placeOf(code: string): ReportPlace | null {
  const r = parseCode(code);
  if (!r.ok || r.value.kind === 'task') return null;
  const { grade, unit } = r.value;
  return { grade, unit, lesson: r.value.kind === 'lessonReport' ? r.value.lesson : undefined };
}

export function reportRoutes(app: Hono<AppEnv>): void {
  defineRoute(app, {
    method: 'get',
    path: '/api/reports/:code',
    policy: learnerPolicy,
    handler: async (c) => {
      const place = placeOf(c.req.param('code') as string);
      if (!place) return apiError(c, 400, 'invalid');
      const r = await buildReport(c.get('db'), c.get('user')?.id as string, place);
      return r ? c.json(ReportApi.Report.parse(studentReport(r))) : apiError(c, 404, 'not_found');
    },
  });

  defineRoute(app, {
    method: 'get',
    path: '/api/classes/:id/students/:studentId/reports/:code',
    policy: teacherPolicy,
    handler: (c) =>
      withMember(c, async (k, student) => {
        const place = placeOf(c.req.param('code') as string);
        if (!place) return apiError(c, 400, 'invalid');
        // Giáo viên chỉ thấy kết quả thuộc khối của lớp (Q2 của GĐ4).
        const r = place.grade === k.grade ? await buildReport(c.get('db'), student.id, place) : null;
        return r ? c.json(ReportApi.Report.parse(r)) : apiError(c, 404, 'not_found');
      }),
  });
}
