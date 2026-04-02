import { useRef, useEffect } from 'react';
import Memorial from './Memorial';
import ParallelView from './ParallelView';
import useStore, { PHASES } from '../store/useStore';

const PARALLEL_PHASES = new Set([
  PHASES.LIUBU_PARALLEL,
  PHASES.DEBATE_PANEL,
  PHASES.EXAM_SCORING,
  PHASES.ROUND_PARALLEL,
  PHASES.BOOK_ROUND1,
  PHASES.BOOK_DISCUSSION,
]);

export default function ChatArea() {
  const messages = useStore((s) => s.messages);
  const phase = useStore((s) => s.phase);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-zinc-600">
        <div className="text-center">
          <div className="text-5xl mb-4">🏛️</div>
          <p className="text-lg">选择模式，在下方输入开始</p>
        </div>
      </div>
    );
  }

  const sequentialMessages = messages.filter((m) => !PARALLEL_PHASES.has(m.phase));
  const hasParallel = messages.some((m) => PARALLEL_PHASES.has(m.phase));

  return (
    <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
      {sequentialMessages.map((msg, i) => (
        <Memorial key={i} agentKey={msg.agentKey} content={msg.content} phase={msg.phase} />
      ))}
      {hasParallel && <ParallelView />}
      <div ref={bottomRef} />
    </div>
  );
}
