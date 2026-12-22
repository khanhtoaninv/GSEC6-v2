// Card báo cáo Lesson hoặc Unit trong chat (Spec 10.3, 12): tiến độ, điểm mạnh, mã nên làm lại, huy hiệu, chuỗi ngày học.
import { SKILL_NAMES, type Report } from '@gsec/content';
import { Card, Disclosure, Icons } from '@gsec/ui';
import { t } from '../app/chatTexts';
import { badges, cheer, reportTitle, taskResult } from './model';

function Lines({ rows }: { rows: { key: string | number; name: string; value: string; done: boolean }[] }) {
  return (
    <ul className="report__rows">
      {rows.map((x) => (
        <li key={x.key}>
          <span>{x.name}</span>
          <span className={x.done ? 'report__value report__value--done' : 'report__value'}>{x.value}</span>
        </li>
      ))}
    </ul>
  );
}

export function ReportCard({ report: r }: { report: Report }) {
  const say = cheer(r);
  const won = badges(r);
  const name = r.lesson === null ? r.unitName : r.lessonTitle;
  return (
    <Card title={reportTitle(r)} aside={r.code} data-testid="report-card">
      {name && <p className="report__name">{name}</p>}
      <p className="report__big">{t('chat.reportProgress', { done: r.done, total: r.total })}</p>
      <progress className="report__bar" value={r.done} max={r.total} aria-label={t('chat.reportProgress', { done: r.done, total: r.total })} />
      <p className="report__say">{say.text}</p>
      <p className="g-vi" lang="vi">
        {say.vi}
      </p>
      {won.length > 0 && (
        <>
          <h3 className="report__label">{t('chat.reportBadges')}</h3>
          <ul className="report__badges">
            {won.map((b) => (
              <li key={b}>
                <Icons.Award size={16} aria-hidden="true" />
                {b}
              </li>
            ))}
          </ul>
        </>
      )}
      {r.streak > 1 && (
        <p className="report__streak">
          <Icons.Flame size={16} aria-hidden="true" />
          {t('chat.streak', { n: r.streak })}
        </p>
      )}
      {r.strengths.length > 0 && (
        <>
          <h3 className="report__label">{t('chat.reportGood')}</h3>
          <ul className="report__list">
            {r.strengths.map((s) => (
              <li key={s}>{SKILL_NAMES[s].en}</li>
            ))}
          </ul>
        </>
      )}
      {r.review.length > 0 && (
        <>
          <h3 className="report__label">{t('chat.reportReview')}</h3>
          <ul className="report__list">
            {r.review.map((x) => (
              <li key={x.code}>
                {x.code} · {x.title}
              </li>
            ))}
          </ul>
        </>
      )}
      <Disclosure label={t('chat.reportResults')}>
        {r.lesson === null ? (
          <Lines rows={r.lessons.map((l) => ({ key: l.lesson, name: l.title ? `Lesson ${l.lesson} · ${l.title}` : `Lesson ${l.lesson}`, value: `${l.done}/${l.total}`, done: l.complete }))} />
        ) : (
          <Lines rows={r.tasks.map((x) => ({ key: x.code, name: `${x.code} · ${x.title}`, value: taskResult(x), done: x.runs > 0 }))} />
        )}
      </Disclosure>
    </Card>
  );
}

/** Lời mừng khi vừa xong cả Lesson lần đầu (Spec 12): hiệu ứng nhỏ, không che bài. */
export function LessonDone({ lesson, report }: { lesson: number; report: string }) {
  return (
    <div className="lessondone" role="status">
      <span className="lessondone__icon">
        <Icons.Award size={28} aria-hidden="true" />
      </span>
      <div>
        <p className="lessondone__big">
          {t('chat.lessonDone', { lesson })} {t('chat.wellDone')}
        </p>
        <p className="g-vi" lang="vi">
          {t('chat.lessonDoneVi', { lesson, rc: report })}
        </p>
      </div>
    </div>
  );
}
