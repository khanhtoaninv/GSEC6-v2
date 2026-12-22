// Nghe một bản ghi âm (Spec 15): chỉ tải khi bấm, vì mỗi lần tải là một dòng nhật ký nghe.
import { Button } from '@gsec/ui';
import { useEffect, useState } from 'react';
import { ApiError } from '../app/apiClient';
import { errorText } from '../app/ui';

type State = { kind: 'idle' } | { kind: 'busy' } | { kind: 'ready'; url: string } | { kind: 'err'; text: string };

export function RecordingPlayer({ label, load }: { label: string; load: () => Promise<Blob> }) {
  const [s, setS] = useState<State>({ kind: 'idle' });
  const url = s.kind === 'ready' ? s.url : null;
  useEffect(() => {
    if (url === null) return undefined;
    return () => URL.revokeObjectURL(url);
  }, [url]);

  const open = async () => {
    setS({ kind: 'busy' });
    try {
      setS({ kind: 'ready', url: URL.createObjectURL(await load()) });
    } catch (e) {
      setS({ kind: 'err', text: e instanceof ApiError && e.code === 'not_found' ? 'Bản ghi không còn.' : errorText(e) });
    }
  };
  if (url) return <audio className="player" src={url} controls autoPlay aria-label={label} />;
  return (
    <>
      <Button surface="desktop" tier="sm" disabled={s.kind === 'busy'} aria-label={label} onClick={() => void open()}>
        Nghe
      </Button>
      {s.kind === 'err' && (
        <p className="error small" role="status">
          {s.text}
        </p>
      )}
    </>
  );
}
