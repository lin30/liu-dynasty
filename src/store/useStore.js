import { create } from 'zustand';

export const PHASES = {
  IDLE: 'idle',
  ZHONGSHU: 'zhongshu',
  MENXIA: 'menxia',
  SHANGSHU_DECIDE: 'shangshu_decide',
  LIUBU_PARALLEL: 'liubu_parallel',
  SHANGSHU_SUMMARY: 'shangshu_summary',
  DONE: 'done',
};

export const AGENTS = {
  emperor: { name: '皇帝', title: '圣旨', icon: '👑' },
  error: { name: '系统', title: '错误', icon: '⚠️' },
  zhongshu: { name: '中书令', title: '出方案', icon: '📜' },
  menxia: { name: '门下侍中', title: '审议挑毛病', icon: '🔍' },
  shangshu: { name: '尚书令', title: '团队Leader', icon: '🏛️' },
  bingbu: { name: '兵部尚书', title: '竞品/市场', icon: '⚔️' },
  libu: { name: '礼部尚书', title: '品牌/传播', icon: '🎭' },
  xingbu: { name: '刑部尚书', title: '合规/法务', icon: '⚖️' },
  hubu: { name: '户部尚书', title: '财务/商业', icon: '💰' },
  gongbu: { name: '工部尚书', title: '技术架构', icon: '🔨' },
  libu2: { name: '吏部尚书', title: '人力/组织', icon: '📋' },
};

// 从 localStorage 加载会话列表
function loadSessions() {
  try {
    const raw = localStorage.getItem('liu_sessions');
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}

function saveSessions(sessions) {
  localStorage.setItem('liu_sessions', JSON.stringify(sessions));
}

const useStore = create((set, get) => ({
  apiKey: localStorage.getItem('liu_api_key') || '',

  // 多会话支持
  sessions: loadSessions(),
  currentSessionId: null,

  // 当前会话状态
  phase: PHASES.IDLE,
  messages: [],
  activeAgents: [],
  completedAgents: [],
  rejectCount: 0,
  edict: '',

  setApiKey: (key) => {
    localStorage.setItem('liu_api_key', key);
    set({ apiKey: key });
  },

  // 创建新会话
  createSession: (edictText) => {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const session = {
      id,
      title: edictText.slice(0, 30),
      edict: edictText,
      createdAt: Date.now(),
    };
    const sessions = [session, ...get().sessions];
    saveSessions(sessions);
    set({
      sessions,
      currentSessionId: id,
      phase: PHASES.ZHONGSHU,
      edict: edictText,
      messages: [{ agentKey: 'emperor', content: edictText, phase: PHASES.IDLE, timestamp: Date.now() }],
      activeAgents: ['zhongshu'],
      completedAgents: [],
      rejectCount: 0,
    });
    return id;
  },

  // 切换到已有会话
  switchSession: (sessionId) => {
    const sessions = get().sessions;
    const session = sessions.find((s) => s.id === sessionId);
    if (!session) return;

    // 先保存当前会话
    get().saveCurrentSession();

    // 加载目标会话的状态
    set({
      currentSessionId: sessionId,
      phase: session.phase || PHASES.IDLE,
      messages: session.messages || [],
      activeAgents: session.activeAgents || [],
      completedAgents: session.completedAgents || [],
      rejectCount: session.rejectCount || 0,
      edict: session.edict || '',
    });
  },

  // 删除会话
  deleteSession: (sessionId) => {
    let sessions = get().sessions.filter((s) => s.id !== sessionId);
    saveSessions(sessions);
    if (get().currentSessionId === sessionId) {
      set({ sessions, currentSessionId: null, phase: PHASES.IDLE, messages: [], activeAgents: [], completedAgents: [], rejectCount: 0, edict: '' });
    } else {
      set({ sessions });
    }
  },

  // 保存当前会话到 localStorage
  saveCurrentSession: () => {
    const { currentSessionId, sessions, phase, messages, activeAgents, completedAgents, rejectCount, edict } = get();
    if (!currentSessionId) return;
    const updated = sessions.map((s) =>
      s.id === currentSessionId
        ? { ...s, phase, messages, activeAgents, completedAgents, rejectCount, edict, updatedAt: Date.now() }
        : s
    );
    saveSessions(updated);
    set({ sessions: updated });
  },

  submitEdict: (text) => {
    const id = get().createSession(text);
    return id;
  },

  addMessage: (agentKey, content, phase) => set((s) => {
    const msgs = [...s.messages, { agentKey, content, phase, timestamp: Date.now() }];
    return { messages: msgs };
  }),

  setActiveAgents: (agents) => set({ activeAgents: agents }),

  markCompleted: (agentKey) => set((s) => ({
    completedAgents: [...s.completedAgents, agentKey],
    activeAgents: s.activeAgents.filter((a) => a !== agentKey),
  })),

  setPhase: (phase) => set({ phase }),

  incrementReject: () => set((s) => ({ rejectCount: s.rejectCount + 1 })),

  reset: () => {
    get().saveCurrentSession();
    set({
      phase: PHASES.IDLE,
      messages: [],
      activeAgents: [],
      completedAgents: [],
      rejectCount: 0,
      edict: '',
      currentSessionId: null,
    });
  },
}));

export default useStore;
