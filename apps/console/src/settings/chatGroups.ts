// Câu Coach chung chia theo màn học sinh gặp (Kế hoạch v2 12.7, D2.7). Thêm câu mới ở `CHAT_TEXTS` thì xếp vào một nhóm; có ca kiểm đủ câu.
import type { CHAT_TEXTS } from '@gsec/content';

type ChatKey = keyof typeof CHAT_TEXTS;

export const CHAT_GROUPS: readonly { id: string; name: string; keys: readonly ChatKey[] }[] = [
  { id: 'hello', name: 'Chào', keys: ['chat.ready', 'chat.hello', 'chat.helloNoName', 'chat.intro', 'chat.introVi', 'chat.placeholder'] },
  {
    id: 'code',
    name: 'Nhập mã',
    keys: ['chat.enterCode', 'chat.notFound', 'chat.notFoundVi', 'chat.reportNotFoundVi', 'chat.which', 'chat.whichChip', 'chat.noEnd', 'chat.noEndVi', 'chat.digits', 'chat.digitsVi', 'chat.fixed', 'chat.fixedVi'],
  },
  {
    id: 'work',
    name: 'Làm bài',
    keys: ['chat.sourceMissing', 'chat.sourceMissingVi', 'chat.restart', 'chat.switch', 'chat.keepGoing', 'chat.startAgain', 'chat.switchBtn', 'chat.resume', 'chat.resumeVi', 'chat.notFinished'],
  },
  {
    id: 'done',
    name: 'Hoàn thành',
    keys: ['chat.doneLine', 'chat.again', 'chat.next', 'chat.unitDone', 'chat.lessonDone', 'chat.wellDone', 'chat.lessonDoneVi', 'chat.seeReport'],
  },
  {
    id: 'report',
    name: 'Báo cáo',
    keys: [
      'chat.reportLesson', 'chat.reportUnit', 'chat.reportProgress', 'chat.reportComplete', 'chat.reportCompleteVi', 'chat.reportGoing', 'chat.reportGoingVi', 'chat.reportNone', 'chat.reportNoneVi',
      'chat.reportGood', 'chat.reportReview', 'chat.reportResults', 'chat.reportNotDone', 'chat.reportAgain', 'chat.reportBadges', 'chat.badgeLesson', 'chat.badgeFirst', 'chat.badgeTasks', 'chat.streak',
    ],
  },
  { id: 'class', name: 'Lớp học', keys: ['chat.invited', 'chat.invitedVi', 'chat.seeInvite', 'chat.classNudge', 'chat.classNudgeVi'] },
  { id: 'trouble', name: 'Báo lỗi', keys: ['chat.offline', 'chat.offlineVi', 'chat.later', 'chat.laterVi', 'chat.limit', 'chat.limitVi'] },
];
