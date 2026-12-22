// Chữ giao diện cố định của app học sinh ngoài chữ Coach và chữ Task Form (màn đăng nhập, đổi mật khẩu).
export const UI = {
  appName: 'GSEC Coach',
  login: {
    title: 'Sign in',
    titleVi: 'Đăng nhập',
    user: 'Username or email',
    password: 'Password',
    show: 'Show password',
    hide: 'Hide password',
    submit: 'Sign in',
    busy: 'Signing in…',
    wrong: 'Wrong username or password.',
    wrongVi: 'Tên đăng nhập hoặc mật khẩu chưa đúng.',
    locked: 'Too many tries. Try again in {min} minutes.',
    lockedVi: 'Em nhập sai nhiều lần. Đợi {min} phút rồi thử lại.',
    staff: 'This app is for students. Teachers and Admins use the Console.',
    forgot: 'Forgot your password? Ask your teacher or the school Admin to reset it.',
  },
  change: {
    title: 'New password',
    lead: 'Please choose your own password before you start.',
    leadVi: 'Em đặt mật khẩu riêng trước khi bắt đầu học.',
    current: 'Temporary password',
    next: 'New password',
    again: 'New password again',
    rule: 'At least 8 characters.',
    ruleVi: 'Ít nhất 8 ký tự.',
    submit: 'Save password',
    busy: 'Saving…',
    short: 'Your new password needs at least 8 characters.',
    same: 'Choose a password that is different from the temporary one.',
    mismatch: 'The two new passwords are not the same.',
    wrong: 'The temporary password is not right.',
  },
  error: 'Something went wrong. Try again.',
  offline: 'Could not connect. Check your internet and try again.',
  menu: { logout: 'Sign out', keypad: 'Enter code', send: 'Send' },
};

export function fill(s: string, vars: Record<string, string | number>): string {
  return s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}
