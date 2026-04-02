import Memorial from './Memorial';
import useStore, { PHASES } from '../store/useStore';

const PARALLEL_PHASE_KEYS = {
  [PHASES.LIUBU_PARALLEL]: ['bingbu', 'libu', 'xingbu', 'hubu', 'gongbu', 'libu2'],
  [PHASES.DEBATE_PANEL]: ['bingbu', 'libu', 'xingbu', 'hubu', 'gongbu', 'libu2'],
  [PHASES.EXAM_SCORING]: ['bingbu', 'libu', 'xingbu', 'hubu', 'gongbu'],
  [PHASES.ROUND_PARALLEL]: ['bingbu', 'libu', 'xingbu', 'hubu', 'gongbu', 'libu2'],
  [PHASES.BOOK_ROUND1]: ['bingbu', 'libu', 'xingbu', 'hubu', 'gongbu', 'libu2'],
  [PHASES.BOOK_DISCUSSION]: ['bingbu', 'libu', 'xingbu', 'hubu', 'gongbu', 'libu2'],
};

export default function ParallelView() {
  const messages = useStore((s) => s.messages);

  // 从消息推断并行阶段 —— 取最后一个匹配（最新阶段），不是第一个
  const parallelPhasesInMessages = messages
    .filter((m) => PARALLEL_PHASE_KEYS[m.phase])
    .map((m) => m.phase);
  const parallelPhase = parallelPhasesInMessages[parallelPhasesInMessages.length - 1];
  const agentKeys = PARALLEL_PHASE_KEYS[parallelPhase] || ['bingbu', 'libu', 'xingbu', 'hubu', 'gongbu', 'libu2'];

  const agentMessages = agentKeys.map((key) => {
    const msg = messages.filter((m) => m.agentKey === key && m.phase === parallelPhase);
    return { key, message: msg[msg.length - 1] };
  });

  return (
    <div className="grid grid-cols-2 gap-3">
      {agentMessages.map(({ key, message }) => (
        <Memorial key={key} agentKey={key} content={message?.content || ''} phase={parallelPhase} />
      ))}
    </div>
  );
}
