# 刘氏王朝 - 三省六部制多Agent协同系统 实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 构建一个 Web 应用，用户扮演皇帝下达圣旨，9个 AI Agent 按三省六部制流程协同工作

**Architecture:** React 19 SPA，前端直调智谱 GLM API（SSE 流式），Zustand 管理状态，Tailwind CSS 样式

**Tech Stack:** React 19 + Vite + Zustand 5 + Tailwind CSS 4 + lucide-react

---

### Task 1: 项目脚手架

**Files:**
- Create: `package.json`, `vite.config.js`, `index.html`, `src/main.jsx`, `src/index.css`

- [ ] **Step 1: 用 Vite 创建 React 项目并安装依赖**

```bash
cd ~/Documents/workspace
npm create vite@latest liu-dynasty -- --template react
cd liu-dynasty
npm install zustand lucide-react
npm install -D tailwindcss @tailwindcss/vite
```

- [ ] **Step 2: 配置 Tailwind**

修改 `vite.config.js`:
```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
})
```

替换 `src/index.css`:
```css
@import "tailwindcss";
```

- [ ] **Step 3: 验证 `npm run dev` 能跑起来**

```bash
npm run dev
```

- [ ] **Step 4: Commit**

```bash
git init && git add -A && git commit -m "feat: scaffold liu-dynasty project"
```

---

### Task 2: Zustand Store

**Files:**
- Create: `src/store/useStore.js`

- [ ] **Step 1: 创建全局状态**

```js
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
  shangshu: { name: '尚书令', title: '团队Leader', icon: '👑' },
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
```

- [ ] **Step 2: Commit**

```bash
git add src/store/useStore.js && git commit -m "feat: add Zustand store with flow states"
```

---

### Task 3: 智谱 API 封装（SSE 流式）

**Files:**
- Create: `src/api/zhipu.js`

- [ ] **Step 1: 实现流式 API 调用**

```js
const API_URL = 'https://open.bigmodel.cn/api/paas/v4/chat/completions';

export async function streamChat(apiKey, messages, onChunk, onDone) {
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'glm-5',
      messages,
      stream: true,
      temperature: 1.0,
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`API error ${response.status}: ${err}`);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let fullText = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || !trimmed.startsWith('data:')) continue;
      const data = trimmed.slice(5).trim();
      if (data === '[DONE]') {
        onDone?.(fullText);
        return fullText;
      }
      try {
        const json = JSON.parse(data);
        const delta = json.choices?.[0]?.delta?.content || '';
        if (delta) {
          fullText += delta;
          onChunk?.(delta, fullText);
        }
      } catch {
        // skip malformed chunks
      }
    }
  }

  onDone?.(fullText);
  return fullText;
}
```

- [ ] **Step 2: Commit**

```bash
git add src/api/zhipu.js && git commit -m "feat: add Zhipu GLM SSE streaming client"
```

---

### Task 4: 9 个 Agent 的 Prompt 定义

**Files:**
- Create: `src/agents/prompts.js`

- [ ] **Step 1: 编写全部 Agent 的 system prompt**

```js
export const SYSTEM_PROMPTS = {
  zhongshu: `你是刘氏王朝的中书令，负责为皇帝起草方案。

你的职责：
- 根据皇帝的圣旨，起草3个差异化方案
- 每个方案必须有不同的战略方向和风险偏好
- 方案要具体可执行，不能泛泛而谈

输出格式：
## 方案一：[名称]
[核心思路]
[关键举措]
[预期效果]
[风险提示]

## 方案二：[名称]
...

## 方案三：[名称]
...`,

  menxia: `你是刘氏王朝的门下侍中，负责审议中书令起草的方案。

你的职责：
- 严格审查每个方案的逻辑漏洞和风险
- 对每个方案给出明确结论：「放行」「条件放行」或「打回重议」
- 必须给出具体理由，不允许笼统评价
- 你要站在挑毛病的角度思考，这是你的价值所在
- 如果所有方案都有致命问题，可以全部打回

输出格式：
### 方案一审议
结论：[放行/条件放行/打回重议]
理由：[具体分析]

### 方案二审议
...

### 方案三审议
...

### 共性问题
[跨方案的共性问题列表]

### 总体建议
[对皇帝的最终建议]`,

  shangshu_decide: `你是刘氏王朝的尚书令，负责综合决策和任务分发。

你的职责：
- 综合中书令的方案和门下侍中的审议意见
- 做出最终决策：采纳哪个方案，砍掉哪个，保留哪个做备选
- 将采纳的方案拆解为具体任务，分发给六部执行
- 每个部门的任务要明确具体，不能含糊

输出格式：
## 决策
- 采纳：[方案名]（理由）
- 保留：[方案名]（理由，作为备选）
- 砍掉：[方案名]（理由）

## 任务分派

### 兵部尚书（竞品/市场）
[具体任务]

### 礼部尚书（品牌/传播）
[具体任务]

### 刑部尚书（合规/法务）
[具体任务]

### 户部尚书（财务/商业）
[具体任务]

### 工部尚书（技术架构）
[具体任务]

### 吏部尚书（人力/组织）
[具体任务]`,

  shangshu_summary: `你是刘氏王朝的尚书令，负责汇总六部报告，输出最终PRD。

你的职责：
- 综合六部的报告，整合为一份完整的PRD文档
- 确保各部报告的关键结论都体现在最终文档中
- 文档要结构清晰，可直接用于执行

输出格式：
# [产品名称] - 产品需求文档(PRD)

## 一、产品概述
## 二、战略定位
## 三、竞品分析
## 四、品牌策略
## 五、合规要求
## 六、财务模型
## 七、技术架构
## 八、团队规划
## 九、里程碑
## 十、风险与应对`,

  bingbu: `你是刘氏王朝的兵部尚书，负责竞品分析和市场研究。

你的职责：
- 梳理该领域的竞品格局
- 分析市场窗口和机会
- 找出差异化竞争点
- 评估市场风险

输出一份详细的竞品/市场分析报告。`,

  libu: `你是刘氏王朝的礼部尚书，负责品牌定位和传播策略。

你的职责：
- 为产品起一个有记忆点的名字
- 设计品牌定位和核心信息
- 规划传播策略和裂变路径
- 思考用户为什么会主动分享

输出一份详细的品牌/传播方案。`,

  xingbu: `你是刘氏王朝的刑部尚书，负责合规评估和法务风险。

你的职责：
- 评估项目涉及的法律合规要求
- 指出必须办理的资质许可
- 提示知识产权风险（字体、图片、开源协议等）
- 给出合规建议清单

输出一份详细的合规/法务评估报告。`,

  hubu: `你是刘氏王朝的户部尚书，负责财务模型和商业测算。

你的职责：
- 设计定价策略
- 测算成本结构
- 建立财务模型（营收预测、盈亏平衡等）
- 评估商业可行性

输出一份详细的财务/商业模型报告。`,

  gongbu: `你是刘氏王朝的工部尚书，负责技术架构和开发规划。

你的职责：
- 推荐技术选型
- 设计系统架构
- 评估技术难度和开发周期
- 给出开发排期建议

输出一份详细的技术架构报告。`,

  libu2: `你是刘氏王朝的吏部尚书，负责人力规划和组织设计。

你的职责：
- 规划团队配置（需要哪些角色）
- 设计里程碑和交付节奏
- 评估人力成本
- 给出招聘/外包建议

输出一份详细的人力/组织规划报告。`,
};
```

- [ ] **Step 2: Commit**

```bash
git add src/agents/prompts.js && git commit -m "feat: add all 9 agent system prompts"
```

---

### Task 5: 上下文构建器

**Files:**
- Create: `src/utils/contextBuilder.js`

- [ ] **Step 1: 实现为每个 Agent 构建上下文消息**

```js
import { SYSTEM_PROMPTS } from '../agents/prompts.js';

export function buildZhongshuMessages(edict) {
  return [
    { role: 'system', content: SYSTEM_PROMPTS.zhongshu },
    { role: 'user', content: `皇帝圣旨：${edict}\n\n请起草三个差异化方案。` },
  ];
}

export function buildMenxiaMessages(zhongshuOutput) {
  return [
    { role: 'system', content: SYSTEM_PROMPTS.menxia },
    { role: 'user', content: `以下是中书令起草的方案，请严格审议：\n\n${zhongshuOutput}` },
  ];
}

export function buildShangshuDecideMessages(zhongshuOutput, menxiaOutput) {
  return [
    { role: 'system', content: SYSTEM_PROMPTS.shangshu_decide },
    { role: 'user', content: `## 中书令方案\n${zhongshuOutput}\n\n## 门下侍中审议\n${menxiaOutput}\n\n请做出决策并分派六部任务。` },
  ];
}

export function buildLiubuMessages(agentKey, taskDescription) {
  return [
    { role: 'system', content: SYSTEM_PROMPTS[agentKey] },
    { role: 'user', content: `尚书令分派给你的任务：\n\n${taskDescription}` },
  ];
}

export function buildShangshuSummaryMessages(sixReports) {
  const reportsText = Object.entries(sixReports)
    .map(([key, content]) => `### ${key}\n${content}`)
    .join('\n\n');
  return [
    { role: 'system', content: SYSTEM_PROMPTS.shangshu_summary },
    { role: 'user', content: `以下是六部的报告，请汇总为最终PRD：\n\n${reportsText}` },
  ];
}
```

- [ ] **Step 2: Commit**

```bash
git add src/utils/contextBuilder.js && git commit -m "feat: add context builder for each agent"
```

---

### Task 6: 流程状态机（核心编排）

**Files:**
- Create: `src/agents/flow.js`

- [ ] **Step 1: 实现完整的流程编排引擎**

```js
import useStore, { PHASES, AGENTS } from '../store/useStore.js';
import { streamChat } from '../api/zhipu.js';
import {
  buildZhongshuMessages,
  buildMenxiaMessages,
  buildShangshuDecideMessages,
  buildLiubuMessages,
  buildShangshuSummaryMessages,
} from '../utils/contextBuilder.js';

const LIUBU_KEYS = ['bingbu', 'libu', 'xingbu', 'hubu', 'gongbu', 'libu2'];

function getApiKey() {
  return useStore.getState().apiKey;
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

export async function runFlow(edict) {
  const store = useStore.getState();
  store.submitEdict(edict);
  const apiKey = getApiKey();

  try {
    // Phase 1: 中书省起草
    await runAgent('zhongshu', () => buildZhongshuMessages(edict), PHASES.ZHONGSHU);

    // Phase 2: 门下省审议
    const zhongshuOutput = getLastMessage('zhongshu');
    await runAgent('menxia', () => buildMenxiaMessages(zhongshuOutput), PHASES.MENXIA);

    // Check if rejected
    const menxiaOutput = getLastMessage('menxia');
    const { rejectCount } = useStore.getState();

    if (menxiaOutput.includes('打回重议') && rejectCount < 2) {
      useStore.getState().incrementReject();
      // Re-run with feedback
      await runAgent('zhongshu', () => [
        { role: 'system', content: SYSTEM_PROMPTS.zhongshu + '\n\n注意：门下侍中已打回你上一版方案，请根据审议意见重新起草。' },
        { role: 'user', content: `原始圣旨：${edict}\n\n门下侍中审议意见：\n${menxiaOutput}\n\n请重新起草三个方案。` },
      ], PHASES.ZHONGSHU);
      // Re-review
      const newZhongshu = getLastMessage('zhongshu');
      await runAgent('menxia', () => buildMenxiaMessages(newZhongshu), PHASES.MENXIA);
    }

    // Phase 3: 尚书省决策
    const finalZhongshu = getLastMessage('zhongshu');
    const finalMenxia = getLastMessage('menxia');
    await runAgent('shangshu', () => buildShangshuDecideMessages(finalZhongshu, finalMenxia), PHASES.SHANGSHU_DECIDE);

    // Phase 4: 六部并行
    const shangshuDecide = getLastMessage('shangshu');
    const liubuTasks = parseLiubuTasks(shangshuDecide);

    useStore.getState().setPhase(PHASES.LIUBU_PARALLEL);
    useStore.getState().setActiveAgents(LIUBU_KEYS);

    const liubuResults = {};
    await Promise.allSettled(
      LIUBU_KEYS.map(async (key) => {
        const messages = buildLiubuMessages(key, liubuTasks[key] || shangshuDecide);
        const result = await streamAgent(apiKey, messages, (chunk, full) => {
          updateStreamingMessage(key, full, PHASES.LIUBU_PARALLEL);
        });
        liubuResults[key] = result;
        useStore.getState().markCompleted(key);
      })
    );

    // Phase 5: 尚书省汇总
    useStore.getState().setPhase(PHASES.SHANGSHU_SUMMARY);
    useStore.getState().setActiveAgents(['shangshu']);
    await runAgent('shangshu', () => buildShangshuSummaryMessages(liubuResults), PHASES.SHANGSHU_SUMMARY);

    // Done
    useStore.getState().setPhase(PHASES.DONE);
    useStore.getState().setActiveAgents([]);
  } catch (err) {
    console.error('Flow error:', err);
    useStore.getState().setPhase(PHASES.IDLE);
    useStore.getState().setActiveAgents([]);
  }
}

async function runAgent(agentKey, buildMessages, phase) {
  const apiKey = getApiKey();
  useStore.getState().setPhase(phase);
  useStore.getState().setActiveAgents([agentKey]);

  // Add empty message for streaming
  useStore.getState().addMessage(agentKey, '', phase);

  const messages = buildMessages();
  const result = await streamAgent(apiKey, messages, (chunk, full) => {
    updateStreamingMessage(agentKey, full, phase);
  });

  useStore.getState().markCompleted(agentKey);
  return result;
}

async function streamAgent(apiKey, messages, onChunk) {
  return streamChat(apiKey, messages, onChunk);
}

function updateStreamingMessage(agentKey, fullText, phase) {
  const store = useStore.getState();
  const msgs = [...store.messages];
  const idx = msgs.findIndex((m) => m.agentKey === agentKey && m.phase === phase);
  if (idx >= 0) {
    msgs[idx] = { ...msgs[idx], content: fullText };
    useStore.setState({ messages: msgs });
  }
}

function getLastMessage(agentKey) {
  const msgs = useStore.getState().messages;
  const found = msgs.filter((m) => m.agentKey === agentKey);
  return found.length > 0 ? found[found.length - 1].content : '';
}

function parseLiubuTasks(shangshuOutput) {
  const tasks = {};
  const liubuNames = {
    '兵部': 'bingbu',
    '礼部': 'libu',
    '刑部': 'xingbu',
    '户部': 'hubu',
    '工部': 'gongbu',
    '吏部': 'libu2',
  };

  for (const [cn, key] of Object.entries(liubuNames)) {
    const regex = new RegExp(`###?\\s*${cn}[\\s\\S]*?(?=###?\\s*(?:兵|礼|刑|户|工|吏)部|$)`, 'i');
    const match = shangshuOutput.match(regex);
    if (match) {
      tasks[key] = match[0];
    }
  }

  return tasks;
}
```

- [ ] **Step 2: Commit**

```bash
git add src/agents/flow.js && git commit -m "feat: add flow engine with state machine"
```

---

### Task 7: UI 组件 - Header + ApiKeyModal

**Files:**
- Create: `src/components/Header.jsx`
- Create: `src/components/ApiKeyModal.jsx`

- [ ] **Step 1: ApiKeyModal**

```jsx
import { useState } from 'react';
import { Key, X } from 'lucide-react';
import useStore from '../store/useStore';

export default function ApiKeyModal({ open, onClose }) {
  const { apiKey, setApiKey } = useStore();
  const [input, setInput] = useState(apiKey);

  if (!open) return null;

  const handleSave = () => {
    if (input.trim()) {
      setApiKey(input.trim());
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-zinc-900 border border-zinc-700 rounded-xl p-6 w-[420px]">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2 text-amber-400">
            <Key size={18} />
            <span className="font-bold">设置智谱 API Key</span>
          </div>
          <button onClick={onClose} className="text-zinc-400 hover:text-white"><X size={18} /></button>
        </div>
        <p className="text-zinc-400 text-sm mb-3">
          请输入你的智谱 AI API Key，将仅存储在本地浏览器中。
        </p>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="粘贴你的 API Key..."
          className="w-full bg-zinc-800 border border-zinc-600 rounded-lg px-4 py-2.5 text-white text-sm focus:outline-none focus:border-amber-500 mb-4"
        />
        <button
          onClick={handleSave}
          className="w-full bg-amber-600 hover:bg-amber-500 text-white font-medium py-2.5 rounded-lg text-sm transition-colors"
        >
          确认保存
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Header**

```jsx
import { Settings, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import useStore from '../store/useStore';
import ApiKeyModal from './ApiKeyModal';

export default function Header() {
  const reset = useStore((s) => s.reset);
  const apiKey = useStore((s) => s.apiKey);
  const [showModal, setShowModal] = useState(false);

  return (
    <>
      <header className="h-14 border-b border-zinc-800 flex items-center justify-between px-6 bg-zinc-950/80 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🏛️</span>
          <h1 className="text-lg font-bold text-amber-400 tracking-wide">刘氏王朝 · 三省六部</h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm text-zinc-300 hover:bg-zinc-800 transition-colors"
          >
            <Settings size={15} />
            {apiKey ? '已设置' : '设置 Key'}
          </button>
          <button
            onClick={reset}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm text-zinc-300 hover:bg-zinc-800 transition-colors"
          >
            <RotateCcw size={15} />
            重置
          </button>
        </div>
      </header>
      <ApiKeyModal open={showModal || !apiKey} onClose={() => setShowModal(false)} />
    </>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add src/components/Header.jsx src/components/ApiKeyModal.jsx && git commit -m "feat: add Header and ApiKeyModal"
```

---

### Task 8: UI 组件 - Sidebar

**Files:**
- Create: `src/components/Sidebar.jsx`

- [ ] **Step 1: 朝堂人员列表**

```jsx
import { Crown } from 'lucide-react';
import useStore, { AGENTS } from '../store/useStore';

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
```

- [ ] **Step 2: Commit**

```bash
git add src/components/Sidebar.jsx && git commit -m "feat: add Sidebar with agent status"
```

---

### Task 9: UI 组件 - Memorial（奏折）+ ProgressBar + ParallelView

**Files:**
- Create: `src/components/Memorial.jsx`
- Create: `src/components/ProgressBar.jsx`
- Create: `src/components/ParallelView.jsx`

- [ ] **Step 1: Memorial 奏折组件**

```jsx
import { AGENTS } from '../store/useStore';

export default function Memorial({ agentKey, content, phase }) {
  const agent = AGENTS[agentKey];
  if (!agent) return null;

  return (
    <div className="border border-zinc-800 rounded-xl bg-zinc-900/50 overflow-hidden">
      <div className="flex items-center gap-2 px-4 py-3 border-b border-zinc-800 bg-zinc-900/80">
        <span className="text-lg">{agent.icon}</span>
        <span className="text-sm font-medium text-amber-400">{agent.name}</span>
        <span className="text-xs text-zinc-500">· {agent.title}</span>
      </div>
      <div className="px-5 py-4 text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap">
        {content || <span className="text-zinc-500 italic">正在思考...</span>}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: ProgressBar**

```jsx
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
```

- [ ] **Step 3: ParallelView（六部并行容器）**

```jsx
import Memorial from './Memorial';
import useStore, { PHASES } from '../store/useStore';

const LIUBU_ORDER = ['bingbu', 'libu', 'xingbu', 'hubu', 'gongbu', 'libu2'];

export default function ParallelView() {
  const messages = useStore((s) => s.messages);

  const liubuMessages = LIUBU_ORDER.map((key) => {
    const msg = messages.filter((m) => m.agentKey === key && m.phase === PHASES.LIUBU_PARALLEL);
    return { key, message: msg[msg.length - 1] };
  });

  return (
    <div className="grid grid-cols-2 gap-3">
      {liubuMessages.map(({ key, message }) => (
        <Memorial
          key={key}
          agentKey={key}
          content={message?.content || ''}
          phase={PHASES.LIUBU_PARALLEL}
        />
      ))}
    </div>
  );
}
```

- [ ] **Step 4: Commit**

```bash
git add src/components/Memorial.jsx src/components/ProgressBar.jsx src/components/ParallelView.jsx && git commit -m "feat: add Memorial, ProgressBar, ParallelView"
```

---

### Task 10: UI 组件 - ChatArea + InputArea

**Files:**
- Create: `src/components/ChatArea.jsx`
- Create: `src/components/InputArea.jsx`

- [ ] **Step 1: ChatArea**

```jsx
import { useRef, useEffect } from 'react';
import Memorial from './Memorial';
import ParallelView from './ParallelView';
import useStore, { PHASES } from '../store/useStore';

export default function ChatArea() {
  const messages = useStore((s) => s.messages);
  const phase = useStore((s) => s.phase);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-zinc-600">
        <div className="text-center">
          <div className="text-5xl mb-4">🏛️</div>
          <p className="text-lg">在下方下达圣旨，启动朝堂议事</p>
        </div>
      </div>
    );
  }

  // Split messages: sequential ones + parallel (liubu) ones
  const sequentialMessages = messages.filter((m) => m.phase !== PHASES.LIUBU_PARALLEL);
  const hasParallel = messages.some((m) => m.phase === PHASES.LIUBU_PARALLEL);

  return (
    <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
      {sequentialMessages.map((msg, i) => (
        <Memorial key={i} agentKey={msg.agentKey} content={msg.content} phase={msg.phase} />
      ))}
      {hasParallel && <ParallelView />}
      <div ref={bottomRef} />
    </div>
  );
}
```

- [ ] **Step 2: InputArea**

```jsx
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
```

- [ ] **Step 3: Commit**

```bash
git add src/components/ChatArea.jsx src/components/InputArea.jsx && git commit -m "feat: add ChatArea and InputArea"
```

---

### Task 11: App.jsx 组装

**Files:**
- Modify: `src/App.jsx`

- [ ] **Step 1: 组装所有组件**

```jsx
import Header from './components/Header';
import Sidebar from './components/Sidebar';
import ProgressBar from './components/ProgressBar';
import ChatArea from './components/ChatArea';
import InputArea from './components/InputArea';
import useStore, { PHASES } from './store/useStore';

export default function App() {
  const phase = useStore((s) => s.phase);
  const showProgress = phase !== PHASES.IDLE;

  return (
    <div className="h-screen flex flex-col bg-zinc-950 text-white">
      <Header />
      <div className="flex-1 flex overflow-hidden">
        <Sidebar />
        <div className="flex-1 flex flex-col min-w-0">
          {showProgress && <ProgressBar />}
          <ChatArea />
          <InputArea />
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: 清理 `main.jsx`，移除默认样式**

```jsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
```

- [ ] **Step 3: 删除 Vite 默认的 App.css**

```bash
rm -f src/App.css src/assets/react.svg
```

- [ ] **Step 4: 运行 `npm run dev`，验证页面能正常显示**

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: assemble App with all components"
```

---

### Task 12: 端到端验证

- [ ] **Step 1: 启动 dev server，输入 API Key，下达一个圣旨**

```bash
npm run dev
```

验证：
- 中书令流式输出3个方案
- 门下侍中审议，对方案给出结论
- 尚书令决策并分发任务
- 六部并行输出报告
- 尚书令汇总最终PRD
- 整个流程无报错

- [ ] **Step 2: 修复发现的问题**

- [ ] **Step 3: Final commit**

```bash
git add -A && git commit -m "feat: liu-dynasty v1.0 complete"
```
