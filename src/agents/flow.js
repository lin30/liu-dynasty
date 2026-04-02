import useStore, { PHASES } from '../store/useStore.js';
import { streamChat } from '../api/zhipu.js';
import { SYSTEM_PROMPTS } from './prompts.js';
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

function getLastMessage(agentKey) {
  const msgs = useStore.getState().messages;
  const found = msgs.filter((m) => m.agentKey === agentKey && m.content);
  return found.length > 0 ? found[found.length - 1].content : '';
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

async function runAgent(agentKey, buildMessages, phase) {
  const apiKey = getApiKey();
  const store = useStore.getState();
  store.setPhase(phase);
  store.setActiveAgents([agentKey]);
  store.addMessage(agentKey, '', phase);

  const messages = buildMessages();
  const result = await streamChat(apiKey, messages, (chunk, full) => {
    updateStreamingMessage(agentKey, full, phase);
  });

  useStore.getState().markCompleted(agentKey);
  useStore.getState().saveCurrentSession();
  return result;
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
      await runAgent('zhongshu', () => [
        { role: 'system', content: SYSTEM_PROMPTS.zhongshu + '\n\n注意：门下侍中已打回你上一版方案，请根据审议意见重新起草。' },
        { role: 'user', content: `原始圣旨：${edict}\n\n门下侍中审议意见：\n${menxiaOutput}\n\n请重新起草三个方案。` },
      ], PHASES.ZHONGSHU);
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

    // 先为六部创建空消息
    for (const key of LIUBU_KEYS) {
      useStore.getState().addMessage(key, '', PHASES.LIUBU_PARALLEL);
    }

    const liubuResults = {};
    const results = await Promise.allSettled(
      LIUBU_KEYS.map(async (key) => {
        const messages = buildLiubuMessages(key, liubuTasks[key] || shangshuDecide);
        try {
          const result = await streamChat(apiKey, messages, (chunk, full) => {
            updateStreamingMessage(key, full, PHASES.LIUBU_PARALLEL);
          });
          liubuResults[key] = result;
          useStore.getState().markCompleted(key);
          return { key, status: 'fulfilled', value: result };
        } catch (err) {
          console.error(`${key} failed:`, err);
          updateStreamingMessage(key, `[执行失败: ${err.message}]`, PHASES.LIUBU_PARALLEL);
          useStore.getState().markCompleted(key);
          return { key, status: 'rejected', reason: err };
        }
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
    // 把错误信息显示在聊天区
    useStore.getState().addMessage('error', `朝堂议事中断：${err.message}`, useStore.getState().phase);
    useStore.getState().setPhase(PHASES.DONE);
    useStore.getState().setActiveAgents([]);
  }
}
