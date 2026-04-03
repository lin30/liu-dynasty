import { SYSTEM_PROMPTS } from '../agents/prompts.js';
import { DEBATE_PROMPTS } from '../agents/debatePrompts.js';
import { EXAM_PROMPTS } from '../agents/examPrompts.js';
import { ROUND_PROMPTS } from '../agents/roundTablePrompts.js';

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

// ===== 辩论模式 =====
export function buildDebateProMessages(topic, previousContext) {
  const userContent = previousContext
    ? `辩题：${topic}\n\n以下是反方上一轮的发言，请反驳：\n\n${previousContext}`
    : `辩题：${topic}\n\n请作为正方，提出你的立论。`;
  return [
    { role: 'system', content: DEBATE_PROMPTS.debate_pro },
    { role: 'user', content: userContent },
  ];
}

export function buildDebateConMessages(topic, previousContext) {
  const userContent = previousContext
    ? `辩题：${topic}\n\n以下是正方上一轮的发言，请反驳：\n\n${previousContext}`
    : `辩题：${topic}\n\n请作为反方，提出你的驳论。`;
  return [
    { role: 'system', content: DEBATE_PROMPTS.debate_con },
    { role: 'user', content: userContent },
  ];
}

export function buildDebatePanelMessages(agentKey, debateContext) {
  const promptKey = agentKey.replace('bingbu', 'bingbu_judge').replace('libu', 'libu_judge').replace('xingbu', 'xingbu_judge').replace('hubu', 'hubu_judge').replace('gongbu', 'gongbu_judge').replace('libu2', 'libu2_judge');
  return [
    { role: 'system', content: DEBATE_PROMPTS[promptKey] || DEBATE_PROMPTS.bingbu_judge },
    { role: 'user', content: `以下是完整的辩论记录，请作为评委给出你的评审和投票：\n\n${debateContext}` },
  ];
}

export function buildDebateVoteMessages(allPanelOutputs) {
  const text = Object.entries(allPanelOutputs).map(([k, v]) => `### ${k}\n${v}`).join('\n\n');
  return [
    { role: 'system', content: DEBATE_PROMPTS.debate_mod },
    { role: 'user', content: `以下是6位评委的投票结果，请统计并给出最终裁决：\n\n${text}` },
  ];
}

// ===== 科举模式 =====
export function buildExamQuestionMessages(topic) {
  return [
    { role: 'system', content: EXAM_PROMPTS.exam_examiner },
    { role: 'user', content: `皇帝钦定考试主题：${topic}\n\n请出5道考题。` },
  ];
}

export function buildExamAnswerMessages(questions) {
  return [
    { role: 'system', content: EXAM_PROMPTS.exam_candidate },
    { role: 'user', content: `以下是主考官出的考题，请认真作答：\n\n${questions}` },
  ];
}

export function buildExamScorerMessages(scorerKey, questions, answers) {
  const promptKey = scorerKey; // bingbu_scorer, libu_scorer, etc.
  return [
    { role: 'system', content: EXAM_PROMPTS[promptKey] || EXAM_PROMPTS.bingbu_scorer },
    { role: 'user', content: `考题：\n${questions}\n\n考生答卷：\n${answers}\n\n请评卷打分。` },
  ];
}

export function buildExamRankMessages(allScores) {
  const text = Object.entries(allScores).map(([k, v]) => `### ${k}\n${v}`).join('\n\n');
  return [
    { role: 'system', content: EXAM_PROMPTS.exam_ranker },
    { role: 'user', content: `以下是五位评卷官的评分，请汇总排名：\n\n${text}` },
  ];
}

// ===== 圆桌模式 =====
export function buildRoundOpenMessages(topic) {
  return [
    { role: 'system', content: ROUND_PROMPTS.round_mod },
    { role: 'user', content: `皇帝钦定议题：${topic}\n\n请开场介绍议题，引导讨论方向。` },
  ];
}

export function buildRoundParallelMessages(agentKey, topic, openingContext) {
  const promptKey = agentKey.replace('bingbu', 'bingbu_round').replace('libu', 'libu_round').replace('xingbu', 'xingbu_round').replace('hubu', 'hubu_round').replace('gongbu', 'gongbu_round').replace('libu2', 'libu2_round');
  return [
    { role: 'system', content: ROUND_PROMPTS[promptKey] || ROUND_PROMPTS.bingbu_round },
    { role: 'user', content: `议题：${topic}\n\n主持人的开场：\n${openingContext}\n\n请从你的专业角度分享观点。` },
  ];
}

export function buildRoundVoteMessages(allOpinions) {
  const text = Object.entries(allOpinions).map(([k, v]) => `### ${k}\n${v}`).join('\n\n');
  return [
    { role: 'system', content: ROUND_PROMPTS.round_mod },
    { role: 'user', content: `以下是所有参与者的发言，请总结共识、分歧，并写出会议纪要：\n\n${text}` },
  ];
}

// ===== 读书会模式 =====
import { BOOK_PROMPTS } from '../agents/bookClubPrompts.js';

export function buildBookOpenMessages(bookName) {
  return [
    { role: 'system', content: BOOK_PROMPTS.book_mod },
    { role: 'user', content: `皇帝口谕：「${bookName}」\n\n请作为主持人开场。注意：皇帝的话可能包含书名和具体要求（如讨论重点、发言方式等），请完整理解并执行。把皇帝的要求转化为对六位书友的明确指引。` },
  ];
}

export function buildBookRound1Messages(agentKey, bookName, openingContext) {
  const promptKey = agentKey + '_book';
  return [
    { role: 'system', content: BOOK_PROMPTS[promptKey] || BOOK_PROMPTS.bingbu_book },
    { role: 'user', content: `皇帝口谕：「${bookName}」\n\n主持人的开场：\n${openingContext}\n\n请紧扣主持人的指引和皇帝的具体要求，从你的角度分享你的心得。` },
  ];
}

export function buildBookDiscussionMessages(agentKey, bookName, discussionContext, emperorQuestion) {
  const promptKey = agentKey + '_book';
  const userContent = emperorQuestion
    ? `皇帝口谕：「${bookName}」\n\n之前的讨论：\n${discussionContext}\n\n皇帝发问：${emperorQuestion}\n\n请紧扣皇帝的问题回应，同时可以延伸或反驳之前其他书友的观点。`
    : `皇帝口谕：「${bookName}」\n\n之前的讨论：\n${discussionContext}\n\n请紧扣皇帝的要求，针对之前其他书友的观点继续深入讨论。可以延伸、质疑或补充。`;
  return [
    { role: 'system', content: BOOK_PROMPTS[promptKey] || BOOK_PROMPTS.bingbu_book },
    { role: 'user', content: userContent },
  ];
}
