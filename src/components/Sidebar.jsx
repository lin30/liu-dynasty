import useStore, { MODES, AGENTS } from '../store/useStore';

const MODE_MEMBERS = {
  [MODES.COURT]: [
    { key: 'emperor', name: '皇帝', title: '就是你', icon: '👑' },
    { key: 'zhongshu', name: '中书令', title: '出方案', icon: '📜' },
    { key: 'menxia', name: '门下侍中', title: '审议挑毛病', icon: '🔍' },
    { key: 'shangshu', name: '尚书令', title: '团队Leader', icon: '🏛️' },
    { key: 'divider', name: '── 六部 ──' },
    { key: 'bingbu', name: '兵部尚书', title: '竞品/市场', icon: '⚔️' },
    { key: 'libu', name: '礼部尚书', title: '品牌/传播', icon: '🎭' },
    { key: 'xingbu', name: '刑部尚书', title: '合规/法务', icon: '⚖️' },
    { key: 'hubu', name: '户部尚书', title: '财务/商业', icon: '💰' },
    { key: 'gongbu', name: '工部尚书', title: '技术架构', icon: '🔨' },
    { key: 'libu2', name: '吏部尚书', title: '人力/组织', icon: '📋' },
  ],
  [MODES.DEBATE]: [
    { key: 'emperor', name: '皇帝', title: '出辩题', icon: '👑' },
    { key: 'debate_pro', name: '正方辩手', title: '支持立场', icon: '🟢' },
    { key: 'debate_con', name: '反方辩手', title: '反对立场', icon: '🔴' },
    { key: 'divider', name: '── 评委团 ──' },
    { key: 'bingbu', name: '兵部尚书', title: '市场视角', icon: '⚔️' },
    { key: 'libu', name: '礼部尚书', title: '人文视角', icon: '🎭' },
    { key: 'xingbu', name: '刑部尚书', title: '伦理视角', icon: '⚖️' },
    { key: 'hubu', name: '户部尚书', title: '利益视角', icon: '💰' },
    { key: 'gongbu', name: '工部尚书', title: '技术视角', icon: '🔨' },
    { key: 'libu2', name: '吏部尚书', title: '人才视角', icon: '📋' },
    { key: 'divider2', name: '── 裁判 ──' },
    { key: 'debate_mod', name: '辩论主持', title: '控场裁决', icon: '🎙️' },
  ],
  [MODES.EXAM]: [
    { key: 'emperor', name: '皇帝', title: '钦定主题', icon: '👑' },
    { key: 'exam_examiner', name: '主考官', title: '出题', icon: '📝' },
    { key: 'exam_candidate', name: '考生', title: '答题', icon: '🎓' },
    { key: 'divider', name: '── 评卷官 ──' },
    { key: 'bingbu', name: '兵部尚书', title: '评洞察力', icon: '⚔️' },
    { key: 'libu', name: '礼部尚书', title: '评逻辑力', icon: '🎭' },
    { key: 'xingbu', name: '刑部尚书', title: '评创造力', icon: '⚖️' },
    { key: 'hubu', name: '户部尚书', title: '评实用性', icon: '💰' },
    { key: 'gongbu', name: '工部尚书', title: '评格局观', icon: '🔨' },
    { key: 'divider2', name: '── 排名官 ──' },
    { key: 'libu2', name: '吏部尚书', title: '综合排名', icon: '📋' },
  ],
  [MODES.ROUND_TABLE]: [
    { key: 'emperor', name: '皇帝', title: '钦定议题', icon: '👑' },
    { key: 'round_mod', name: '圆桌主持', title: '引导讨论', icon: '🪑' },
    { key: 'divider', name: '── 参与者 ──' },
    { key: 'bingbu', name: '兵部尚书', title: '市场视角', icon: '⚔️' },
    { key: 'libu', name: '礼部尚书', title: '人文视角', icon: '🎭' },
    { key: 'xingbu', name: '刑部尚书', title: '伦理视角', icon: '⚖️' },
    { key: 'hubu', name: '户部尚书', title: '利益视角', icon: '💰' },
    { key: 'gongbu', name: '工部尚书', title: '技术视角', icon: '🔨' },
    { key: 'libu2', name: '吏部尚书', title: '人才视角', icon: '📋' },
  ],
  [MODES.BOOK_CLUB]: [
    { key: 'emperor', name: '皇帝', title: '指定书目/提问', icon: '👑' },
    { key: 'book_mod', name: '读书会主持', title: '引导讨论', icon: '📖' },
    { key: 'divider', name: '── 书友 ──' },
    { key: 'bingbu', name: '兵部尚书', title: '行动派', icon: '⚔️' },
    { key: 'libu', name: '礼部尚书', title: '人文派', icon: '🎭' },
    { key: 'xingbu', name: '刑部尚书', title: '逻辑派', icon: '⚖️' },
    { key: 'hubu', name: '户部尚书', title: '务实派', icon: '💰' },
    { key: 'gongbu', name: '工部尚书', title: '创新派', icon: '🔨' },
    { key: 'libu2', name: '吏部尚书', title: '组织派', icon: '📋' },
  ],
};

export default function Sidebar() {
  const mode = useStore((s) => s.mode);
  const activeAgents = useStore((s) => s.activeAgents);
  const completedAgents = useStore((s) => s.completedAgents);
  const sessions = useStore((s) => s.sessions);
  const currentSessionId = useStore((s) => s.currentSessionId);
  const switchSession = useStore((s) => s.switchSession);
  const deleteSession = useStore((s) => s.deleteSession);

  const members = MODE_MEMBERS[mode] || MODE_MEMBERS[MODES.COURT];

  return (
    <aside className="w-56 border-r border-zinc-800 bg-zinc-950/50 flex flex-col">
      <div className="py-4">
        <div className="px-4 mb-3 text-xs text-zinc-500 uppercase tracking-wider font-medium">人员</div>
        <div className="overflow-y-auto">
          {members.map((m) => {
            if (m.key?.startsWith('divider')) {
              return <div key={m.key} className="px-4 py-2 text-xs text-zinc-600 text-center">{m.name}</div>;
            }
            const isActive = activeAgents.includes(m.key);
            const isDone = completedAgents.includes(m.key);
            return (
              <div key={m.key} className={`flex items-center gap-3 px-4 py-2.5 mx-2 rounded-lg transition-all ${isActive ? 'bg-amber-500/10 border border-amber-500/30' : 'border border-transparent'} ${isDone ? 'opacity-70' : ''}`}>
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

      {sessions.length > 0 && (
        <div className="flex-1 border-t border-zinc-800 pt-3 overflow-y-auto">
          <div className="px-4 mb-2 text-xs text-zinc-500 uppercase tracking-wider font-medium">历史记录</div>
          {sessions.map((session) => {
            const sessionMode = session.mode || 'court';
            const modeIcons = { court: '🏛️', debate: '🗣️', exam: '📝', round_table: '🪑', book_club: '📖' };
            return (
              <div key={session.id} className={`group flex items-start gap-2 px-3 py-2 mx-2 rounded-lg cursor-pointer transition-colors ${currentSessionId === session.id ? 'bg-amber-500/10 border border-amber-500/20' : 'hover:bg-zinc-800/50 border border-transparent'}`} onClick={() => switchSession(session.id)}>
                <span className="text-sm mt-0.5 shrink-0">{modeIcons[sessionMode] || '📜'}</span>
                <div className="min-w-0 flex-1">
                  <div className={`text-xs truncate ${currentSessionId === session.id ? 'text-amber-400' : 'text-zinc-400'}`}>{session.title}</div>
                  <div className="text-[10px] text-zinc-600">{new Date(session.createdAt).toLocaleString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</div>
                </div>
                <button onClick={(e) => { e.stopPropagation(); deleteSession(session.id); }} className="opacity-0 group-hover:opacity-100 text-zinc-600 hover:text-red-400 text-xs mt-0.5 shrink-0 transition-opacity">✕</button>
              </div>
            );
          })}
        </div>
      )}
    </aside>
  );
}
