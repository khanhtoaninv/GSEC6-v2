// Chữ trạng thái của một Task Form.
import type { FormRow } from '@gsec/content/private';

export const versionText = (f: Pick<FormRow, 'version' | 'draft' | 'liveVersion'>) =>
  `${f.liveVersion === null ? 'Chưa xuất bản' : `Đang dùng v${f.liveVersion}`}${f.draft ? ` · nháp v${f.version} chưa xuất bản` : ''}`;
