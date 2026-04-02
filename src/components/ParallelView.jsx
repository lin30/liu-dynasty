import Memorial from './Memorial';
import useStore, { PHASES } from '../store/useStore';

const PARALLEL_PHASE_KEYS = {
  [PHASES.LIUBU_PARALLEL]: ['bingbu', 'libu', 'xingbu', 'hubu', 'gongbu', 'libu2'],
  [PHASES.DEBATE_PANEL]: ['bingbu', 'libu', 'xingbu', 'hubu', 'gongbu', 'libu2'],
  [PHASES.EXAM_SCORING]: ['bingbu', 'libu', 'xingbu', 'hubu', 'gongbu'],
  [PHASES.ROUND_PARALLEL]: ['bingbu', 'libu', 'xingbu', 'hubu', 'gongbu', 'libu2'],
};

export default function ParallelView() {
  const messages = useStore((s) => s.messages);
  const phase = useStore((s) => s.phase);

  const agentKeys = PARALLEL_PHASE_KEYS[phase] || ['bingbu', 'libu', 'xingbu', 'hubu', 'gongbu', 'libu2'];

  const agentMessages = agentKeys.map((key) => {
    const msg = messages.filter((m) => m.agentKey === key && PARALLEL_PHASE_KEYS[phase]?.includes(key));
    return { key, message: msg[msg.length - 1] };
  });

  return (
    <div className="grid grid-cols-2 gap-3">
      {agentMessages.map(({ key, message }) => (
        <Memorial key={key} agentKey={key} content={message?.content || ''} phase={phase} />
      ))}
    </div>
  );
}
