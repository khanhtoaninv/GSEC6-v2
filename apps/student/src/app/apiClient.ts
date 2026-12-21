// Nơi duy nhất của app gọi mạng: chỉ gọi API cùng nguồn `/api/...` (ADR 0001; luật ESLint).
export interface Health {
  ok: boolean;
  env: string;
}

export async function getHealth(signal?: AbortSignal): Promise<Health> {
  const res = await fetch('/api/health', { signal, credentials: 'same-origin' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as Health;
}
