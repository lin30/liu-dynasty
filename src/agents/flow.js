import useStore, { PHASES, MODES, AGENTS } from '../store/useStore.js';
import { streamChat } from '../api/zhipu.js';
import { SYSTEM_PROMPTS } from './prompts.js';
import {
  buildZhongshuMessages,
  buildMenxiaMessages,
  buildShangshuDecideMessages,
  buildLiubuMessages,
  buildShangshuSummaryMessages,
  buildDebateProMessages,
  buildDebateConMessages,
  buildDebatePanelMessages,
  buildDebateVoteMessages,
  buildExamQuestionMessages,
  buildExamAnswerMessages,
  buildExamScorerMessages,
  buildExamRankMessages,
  buildRoundOpenMessages,
  buildRoundParallelMessages,
  buildRoundVoteMessages,
  buildBookOpenMessages,
  buildBookRound1Messages,
  buildBookDiscussionMessages,
} from '../utils/contextBuilder.js';

const LIUBU_KEYS = ['bingbu', 'libu', 'xingbu', 'hubu', 'gongbu', 'libu2'];
const DEBATE_PANEL_KEYS = ['bingbu', 'libu', 'xingbu', 'hubu', 'gongbu', 'libu2'];
const EXAM_SCORER_KEYS = ['bingbu', 'libu', 'xingbu', 'hubu', 'gongbu']; // 5个评卷官
const ROUND_KEYS = ['bingbu', 'libu', 'xingbu', 'hubu', 'gongbu', 'libu2'];
const BOOK_KEYS = ['bingbu', 'libu', 'xingbu', 'hubu', 'gongbu', 'libu2'];

// 并发锁：防止多个 flow 同时运行
let flowRunning = false;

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
  // 用 findLastIndex 更新最后一条匹配的消息（支持同一 agent 多轮同名 phase）
  let idx = -1;
  for (let i = msgs.length - 1; i >= 0; i--) {
    if (msgs[i].agentKey === agentKey && msgs[i].phase === phase) {
      idx = i;
      break;
    }
  }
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

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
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

// ===== 朝堂议事（原始模式） =====
async function runCourtFlow(edict) {
  // 并发锁检查
  if (flowRunning) {
    console.warn('已有朝堂议事在进行中，请等待完成');
    return;
  }
  flowRunning = true;

  const store = useStore.getState();
  store.submitEdict(edict);
  const apiKey = getApiKey();

  try {
    // Phase 1: 中书省起草
    await runAgent('zhongshu', () => buildZhongshuMessages(edict), PHASES.ZHONGSHU);
    await sleep(1000); // 间隔1s，避免速率限制

    // Phase 2: 门下省审议
    const zhongshuOutput = getLastMessage('zhongshu');
    await runAgent('menxia', () => buildMenxiaMessages(zhongshuOutput), PHASES.MENXIA);
    await sleep(1000);

    // Check if rejected
    const menxiaOutput = getLastMessage('menxia');
    const { rejectCount } = useStore.getState();

    if (menxiaOutput.includes('打回重议') && rejectCount < 2) {
      useStore.getState().incrementReject();
      await runAgent('zhongshu', () => [
        { role: 'system', content: SYSTEM_PROMPTS.zhongshu + '\n\n注意：门下侍中已打回你上一版方案，请根据审议意见重新起草。' },
        { role: 'user', content: `原始圣旨：${edict}\n\n门下侍中审议意见：\n${menxiaOutput}\n\n请重新起草三个方案。` },
      ], PHASES.ZHONGSHU);
      await sleep(1000);
      const newZhongshu = getLastMessage('zhongshu');
      await runAgent('menxia', () => buildMenxiaMessages(newZhongshu), PHASES.MENXIA);
      await sleep(1000);
    }

    // Phase 3: 尚书省决策
    const finalZhongshu = getLastMessage('zhongshu');
    const finalMenxia = getLastMessage('menxia');
    await runAgent('shangshu', () => buildShangshuDecideMessages(finalZhongshu, finalMenxia), PHASES.SHANGSHU_DECIDE);
    await sleep(1500); // 六部启动前多等一下

    // Phase 4: 六部并行（错峰启动，每个间隔2s）
    const shangshuDecide = getLastMessage('shangshu');
    const liubuTasks = parseLiubuTasks(shangshuDecide);

    useStore.getState().setPhase(PHASES.LIUBU_PARALLEL);
    useStore.getState().setActiveAgents(LIUBU_KEYS);

    // 先为六部创建空消息
    for (const key of LIUBU_KEYS) {
      useStore.getState().addMessage(key, '', PHASES.LIUBU_PARALLEL);
    }

    const liubuResults = {};
    await Promise.allSettled(
      LIUBU_KEYS.map(async (key, index) => {
        // 错峰启动：每个部间隔2秒，避免同时打API
        await sleep(index * 2000);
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

    useStore.getState().saveCurrentSession();

    // Phase 5: 尚书省汇总
    await sleep(2000); // 六部完成后等待一下
    useStore.getState().setPhase(PHASES.SHANGSHU_SUMMARY);
    useStore.getState().setActiveAgents(['shangshu']);
    await runAgent('shangshu', () => buildShangshuSummaryMessages(liubuResults), PHASES.SHANGSHU_SUMMARY);

    // Done
    useStore.getState().setPhase(PHASES.DONE);
    useStore.getState().setActiveAgents([]);
  } catch (err) {
    console.error('Flow error:', err);
    useStore.getState().addMessage('error', `朝堂议事中断：${err.message}`, useStore.getState().phase);
    useStore.getState().setPhase(PHASES.DONE);
    useStore.getState().setActiveAgents([]);
  } finally {
    flowRunning = false;
    useStore.getState().saveCurrentSession();
  }
}

// ===== 辩论模式 =====
async function runDebateFlow(edict) {
  if (flowRunning) return;
  flowRunning = true;
  useStore.getState().submitEdict(edict);
  const apiKey = getApiKey();

  try {
    // Phase 1: 正方立论
    await runAgent('debate_pro', () => buildDebateProMessages(edict), PHASES.DEBATE_PRO);
    await sleep(1000);

    // Phase 2: 反方驳论
    const proText = getLastMessage('debate_pro');
    await runAgent('debate_con', () => buildDebateConMessages(edict, proText), PHASES.DEBATE_CON);
    await sleep(1000);

    // Phase 3: 正方再驳
    const conText = getLastMessage('debate_con');
    await runAgent('debate_pro', () => buildDebateProMessages(edict, conText), PHASES.DEBATE_PRO2);
    await sleep(1000);

    // Phase 4: 反方再驳
    const pro2Text = getLastMessage('debate_pro');
    // 注意：getLastMessage 获取最后一次，此时有两次 debate_pro 消息，取最后一条
    await runAgent('debate_con', () => buildDebateConMessages(edict, pro2Text), PHASES.DEBATE_CON2);
    await sleep(1500);

    // Phase 5: 六方评议（并行）
    const con2Text = getLastMessage('debate_con');
    const debateCtx = `正方立论：${proText}\n\n反方驳论：${conText}\n\n正方再驳：${pro2Text}\n\n反方再驳：${con2Text}`;

    useStore.getState().setPhase(PHASES.DEBATE_PANEL);
    useStore.getState().setActiveAgents(DEBATE_PANEL_KEYS);
    for (const key of DEBATE_PANEL_KEYS) {
      useStore.getState().addMessage(key, '', PHASES.DEBATE_PANEL);
    }

    const panelResults = {};
    await Promise.allSettled(
      DEBATE_PANEL_KEYS.map(async (key, index) => {
        await sleep(index * 2000);
        const messages = buildDebatePanelMessages(key, debateCtx);
        try {
          const result = await streamChat(apiKey, messages, (chunk, full) => {
            updateStreamingMessage(key, full, PHASES.DEBATE_PANEL);
          });
          panelResults[key] = result;
          useStore.getState().markCompleted(key);
        } catch (err) {
          updateStreamingMessage(key, `[执行失败: ${err.message}]`, PHASES.DEBATE_PANEL);
          useStore.getState().markCompleted(key);
        }
      })
    );
    useStore.getState().saveCurrentSession();
    await sleep(2000);

    // Phase 6: 投票裁决
    await runAgent('debate_mod', () => buildDebateVoteMessages(panelResults), PHASES.DEBATE_VOTE);

    useStore.getState().setPhase(PHASES.DONE);
    useStore.getState().setActiveAgents([]);
  } catch (err) {
    console.error('Debate flow error:', err);
    useStore.getState().addMessage('error', `辩论中断：${err.message}`, useStore.getState().phase);
    useStore.getState().setPhase(PHASES.DONE);
    useStore.getState().setActiveAgents([]);
  } finally {
    flowRunning = false;
    useStore.getState().saveCurrentSession();
  }
}

// ===== 科举模式 =====
async function runExamFlow(edict) {
  if (flowRunning) return;
  flowRunning = true;
  useStore.getState().submitEdict(edict);
  const apiKey = getApiKey();

  try {
    // Phase 1: 主考出题
    await runAgent('exam_examiner', () => buildExamQuestionMessages(edict), PHASES.EXAM_QUESTION);
    await sleep(1000);

    // Phase 2: 考生答卷
    const questions = getLastMessage('exam_examiner');
    await runAgent('exam_candidate', () => buildExamAnswerMessages(questions), PHASES.EXAM_ANSWER);
    await sleep(1500);

    // Phase 3: 五官评卷（并行）
    const answers = getLastMessage('exam_candidate');

    useStore.getState().setPhase(PHASES.EXAM_SCORING);
    useStore.getState().setActiveAgents(EXAM_SCORER_KEYS);
    for (const key of EXAM_SCORER_KEYS) {
      useStore.getState().addMessage(key, '', PHASES.EXAM_SCORING);
    }

    const scorerResults = {};
    await Promise.allSettled(
      EXAM_SCORER_KEYS.map(async (key, index) => {
        await sleep(index * 2000);
        const scorerKey = key + '_scorer';
        const messages = buildExamScorerMessages(scorerKey, questions, answers);
        try {
          const result = await streamChat(apiKey, messages, (chunk, full) => {
            updateStreamingMessage(key, full, PHASES.EXAM_SCORING);
          });
          scorerResults[key] = result;
          useStore.getState().markCompleted(key);
        } catch (err) {
          updateStreamingMessage(key, `[执行失败: ${err.message}]`, PHASES.EXAM_SCORING);
          useStore.getState().markCompleted(key);
        }
      })
    );
    useStore.getState().saveCurrentSession();
    await sleep(2000);

    // Phase 4: 综合排名
    await runAgent('libu2', () => buildExamRankMessages(scorerResults), PHASES.EXAM_RANK);

    useStore.getState().setPhase(PHASES.DONE);
    useStore.getState().setActiveAgents([]);
  } catch (err) {
    console.error('Exam flow error:', err);
    useStore.getState().addMessage('error', `科举中断：${err.message}`, useStore.getState().phase);
    useStore.getState().setPhase(PHASES.DONE);
    useStore.getState().setActiveAgents([]);
  } finally {
    flowRunning = false;
    useStore.getState().saveCurrentSession();
  }
}

// ===== 圆桌模式 =====
async function runRoundTableFlow(edict) {
  if (flowRunning) return;
  flowRunning = true;
  useStore.getState().submitEdict(edict);
  const apiKey = getApiKey();

  try {
    // Phase 1: 主持开场
    await runAgent('round_mod', () => buildRoundOpenMessages(edict), PHASES.ROUND_OPEN);
    await sleep(1500);

    // Phase 2: 六方发言（并行）
    const opening = getLastMessage('round_mod');

    useStore.getState().setPhase(PHASES.ROUND_PARALLEL);
    useStore.getState().setActiveAgents(ROUND_KEYS);
    for (const key of ROUND_KEYS) {
      useStore.getState().addMessage(key, '', PHASES.ROUND_PARALLEL);
    }

    const roundResults = {};
    await Promise.allSettled(
      ROUND_KEYS.map(async (key, index) => {
        await sleep(index * 2000);
        const messages = buildRoundParallelMessages(key, edict, opening);
        try {
          const result = await streamChat(apiKey, messages, (chunk, full) => {
            updateStreamingMessage(key, full, PHASES.ROUND_PARALLEL);
          });
          roundResults[key] = result;
          useStore.getState().markCompleted(key);
        } catch (err) {
          updateStreamingMessage(key, `[执行失败: ${err.message}]`, PHASES.ROUND_PARALLEL);
          useStore.getState().markCompleted(key);
        }
      })
    );
    useStore.getState().saveCurrentSession();
    await sleep(2000);

    // Phase 3: 投票共识 + 会议纪要
    await runAgent('round_mod', () => buildRoundVoteMessages(roundResults), PHASES.ROUND_VOTE);

    useStore.getState().setPhase(PHASES.DONE);
    useStore.getState().setActiveAgents([]);
  } catch (err) {
    console.error('Round table flow error:', err);
    useStore.getState().addMessage('error', `圆桌中断：${err.message}`, useStore.getState().phase);
    useStore.getState().setPhase(PHASES.DONE);
    useStore.getState().setActiveAgents([]);
  } finally {
    flowRunning = false;
    useStore.getState().saveCurrentSession();
  }
}

// ===== 读书会模式 =====
async function runBookClubFlow(edict) {
  if (flowRunning) return;
  flowRunning = true;
  useStore.getState().submitEdict(edict);
  const apiKey = getApiKey();

  try {
    // Phase 1: 主持人开场
    await runAgent('book_mod', () => buildBookOpenMessages(edict), PHASES.BOOK_OPEN);
    await sleep(1500);

    // Phase 2: 六方读书心得（并行）
    const opening = getLastMessage('book_mod');

    useStore.getState().setPhase(PHASES.BOOK_ROUND1);
    useStore.getState().setActiveAgents(BOOK_KEYS);
    for (const key of BOOK_KEYS) {
      useStore.getState().addMessage(key, '', PHASES.BOOK_ROUND1);
    }

    const round1Results = {};
    await Promise.allSettled(
      BOOK_KEYS.map(async (key, index) => {
        await sleep(index * 2000);
        const messages = buildBookRound1Messages(key, edict, opening);
        try {
          const result = await streamChat(apiKey, messages, (chunk, full) => {
            updateStreamingMessage(key, full, PHASES.BOOK_ROUND1);
          });
          round1Results[key] = result;
          useStore.getState().markCompleted(key);
        } catch (err) {
          updateStreamingMessage(key, `[执行失败: ${err.message}]`, PHASES.BOOK_ROUND1);
          useStore.getState().markCompleted(key);
        }
      })
    );
    useStore.getState().saveCurrentSession();

    // 进入自由讨论阶段（不再自动执行，等待皇帝发言）
    useStore.getState().enterDiscussion();

  } catch (err) {
    console.error('Book club flow error:', err);
    useStore.getState().addMessage('error', `读书会中断：${err.message}`, useStore.getState().phase);
    useStore.getState().setPhase(PHASES.DONE);
    useStore.getState().setActiveAgents([]);
  } finally {
    flowRunning = false;
    useStore.getState().saveCurrentSession();
  }
}

export async function continueBookDiscussion(emperorMessage) {
  console.log('[BookClub] continueBookDiscussion called, flowRunning:', flowRunning, 'message:', emperorMessage);
  if (flowRunning) {
    console.warn('[BookClub] flowRunning is true, aborting');
    return;
  }
  flowRunning = true;

  const store = useStore.getState();
  const apiKey = getApiKey();
  const edict = store.edict;
  const { discussionRound } = store;
  console.log('[BookClub] apiKey exists:', !!apiKey, 'edict:', edict?.slice(0, 20));

  // 检查是否是结束指令
  if (emperorMessage.match(/结束|散了吧|到此为止|退朝|stop|结束讨论/)) {
    store.addMessage('book_mod', `\n📖 皇帝宣布读书会结束。本次共进行了 ${discussionRound + 1} 轮讨论，感谢各位书友的精彩分享！`, PHASES.BOOK_DISCUSSION);
    useStore.getState().exitDiscussion();
    flowRunning = false;
    useStore.getState().saveCurrentSession();
    return;
  }

  try {
    // 把皇帝的发言添加到消息列表（用 IDLE phase 让它作为顺序消息显示）
    store.addMessage('emperor', emperorMessage, PHASES.IDLE);
    console.log('[BookClub] emperor message added, total messages:', useStore.getState().messages.length);

    // 构建讨论上下文：取最近的消息
    const recentMessages = store.messages.slice(-20); // 最近20条消息
    const discussionContext = recentMessages
      .filter((m) => m.content && m.agentKey !== 'emperor')
      .map((m) => {
        const agent = AGENTS[m.agentKey];
        return `${agent?.name || m.agentKey}：${m.content.slice(0, 500)}`;
      })
      .join('\n\n');

    console.log('[BookClub] discussionContext length:', discussionContext.length);

    useStore.getState().setActiveAgents(BOOK_KEYS);
    useStore.getState().incrementRound();

    // 清除上一轮的 completedAgents，否则 markCompleted 无法正确移动
    useStore.setState({ completedAgents: [] });

    // 六方回应（并行，错峰）
    for (const key of BOOK_KEYS) {
      useStore.getState().addMessage(key, '', PHASES.BOOK_DISCUSSION);
    }
    console.log('[BookClub] empty messages added for', BOOK_KEYS.length, 'agents');

    const results = await Promise.allSettled(
      BOOK_KEYS.map(async (key, index) => {
        await sleep(index * 2500);
        const messages = buildBookDiscussionMessages(key, edict, discussionContext, emperorMessage);
        console.log('[BookClub] calling streamChat for', key);
        try {
          const result = await streamChat(apiKey, messages, (chunk, full) => {
            updateStreamingMessage(key, full, PHASES.BOOK_DISCUSSION);
          });
          console.log('[BookClub] streamChat completed for', key, 'length:', result?.length);
          useStore.getState().markCompleted(key);
          return { key, result };
        } catch (err) {
          console.error('[BookClub] streamChat failed for', key, err.message);
          updateStreamingMessage(key, `[回应失败: ${err.message}]`, PHASES.BOOK_DISCUSSION);
          useStore.getState().markCompleted(key);
          return { key, error: err.message };
        }
      })
    );
    console.log('[BookClub] all settled:', results.map(r => r.status));

    useStore.getState().setActiveAgents([]);
    useStore.getState().saveCurrentSession();
  } catch (err) {
    console.error('[BookClub] Discussion error:', err);
    useStore.getState().addMessage('error', `讨论中断：${err.message}`, PHASES.BOOK_DISCUSSION);
    useStore.getState().setActiveAgents([]);
    useStore.getState().saveCurrentSession();
  } finally {
    flowRunning = false;
  }
}

// ===== 路由函数 =====
export async function runFlow(edict) {
  const mode = useStore.getState().mode;
  switch (mode) {
    case MODES.DEBATE:
      return runDebateFlow(edict);
    case MODES.EXAM:
      return runExamFlow(edict);
    case MODES.ROUND_TABLE:
      return runRoundTableFlow(edict);
    case MODES.BOOK_CLUB:
      return runBookClubFlow(edict);
    default:
      return runCourtFlow(edict);
  }
}
