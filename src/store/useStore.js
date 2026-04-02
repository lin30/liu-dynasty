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

const useStore = create((set, get) => ({
  apiKey: localStorage.getItem('liu_api_key') || '',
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

  submitEdict: (text) => set({
    edict: text,
    phase: PHASES.ZHONGSHU,
    messages: [],
    activeAgents: ['zhongshu'],
    completedAgents: [],
    rejectCount: 0,
  }),

  addMessage: (agentKey, content, phase) => set((s) => ({
    messages: [...s.messages, { agentKey, content, phase, timestamp: Date.now() }],
  })),

  setActiveAgents: (agents) => set({ activeAgents: agents }),

  markCompleted: (agentKey) => set((s) => ({
    completedAgents: [...s.completedAgents, agentKey],
    activeAgents: s.activeAgents.filter((a) => a !== agentKey),
  })),

  setPhase: (phase) => set({ phase }),

  incrementReject: () => set((s) => ({ rejectCount: s.rejectCount + 1 })),

  reset: () => set({
    phase: PHASES.IDLE,
    messages: [],
    activeAgents: [],
    completedAgents: [],
    rejectCount: 0,
    edict: '',
  }),
}));

export default useStore;
