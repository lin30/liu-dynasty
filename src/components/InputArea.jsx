import { useState } from 'react';
import { Send } from 'lucide-react';
import useStore, { PHASES, MODES } from '../store/useStore';
import { runFlow, continueBookDiscussion } from '../agents/flow';

const MODE_EXAMPLES = {
  [MODES.COURT]: [
    '为朕的一人公司做一个AI写作工具',
    '制定一个DTC咖啡品牌的上市方案',
    '设计一个面向程序员的健康管理App',
  ],
  [MODES.DEBATE]: [
    '虚无主义和存在主义之争',
    'AI会不会取代人类的工作',
    '人性本善还是本恶',
  ],
  [MODES.EXAM]: [
    '治国理政之道',
    '人工智能的伦理边界',
    '未来教育的方向',
  ],
  [MODES.ROUND_TABLE]: [
    '如何应对AI带来的社会变革',
    '人类应该在2050年前实现什么目标',
    '完美的城市应该是什么样的',
  ],
  [MODES.BOOK_CLUB]: [
    '《人类简史》',
    '《三体》',
    '《苏东坡传》',
  ],
};

const MODE_PLACEHOLDERS = {
  [MODES.COURT]: '在此下达圣旨...',
  [MODES.DEBATE]: '在此输入辩题...',
  [MODES.EXAM]: '在此输入考试主题...',
  [MODES.ROUND_TABLE]: '在此输入议题...',
  [MODES.BOOK_CLUB]: '在此输入书名...',
};

const MODE_BUSY = {
  [MODES.COURT]: '朝堂议事中...',
  [MODES.DEBATE]: '辩论进行中...',
  [MODES.EXAM]: '科举考试中...',
  [MODES.ROUND_TABLE]: '圆桌会议中...',
  [MODES.BOOK_CLUB]: '读书会进行中...',
};

export default function InputArea() {
  const [input, setInput] = useState('');
  const phase = useStore((s) => s.phase);
  const mode = useStore((s) => s.mode);
  const isDiscussing = useStore((s) => s.isDiscussing);
  const isIdle = phase === PHASES.IDLE || phase === PHASES.DONE || isDiscussing;

  const examples = MODE_EXAMPLES[mode] || MODE_EXAMPLES[MODES.COURT];
  const placeholder = isDiscussing
    ? '向书友们提问，或输入"结束讨论"来结束...'
    : (isIdle ? (MODE_PLACEHOLDERS[mode] || '在此输入...') : (MODE_BUSY[mode] || '进行中...'));

  const handleSubmit = () => {
    const text = input.trim();
    if (!text || !isIdle) return;
    setInput('');

    if (isDiscussing) {
      continueBookDiscussion(text);
    } else {
      runFlow(text);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="border-t border-zinc-800 px-6 py-4 bg-zinc-950/50">
      {isIdle && !isDiscussing && (
        <div className="flex gap-2 mb-3 overflow-x-auto pb-1">
          {examples.map((ex) => (
            <button key={ex} onClick={() => setInput(ex)} className="shrink-0 px-3 py-1.5 rounded-lg bg-zinc-800 text-zinc-400 text-xs hover:bg-zinc-700 hover:text-zinc-300 transition-colors">
              {ex}
            </button>
          ))}
        </div>
      )}
      <div className="flex gap-3">
        <textarea value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={handleKeyDown} disabled={!isIdle} placeholder={placeholder} rows={1} className="flex-1 bg-zinc-800 border border-zinc-700 rounded-xl px-4 py-3 text-white text-sm resize-none focus:outline-none focus:border-amber-500 disabled:opacity-50 disabled:cursor-not-allowed" />
        <button onClick={handleSubmit} disabled={!isIdle || !input.trim()} className="px-5 py-3 bg-amber-600 hover:bg-amber-500 disabled:bg-zinc-700 disabled:text-zinc-500 text-white rounded-xl transition-colors">
          <Send size={18} />
        </button>
      </div>
    </div>
  );
}
