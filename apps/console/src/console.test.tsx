// @vitest-environment happy-dom
import type { Me } from '@gsec/content';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { accountTags, matches } from './accounts/Accounts';
import { phoneOk } from './accounts/ProfileFields';
import type { TaskRow } from '@gsec/content/private';
import { ApiError, type Account, type Api } from './app/apiClient';
import { App } from './app/App';
import { Crash } from './app/Crash';
import { answer, choose } from './app/testing';
import { UI, errorText, fill, tempPassword } from './app/ui';
import { changeErrorText, loginErrorText } from './session/Auth';

afterEach(() => {
  cleanup();
  history.replaceState(null, '', '/');
});

const admin: Me = { id: 'a1', username: 'quantri', role: 'admin', displayName: null, mustChangePassword: false, totpRequired: false };
const acc = (over: Partial<Account>): Account => ({
  id: 's1',
  role: 'student',
  username: 'an',
  email: null,
  status: 'active',
  mustChangePassword: true,
  totpEnabled: false,
  fullName: 'Nguyễn An',
  phoneEnd: null,
  zaloConsentAt: null,
  recordingConsentAt: null,
  createdAt: 0,
  ...over,
});
const task = (over: Partial<TaskRow>): TaskRow => ({
  id: 't1',
  code: '60113',
  title: 'School things',
  formId: 'choose.matrix',
  status: 'published',
  archived: false,
  optional: false,
  version: 1,
  draft: false,
  provisional: true,
  needsReview: false,
  issues: [],
  ...over,
});

function fakeApi(over: Partial<Api> = {}): Api {
  return {
    me: vi.fn().mockResolvedValue(admin),
    login: vi.fn().mockResolvedValue(admin),
    logout: vi.fn().mockResolvedValue({ ok: true }),
    changePassword: vi.fn().mockResolvedValue(admin),
    totpSetup: vi.fn().mockResolvedValue({ secret: 'JBSWY3DPEHPK3PXP', uri: 'otpauth://totp/GSEC%3Aquantri' }),
    totpEnable: vi.fn().mockResolvedValue({ ok: true }),
    accounts: vi.fn().mockResolvedValue({ accounts: [acc({}), acc({ id: 'a1', role: 'admin', username: 'quantri', fullName: null, totpEnabled: true, mustChangePassword: false })] }),
    createAccount: vi.fn().mockResolvedValue({ id: 'n1' }),
    updateProfile: vi.fn().mockResolvedValue({ ok: true }),
    classes: vi.fn().mockResolvedValue({ classes: [] }),
    resetPassword: vi.fn().mockResolvedValue({ ok: true }),
    setStatus: vi.fn().mockResolvedValue({ ok: true }),
    tasks: vi.fn().mockResolvedValue({ tasks: [task({}), task({ id: 't2', code: '60115', status: 'draft', issues: [{ level: 'error', path: 'body', message: 'Thiếu câu mẫu' }] })], units: [], lessons: [] }),
    publish: vi.fn().mockResolvedValue({ ok: true }),
    unpublish: vi.fn().mockResolvedValue({ ok: true }),
    ...over,
  } as Api;
}

describe('chữ và lỗi', () => {
  it('câu báo lỗi theo mã lỗi API', () => {
    expect(errorText(new ApiError(0, 'offline'))).toMatch(/kết nối/);
    expect(errorText(new ApiError(409, 'conflict', { issues: ['a', 'b'] }))).toBe('Chưa xuất bản được: a; b');
    expect(errorText(new ApiError(409, 'conflict'))).toMatch(/trùng/);
    expect(errorText(new ApiError(400, 'weak_password'))).toMatch(/quá ngắn/);
    expect(errorText(new ApiError(400, 'invalid'))).toMatch(/hợp lệ/);
    expect(errorText(new ApiError(403, 'forbidden'))).toMatch(/quyền/);
    expect(errorText(new Error('x'))).toMatch(/lỗi/);
    expect(loginErrorText(new ApiError(401, 'invalid_login'))).toMatch(/chưa đúng/);
    expect(loginErrorText(new ApiError(401, 'invalid_totp'))).toMatch(/Mã xác thực/);
    expect(loginErrorText(new ApiError(429, 'rate_limited', { retryAfterMs: 120_000 }))).toMatch(/2 phút/);
    expect(changeErrorText(new ApiError(401, 'invalid_login'))).toMatch(/tạm chưa đúng/);
    expect(changeErrorText(new ApiError(429, 'rate_limited', { retryAfterMs: 120_000 }))).toMatch(/2 phút/);
    expect(changeErrorText(new ApiError(400, 'weak_password', { problems: ['same'] }))).toMatch(/khác/);
    expect(changeErrorText(new ApiError(400, 'weak_password', { problems: ['common'] }))).toMatch(/12 ký tự/);
    expect(tempPassword(16)).toMatch(/^[a-hj-km-np-z2-9]{16}$/);
    expect(fill('{x}', {})).toBe('{x}');
  });
  it('câu giải thích đầu trang ngắn, không quá 90 ký tự', () => {
    for (const [k, text] of Object.entries(UI.lead)) expect(text.length, k).toBeLessThanOrEqual(90);
  });
});

describe('màn báo lỗi', () => {
  it('báo lỗi và cho tải lại trang', () => {
    const onReload = vi.fn();
    render(<Crash onReload={onReload} />);
    expect(screen.getByRole('alert').textContent).toMatch(/Console gặp lỗi/);
    fireEvent.click(screen.getByRole('button', { name: 'Tải lại trang' }));
    expect(onReload).toHaveBeenCalledOnce();
  });
});

describe('đăng nhập Admin', () => {
  it('đòi mã TOTP khi tài khoản đã bật; học sinh bị chặn', async () => {
    const login = vi
      .fn()
      .mockRejectedValueOnce(new ApiError(401, 'totp_required'))
      .mockRejectedValueOnce(new ApiError(401, 'invalid_totp'))
      .mockResolvedValueOnce({ ...admin, role: 'student' })
      .mockResolvedValueOnce(admin);
    const api = fakeApi({ me: vi.fn().mockRejectedValue(new ApiError(401, 'unauthenticated')), login });
    render(<App api={api} />);
    await screen.findByRole('heading', { name: 'Đăng nhập' });
    fireEvent.change(screen.getByLabelText('Tên đăng nhập hoặc email'), { target: { value: 'quantri' } });
    fireEvent.change(screen.getByLabelText('Mật khẩu'), { target: { value: 'mat-khau-dai-123' } });
    fireEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));
    const code = await screen.findByLabelText('Mã xác thực 6 số');
    fireEvent.change(code, { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));
    await screen.findByText(/Mã xác thực chưa đúng/);
    expect(login).toHaveBeenLastCalledWith('quantri', 'mat-khau-dai-123', '123456');
    fireEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));
    await screen.findByText(/app học sinh/);
    fireEvent.click(screen.getByRole('button', { name: 'Đăng nhập' }));
    await screen.findByRole('heading', { name: 'Tài khoản (2)' });
  });

  it('mật khẩu tạm → đổi mật khẩu → bật TOTP → công cụ', async () => {
    const api = fakeApi({
      me: vi.fn().mockResolvedValue({ ...admin, mustChangePassword: true }),
      changePassword: vi.fn().mockRejectedValueOnce(new ApiError(401, 'invalid_login')).mockResolvedValue({ ...admin, totpRequired: true }),
      totpEnable: vi.fn().mockRejectedValueOnce(new ApiError(400, 'invalid_totp')).mockResolvedValue({ ok: true }),
    });
    render(<App api={api} />);
    await screen.findByRole('heading', { name: 'Đổi mật khẩu' });
    fireEvent.change(screen.getByLabelText('Mật khẩu tạm'), { target: { value: 'tam' } });
    fireEvent.change(screen.getByLabelText('Mật khẩu mới (ít nhất 12 ký tự)'), { target: { value: 'ngan' } });
    fireEvent.change(screen.getByLabelText('Nhập lại mật khẩu mới'), { target: { value: 'ngan2' } });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu mật khẩu' }));
    await screen.findByText(/chưa khớp/);
    fireEvent.change(screen.getByLabelText('Nhập lại mật khẩu mới'), { target: { value: 'ngan' } });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu mật khẩu' }));
    await screen.findByText(/cần ít nhất 12/);
    for (const l of ['Mật khẩu mới (ít nhất 12 ký tự)', 'Nhập lại mật khẩu mới']) fireEvent.change(screen.getByLabelText(l), { target: { value: 'mat-khau-moi-dai' } });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu mật khẩu' }));
    await screen.findByText(/tạm chưa đúng/);
    fireEvent.click(screen.getByRole('button', { name: 'Lưu mật khẩu' }));
    await screen.findByRole('heading', { name: 'Bật xác thực hai bước' });
    fireEvent.click(screen.getByRole('button', { name: 'Lấy khóa thiết lập' }));
    expect(await screen.findByText('JBSW Y3DP EHPK 3PXP')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Mã xác thực 6 số'), { target: { value: '654321' } });
    fireEvent.click(screen.getByRole('button', { name: 'Bật xác thực' }));
    await screen.findByText(/Kiểm tra giờ/);
    fireEvent.click(screen.getByRole('button', { name: 'Bật xác thực' }));
    await screen.findByRole('heading', { name: 'Tài khoản (2)' });
  });

  it('giáo viên vào thẳng Lớp của tôi, không có công cụ Admin; đăng xuất', async () => {
    const api = fakeApi({ me: vi.fn().mockResolvedValue({ ...admin, role: 'teacher' }) });
    render(<App api={api} />);
    await screen.findByRole('heading', { name: 'Lớp của tôi' });
    expect(screen.queryByRole('button', { name: 'Kho Task' })).toBeNull();
    expect(api.accounts).not.toHaveBeenCalled();
    choose(/^Người dùng/, 'Đăng xuất');
    await screen.findByRole('heading', { name: 'Đăng nhập' });
  });

  it('phiên học sinh (cookie dev dùng chung cổng) không vào console', async () => {
    render(<App api={fakeApi({ me: vi.fn().mockResolvedValue({ ...admin, role: 'student' }) })} />);
    await screen.findByRole('heading', { name: 'Đăng nhập' });
  });
});

describe('tài khoản', () => {
  it('tạo học sinh hiện mật khẩu tạm một lần; đặt lại; khóa có xác nhận; không tự khóa mình', async () => {
    const api = fakeApi({ createAccount: vi.fn().mockRejectedValueOnce(new ApiError(409, 'conflict')).mockResolvedValue({ id: 'n1' }) });
    render(<App api={api} />);
    await screen.findByText('Nguyễn An');
    fireEvent.click(screen.getByRole('button', { name: '+ Tài khoản' }));
    fireEvent.change(screen.getByLabelText('Tên đăng nhập'), { target: { value: 'binh' } });
    fireEvent.change(screen.getByLabelText('Họ tên học sinh'), { target: { value: 'Trần Bình' } });
    fireEvent.click(screen.getByRole('button', { name: 'Tạo với mật khẩu tạm' }));
    await screen.findByText(/trùng/);
    fireEvent.click(screen.getByRole('button', { name: 'Tạo với mật khẩu tạm' }));
    await screen.findByRole('dialog', { name: 'Đã tạo "binh"' });
    expect((screen.getByLabelText('Mật khẩu tạm') as HTMLInputElement).value).toMatch(/^[a-z2-9]{10}$/);
    expect(api.createAccount).toHaveBeenLastCalledWith(expect.objectContaining({ role: 'student', username: 'binh', fullName: 'Trần Bình' }));
    await answer('Đã chép, đóng');
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: '+ Tài khoản' }));
    fireEvent.change(screen.getByLabelText('Vai trò'), { target: { value: 'teacher' } });
    expect(screen.queryByLabelText('Họ tên học sinh')).toBeNull();
    await answer('Đóng');
    choose('Thao tác khác với an', 'Đặt lại mật khẩu');
    await answer('Đặt lại mật khẩu');
    await screen.findByRole('dialog', { name: 'Mật khẩu tạm mới của "an"' });
    await answer('Đã chép, đóng');
    fireEvent.click(screen.getByRole('button', { name: 'Thao tác khác với quantri' }));
    expect(screen.getAllByRole('menuitem').map((x) => x.textContent)).toEqual(['Đặt lại mật khẩu']);
    fireEvent.keyDown(screen.getByRole('menuitem'), { key: 'Escape' });
    choose('Thao tác khác với an', 'Khóa');
    await answer('Giữ nguyên');
    expect(api.setStatus).not.toHaveBeenCalled();
    choose('Thao tác khác với an', 'Khóa');
    await answer('Khóa tài khoản');
    await screen.findByText('Đã khóa "an".');
    expect(api.setStatus).toHaveBeenCalledWith('s1', 'disabled');
  });
});

describe('hồ sơ và tìm tài khoản', () => {
  it('tìm không cần dấu, lọc theo vai trò', () => {
    const a = acc({ fullName: 'Đỗ Văn Ân' });
    expect(matches(a, 'do van an', '')).toBe(true);
    expect(matches(a, 'AN', 'student')).toBe(true);
    expect(matches(a, '', 'teacher')).toBe(false);
    expect(matches(a, 'binh', '')).toBe(false);
    expect(['0912345678', '+84 912 345 678', '091-234-5678'].every(phoneOk)).toBe(true);
    expect(phoneOk('12345')).toBe(false);
  });
  it('chỉ nêu trạng thái khác bình thường', () => {
    expect(accountTags(acc({ mustChangePassword: false }))).toEqual([]);
    expect(accountTags(acc({ status: 'disabled' }))).toEqual(['Đã khóa', 'Mật khẩu tạm']);
    expect(accountTags(acc({ role: 'admin', mustChangePassword: false }))).toEqual(['Chưa bật xác thực hai bước']);
  });
  it('không khớp thì cho xóa bộ lọc; tải lỗi thì cho thử lại', async () => {
    const accounts = vi.fn().mockRejectedValueOnce(new ApiError(0, 'offline')).mockResolvedValue({ accounts: [acc({})] });
    render(<App api={fakeApi({ accounts })} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Thử lại' }));
    await screen.findByText('Nguyễn An');
    fireEvent.change(screen.getByLabelText('Tìm theo tên'), { target: { value: 'zzz' } });
    expect(location.hash).not.toContain('zzz');
    fireEvent.click(screen.getByRole('button', { name: 'Xóa bộ lọc' }));
    expect(screen.getByText('Nguyễn An')).toBeTruthy();
  });

  it('sửa hồ sơ: số cũ chỉ hiện 3 số cuối, để trống là giữ, đánh dấu Xóa là xóa', async () => {
    const api = fakeApi({ accounts: vi.fn().mockResolvedValue({ accounts: [acc({ phoneEnd: '678', zaloConsentAt: 5 })] }) });
    render(<App api={api} />);
    await screen.findByText('…678 · Zalo');
    const edit = () => fireEvent.click(screen.getByRole('button', { name: 'Sửa hồ sơ an' }));
    edit();
    const form = within(await screen.findByRole('form', { name: 'Hồ sơ an' }));
    expect(form.getByPlaceholderText('Đang lưu: …678')).toBeTruthy();
    fireEvent.change(form.getByLabelText('Họ tên'), { target: { value: 'Nguyễn Văn An' } });
    fireEvent.click(form.getByLabelText('Phụ huynh đồng ý lưu ghi âm'));
    fireEvent.click(form.getByRole('button', { name: 'Lưu hồ sơ' }));
    await screen.findByText('Đã lưu hồ sơ "an".');
    expect(api.updateProfile).toHaveBeenLastCalledWith('s1', { fullName: 'Nguyễn Văn An', zaloConsent: true, recordingConsent: true });
    edit();
    fireEvent.click(await screen.findByLabelText('Xóa số đang lưu'));
    fireEvent.click(screen.getByRole('button', { name: 'Lưu hồ sơ' }));
    await waitFor(() => expect(api.updateProfile).toHaveBeenLastCalledWith('s1', { fullName: 'Nguyễn An', parentPhone: null, zaloConsent: true, recordingConsent: false }));
  });

  it('tạo học sinh kèm số phụ huynh và đồng ý; số sai thì nút khóa', async () => {
    const api = fakeApi();
    render(<App api={api} />);
    await screen.findByText('Nguyễn An');
    fireEvent.click(screen.getByRole('button', { name: '+ Tài khoản' }));
    fireEvent.change(screen.getByLabelText('Tên đăng nhập'), { target: { value: 'chi' } });
    // Chưa có số thì chưa hỏi đồng ý nhận tin Zalo.
    expect(screen.queryByLabelText('Phụ huynh đồng ý nhận tin Zalo')).toBeNull();
    fireEvent.change(screen.getByLabelText('Số điện thoại phụ huynh'), { target: { value: '123' } });
    const button = screen.getByRole('button', { name: 'Tạo với mật khẩu tạm' }) as HTMLButtonElement;
    expect(button.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText('Số điện thoại phụ huynh'), { target: { value: '0912345678' } });
    fireEvent.click(screen.getByLabelText('Phụ huynh đồng ý nhận tin Zalo'));
    fireEvent.click(button);
    await screen.findByRole('dialog', { name: 'Đã tạo "chi"' });
    expect(api.createAccount).toHaveBeenLastCalledWith(expect.objectContaining({ parentPhone: '0912345678', zaloConsent: true, recordingConsent: false }));
  });
});

describe('Kho Task', () => {
  it('xuất bản bài nháp, gỡ xuất bản có xác nhận, xem lỗi kiểm, báo lỗi khi bị chặn', async () => {
    const api = fakeApi({ publish: vi.fn().mockRejectedValueOnce(new ApiError(409, 'conflict', { issues: ['Thiếu câu mẫu'] })).mockResolvedValue({ ok: true }) });
    render(<App api={api} />);
    fireEvent.click(await screen.findByRole('button', { name: 'Kho Task' }));
    await screen.findByText('Kho Task (2 bài, 1 đã xuất bản)');
    fireEvent.click(screen.getByRole('button', { name: '1 lỗi' }));
    expect(screen.getByText('Thiếu câu mẫu')).toBeTruthy();
    choose('Thao tác khác với 60115', 'Xuất bản');
    await screen.findByText('60115: Chưa xuất bản được: Thiếu câu mẫu');
    choose('Thao tác khác với 60115', 'Xuất bản');
    await screen.findByText('60115: đã xuất bản.');
    choose('Thao tác khác với 60113', 'Gỡ xuất bản');
    await answer('Gỡ xuất bản');
    await waitFor(() => expect(api.unpublish).toHaveBeenCalledWith('t1'));
  });
});
