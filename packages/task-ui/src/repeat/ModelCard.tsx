// Card "Listen to the model" (Spec 8.4): thanh phát tự do, mỗi đơn vị một mốc; luôn nằm ngay trên card đang làm.
import type { Audio } from '@gsec/content';
import { Card, ListenBar, type Player } from '@gsec/ui';
import { useSimulated } from '../common/player';
import { tx, type Texts } from '../common/text';

export function ModelCard({ audio, player, noun, texts }: { audio: Audio; player: Player; noun: string; texts: Texts }) {
  const simulated = useSimulated(player);
  return (
    <Card title={tx(texts, 'repeat.listenTitle')} aside={simulated ? tx(texts, 'listen.simulated') : undefined} data-testid="model-card">
      <ListenBar player={player} pass="free" segments={audio.segments} labels={{ play: 'Play', stop: 'Stop', seek: tx(texts, 'repeat.listenTitle'), part: (l) => `${noun} ${l}` }} />
      <p className="g-help">{tx(texts, 'repeat.listenHelp', { noun })}</p>
    </Card>
  );
}
