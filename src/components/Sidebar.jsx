import useStore from '../store/useStore';

const COURT_MEMBERS = [
  { key: 'emperor', name: '皇帝', title: '就是你', icon: '👑' },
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
  const sessions = useStore((s) => s.sessions);
  const currentSessionId = useStore((s) => s.currentSessionId);
  const switchSession = useStore((s) => s.switchSession);
  const deleteSession = useStore((s) => s.deleteSession);

  return (
    <aside className="w-56 border-r border-zinc-800 bg-zinc-950/50 flex flex-col">
      {/* 朝堂人员 */}
      <div className="py-4">
        <div className="px-4 mb-3 text-xs text-zinc-500 uppercase tracking-wider font-medium">朝堂人员</div>
        <div className="overflow-y-auto">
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
      </div>

      {/* 圣旨历史记录 */}
      {sessions.length > 0 && (
        <div className="flex-1 border-t border-zinc-800 pt-3 overflow-y-auto">
          <div className="px-4 mb-2 text-xs text-zinc-500 uppercase tracking-wider font-medium">圣旨记录</div>
          {sessions.map((session) => (
            <div
              key={session.id}
              className={`group flex items-start gap-2 px-3 py-2 mx-2 rounded-lg cursor-pointer transition-colors ${
                currentSessionId === session.id
                  ? 'bg-amber-500/10 border border-amber-500/20'
                  : 'hover:bg-zinc-800/50 border border-transparent'
              }`}
              onClick={() => switchSession(session.id)}
            >
              <span className="text-sm mt-0.5 shrink-0">📜</span>
              <div className="min-w-0 flex-1">
                <div className={`text-xs truncate ${currentSessionId === session.id ? 'text-amber-400' : 'text-zinc-400'}`}>
                  {session.title}
                </div>
                <div className="text-[10px] text-zinc-600">
                  {new Date(session.createdAt).toLocaleString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); deleteSession(session.id); }}
                className="opacity-0 group-hover:opacity-100 text-zinc-600 hover:text-red-400 text-xs mt-0.5 shrink-0 transition-opacity"
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
    </aside>
  );
}
