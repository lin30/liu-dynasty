import { useRef, useEffect } from 'react';
import Memorial from './Memorial';
import ParallelView from './ParallelView';
import useStore, { PHASES } from '../store/useStore';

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
          <p className="text-lg">在下方下达圣旨，启动朝堂议事</p>
        </div>
      </div>
    );
  }

  const sequentialMessages = messages.filter((m) => m.phase !== PHASES.LIUBU_PARALLEL);
  const hasParallel = messages.some((m) => m.phase === PHASES.LIUBU_PARALLEL);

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
