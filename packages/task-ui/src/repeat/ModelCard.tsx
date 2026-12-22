// Card "Listen to the model" (Spec 8.4): thanh phát tự do, mỗi đơn vị một mốc; luôn nằm ngay trên card đang làm.
import type { Audio } from '@gsec/content';
import { Card, ListenBar, type Player } from '@gsec/ui';
import { tx, type Texts } from '../common/text';

export function ModelCard({ audio, player, noun, texts }: { audio: Audio; player: Player; noun: string; texts: Texts }) {
  return (
    <Card title={tx(texts, 'repeat.listenTitle')} aside={player.simulated ? tx(texts, 'listen.simulated') : undefined} data-testid="model-card">
      <ListenBar player={player} pass="free" segments={audio.segments} labels={{ play: 'Play', stop: 'Stop', seek: tx(texts, 'repeat.listenTitle'), part: (l) => `${noun} ${l}` }} />
      <p className="g-help">{tx(texts, 'repeat.listenHelp', { noun })}</p>
    </Card>
  );
}
