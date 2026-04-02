import { useState } from 'react';
import { Send } from 'lucide-react';
import useStore, { PHASES } from '../store/useStore';
import { runFlow } from '../agents/flow';

const EXAMPLES = [
  '为朕的一人公司做一个AI写作工具',
  '制定一个DTC咖啡品牌的上市方案',
  '设计一个面向程序员的健康管理App',
];

export default function InputArea() {
  const [input, setInput] = useState('');
  const phase = useStore((s) => s.phase);
  const isIdle = phase === PHASES.IDLE || phase === PHASES.DONE;

  const handleSubmit = () => {
    const text = input.trim();
    if (!text || !isIdle) return;
    setInput('');
    runFlow(text);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="border-t border-zinc-800 px-6 py-4 bg-zinc-950/50">
      {isIdle && (
        <div className="flex gap-2 mb-3 overflow-x-auto pb-1">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              onClick={() => setInput(ex)}
              className="shrink-0 px-3 py-1.5 rounded-lg bg-zinc-800 text-zinc-400 text-xs hover:bg-zinc-700 hover:text-zinc-300 transition-colors"
            >
              {ex}
            </button>
          ))}
        </div>
      )}
      <div className="flex gap-3">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={!isIdle}
          placeholder={isIdle ? '在此下达圣旨...' : '朝堂议事中...'}
          rows={1}
          className="flex-1 bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-3 text-white text-sm resize-none focus:outline-none focus:border-amber-500 disabled:opacity-50 disabled:cursor-not-allowed"
        />
        <button
          onClick={handleSubmit}
          disabled={!isIdle || !input.trim()}
          className="px-5 py-3 bg-amber-600 hover:bg-amber-500 disabled:bg-zinc-700 disabled:text-zinc-500 text-white rounded-xl transition-colors"
        >
          <Send size={18} />
        </button>
      </div>
    </div>
  );
}
