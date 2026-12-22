// Lối ra mềm của bài Nói và Mở (Spec 7.1): Move on, Keep my…; nút 44px dưới vùng nhập.
import { Button } from '@gsec/ui';

export function ExitButton({ label, busy, onClick }: { label: string; busy: boolean; onClick: () => void }) {
  return (
    <div className="t-exit">
      <Button surface="phone" tier="main" disabled={busy} onClick={onClick}>
        {label}
      </Button>
    </div>
  );
}
