import useStore, { PHASES } from '../store/useStore';

const STEPS = [
  { key: PHASES.ZHONGSHU, label: '中书省起草', icon: '📜' },
  { key: PHASES.MENXIA, label: '门下省审议', icon: '🔍' },
  { key: PHASES.SHANGSHU_DECIDE, label: '尚书省决策', icon: '🏛️' },
  { key: PHASES.LIUBU_PARALLEL, label: '六部并行', icon: '⚔️' },
  { key: PHASES.SHANGSHU_SUMMARY, label: '汇总PRD', icon: '📋' },
];

export default function ProgressBar() {
  const phase = useStore((s) => s.phase);
  const currentIdx = STEPS.findIndex((s) => s.key === phase);

  return (
    <div className="flex items-center gap-1 px-6 py-3 border-b border-zinc-800 bg-zinc-950/30 overflow-x-auto">
      {STEPS.map((step, i) => {
        const isActive = step.key === phase;
        const isDone = currentIdx > i || phase === PHASES.DONE;
        return (
          <div key={step.key} className="flex items-center gap-1 shrink-0">
            <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-colors ${
              isActive ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40' :
              isDone ? 'bg-green-500/10 text-green-400' :
              'text-zinc-600'
            }`}>
              <span>{isDone ? '✓' : step.icon}</span>
              <span>{step.label}</span>
            </div>
            {i < STEPS.length - 1 && <span className="text-zinc-700 mx-1">→</span>}
          </div>
        );
      })}
    </div>
  );
}
