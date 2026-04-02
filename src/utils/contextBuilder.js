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
