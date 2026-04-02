import useStore, { PHASES, MODES } from '../store/useStore';

const MODE_STEPS = {
  [MODES.COURT]: [
    { key: PHASES.ZHONGSHU, label: '中书省起草', icon: '📜' },
    { key: PHASES.MENXIA, label: '门下省审议', icon: '🔍' },
    { key: PHASES.SHANGSHU_DECIDE, label: '尚书省决策', icon: '🏛️' },
    { key: PHASES.LIUBU_PARALLEL, label: '六部并行', icon: '⚔️' },
    { key: PHASES.SHANGSHU_SUMMARY, label: '汇总PRD', icon: '📋' },
  ],
  [MODES.DEBATE]: [
    { key: PHASES.DEBATE_PRO, label: '正方立论', icon: '🟢' },
    { key: PHASES.DEBATE_CON, label: '反方驳论', icon: '🔴' },
    { key: PHASES.DEBATE_PRO2, label: '正方再驳', icon: '🟢' },
    { key: PHASES.DEBATE_CON2, label: '反方再驳', icon: '🔴' },
    { key: PHASES.DEBATE_PANEL, label: '六方评议', icon: '⚔️' },
    { key: PHASES.DEBATE_VOTE, label: '裁决', icon: '🎙️' },
  ],
  [MODES.EXAM]: [
    { key: PHASES.EXAM_QUESTION, label: '主考出题', icon: '📝' },
    { key: PHASES.EXAM_ANSWER, label: '考生答卷', icon: '🎓' },
    { key: PHASES.EXAM_SCORING, label: '五官评卷', icon: '⚔️' },
    { key: PHASES.EXAM_RANK, label: '金榜发布', icon: '📋' },
  ],
  [MODES.ROUND_TABLE]: [
    { key: PHASES.ROUND_OPEN, label: '主持开场', icon: '🪑' },
    { key: PHASES.ROUND_PARALLEL, label: '六方发言', icon: '⚔️' },
    { key: PHASES.ROUND_VOTE, label: '投票共识', icon: '🗳️' },
  ],
  [MODES.BOOK_CLUB]: [
    { key: PHASES.BOOK_OPEN, label: '主持开场', icon: '📖' },
    { key: PHASES.BOOK_ROUND1, label: '首轮心得', icon: '📚' },
    { key: PHASES.BOOK_DISCUSSION, label: '自由讨论', icon: '💬' },
  ],
};

export default function ProgressBar() {
  const phase = useStore((s) => s.phase);
  const mode = useStore((s) => s.mode);
  const steps = MODE_STEPS[mode] || MODE_STEPS[MODES.COURT];
  const currentIdx = steps.findIndex((s) => s.key === phase);

  return (
    <div className="flex items-center gap-1 px-6 py-3 border-b border-zinc-800 bg-zinc-950/30 overflow-x-auto">
      {steps.map((step, i) => {
        const isActive = step.key === phase;
        const isDone = currentIdx > i || phase === PHASES.DONE;
        return (
          <div key={step.key} className="flex items-center gap-1 shrink-0">
            <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-colors ${isActive ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40' : isDone ? 'bg-green-500/10 text-green-400' : 'text-zinc-600'}`}>
              <span>{isDone ? '✓' : step.icon}</span>
              <span>{step.label}</span>
            </div>
            {i < steps.length - 1 && <span className="text-zinc-700 mx-1">→</span>}
          </div>
        );
      })}
    </div>
  );
}
