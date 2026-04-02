import useStore from '../store/useStore';

const COURT_MEMBERS = [
  { key: 'emperor', name: '皇帝', title: '就是你', icon: '👑', isEmperor: true },
  { key: 'zhongshu', name: '中书令', title: '出方案', icon: '📜' },
  { key: 'menxia', name: '门下侍中', title: '审议挑毛病', icon: '🔍' },
  { key: 'shangshu', name: '尚书令', title: '团队Leader', icon: '🏛️' },
  { key: 'divider', name: '── 六部 ──', title: '', icon: '' },
  { key: 'bingbu', name: '兵部尚书', title: '竞品/市场', icon: '⚔️' },
  { key: 'libu', name: '礼部尚书', title: '品牌/传播', icon: '🎭' },
  { key: 'xingbu', name: '刑部尚书', title: '合规/法务', icon: '⚖️' },
  { key: 'hubu', name: '户部尚书', title: '财务/商业', icon: '💰' },
  { key: 'gongbu', name: '工部尚书', title: '技术架构', icon: '🔨' },
  { key: 'libu2', name: '吏部尚书', title: '人力/组织', icon: '📋' },
];

export default function Sidebar() {
  const activeAgents = useStore((s) => s.activeAgents);
  const completedAgents = useStore((s) => s.completedAgents);

  return (
    <aside className="w-56 border-r border-zinc-800 bg-zinc-950/50 flex flex-col py-4">
      <div className="px-4 mb-3 text-xs text-zinc-500 uppercase tracking-wider font-medium">朝堂人员</div>
      <div className="flex-1 overflow-y-auto">
        {COURT_MEMBERS.map((m) => {
          if (m.key === 'divider') {
            return (
              <div key="divider" className="px-4 py-2 text-xs text-zinc-600 text-center">
                {m.name}
              </div>
            );
          }
          const isActive = activeAgents.includes(m.key);
          const isDone = completedAgents.includes(m.key);
          return (
            <div
              key={m.key}
              className={`flex items-center gap-3 px-4 py-2.5 mx-2 rounded-lg transition-all ${
                isActive
                  ? 'bg-amber-500/10 border border-amber-500/30'
                  : 'border border-transparent'
              } ${isDone ? 'opacity-70' : ''}`}
            >
              <span className={`text-lg ${isActive ? 'animate-pulse' : ''}`}>{m.icon}</span>
              <div className="min-w-0">
                <div className={`text-sm font-medium truncate ${isActive ? 'text-amber-400' : 'text-zinc-300'}`}>
                  {m.name}
                  {isDone && <span className="ml-1.5 text-green-500 text-xs">✓</span>}
                </div>
                <div className="text-xs text-zinc-500 truncate">{m.title}</div>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
