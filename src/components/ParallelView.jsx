import Memorial from './Memorial';
import useStore, { PHASES } from '../store/useStore';

const LIUBU_ORDER = ['bingbu', 'libu', 'xingbu', 'hubu', 'gongbu', 'libu2'];

export default function ParallelView() {
  const messages = useStore((s) => s.messages);

  const liubuMessages = LIUBU_ORDER.map((key) => {
    const msg = messages.filter((m) => m.agentKey === key && m.phase === PHASES.LIUBU_PARALLEL);
    return { key, message: msg[msg.length - 1] };
  });

  return (
    <div className="grid grid-cols-2 gap-3">
      {liubuMessages.map(({ key, message }) => (
        <Memorial
          key={key}
          agentKey={key}
          content={message?.content || ''}
          phase={PHASES.LIUBU_PARALLEL}
        />
      ))}
    </div>
  );
}
