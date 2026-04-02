import { create } from 'zustand';

export const PHASES = {
  IDLE: 'idle',
  ZHONGSHU: 'zhongshu',
  MENXIA: 'menxia',
  SHANGSHU_DECIDE: 'shangshu_decide',
  LIUBU_PARALLEL: 'liubu_parallel',
  SHANGSHU_SUMMARY: 'shangshu_summary',
  DONE: 'done',

  // 辩论模式
  DEBATE_PRO: 'debate_pro',
  DEBATE_CON: 'debate_con',
  DEBATE_PRO2: 'debate_pro2',
  DEBATE_CON2: 'debate_con2',
  DEBATE_PANEL: 'debate_panel',
  DEBATE_VOTE: 'debate_vote',
  DEBATE_SUMMARY: 'debate_summary',

  // 科举模式
  EXAM_QUESTION: 'exam_question',
  EXAM_ANSWER: 'exam_answer',
  EXAM_SCORING: 'exam_scoring',
  EXAM_RANK: 'exam_rank',
  EXAM_SUMMARY: 'exam_summary',

  // 圆桌模式
  ROUND_OPEN: 'round_open',
  ROUND_PARALLEL: 'round_parallel',
  ROUND_CROSS: 'round_cross',
  ROUND_VOTE: 'round_vote',
  ROUND_SUMMARY: 'round_summary',

  // 读书会模式
  BOOK_OPEN: 'book_open',
  BOOK_ROUND1: 'book_round1',
  BOOK_DISCUSSION: 'book_discussion',
};

export const MODES = {
  COURT: 'court',
  DEBATE: 'debate',
  EXAM: 'exam',
  ROUND_TABLE: 'round_table',
  BOOK_CLUB: 'book_club',
};

export const MODE_LABELS = {
  court: '朝堂议事',
  debate: '辩论赛',
  exam: '科举考试',
  round_table: '圆桌会议',
  book_club: '读书会',
};

export const MODE_ICONS = {
  court: '🏛️',
  debate: '🗣️',
  exam: '📝',
  round_table: '🪑',
  book_club: '📖',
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
  debate_pro: { name: '正方辩手', title: '支持立场', icon: '🟢' },
  debate_con: { name: '反方辩手', title: '反对立场', icon: '🔴' },
  debate_mod: { name: '辩论主持', title: '控场裁决', icon: '🎙️' },
  exam_examiner: { name: '主考官', title: '出题评卷', icon: '📝' },
  exam_candidate: { name: '考生', title: '答题应对', icon: '🎓' },
  round_mod: { name: '圆桌主持', title: '引导讨论', icon: '🪑' },
  book_mod: { name: '读书会主持', title: '引导讨论', icon: '📖' },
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
  mode: MODES.COURT,
  discussionRound: 0,       // 当前讨论轮次
  isDiscussing: false,       // 是否在自由讨论阶段

  setApiKey: (key) => {
    localStorage.setItem('liu_api_key', key);
    set({ apiKey: key });
  },

  setMode: (mode) => {
    get().saveCurrentSession();
    set({ mode, phase: PHASES.IDLE, messages: [], activeAgents: [], completedAgents: [], currentSessionId: null, isDiscussing: false, discussionRound: 0 });
  },

  // 创建新会话
  createSession: (edictText) => {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const session = {
      id,
      title: edictText.slice(0, 30),
      edict: edictText,
      mode: get().mode,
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
      mode: session.mode || MODES.COURT,
      isDiscussing: session.isDiscussing || false,
      discussionRound: session.discussionRound || 0,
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
    const { currentSessionId, sessions, phase, messages, activeAgents, completedAgents, rejectCount, edict, mode, isDiscussing, discussionRound } = get();
    if (!currentSessionId) return;
    const updated = sessions.map((s) =>
      s.id === currentSessionId
        ? { ...s, phase, messages, activeAgents, completedAgents, rejectCount, edict, mode, isDiscussing, discussionRound, updatedAt: Date.now() }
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

  enterDiscussion: () => set({ isDiscussing: true, phase: PHASES.BOOK_DISCUSSION }),
  exitDiscussion: () => set({ isDiscussing: false, phase: PHASES.DONE }),
  incrementRound: () => set((s) => ({ discussionRound: s.discussionRound + 1 })),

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
      discussionRound: 0,
      isDiscussing: false,
    });
  },
}));

export default useStore;
