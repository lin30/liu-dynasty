import { AGENTS } from '../store/useStore';

export default function Memorial({ agentKey, content, phase }) {
  const agent = AGENTS[agentKey];
  if (!agent) return null;

  const isEmperor = agentKey === 'emperor';

  if (isEmperor) {
    return (
      <div className="border border-amber-600/40 rounded-xl bg-gradient-to-r from-amber-950/30 to-zinc-900/50 overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-amber-700/30 bg-amber-950/40">
          <span className="text-lg">{agent.icon}</span>
          <span className="text-sm font-bold text-amber-400">圣旨</span>
        </div>
        <div className="px-5 py-4 text-sm text-amber-100/90 leading-relaxed whitespace-pre-wrap">
          {content}
        </div>
      </div>
    );
  }

  const isDebatePro = agentKey === 'debate_pro';
  const isDebateCon = agentKey === 'debate_con';

  if (isDebatePro) {
    return (
      <div className="border border-green-600/40 rounded-xl bg-gradient-to-r from-green-950/30 to-zinc-900/50 overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-green-700/30 bg-green-950/40">
          <span className="text-lg">{agent.icon}</span>
          <span className="text-sm font-bold text-green-400">{agent.name}</span>
          <span className="text-xs text-green-600">· {agent.title}</span>
        </div>
        <div className="px-5 py-4 text-sm text-green-100/90 leading-relaxed whitespace-pre-wrap">
          {content || <span className="text-green-500/50 italic">正在思考...</span>}
        </div>
      </div>
    );
  }

  if (isDebateCon) {
    return (
      <div className="border border-red-600/40 rounded-xl bg-gradient-to-r from-red-950/30 to-zinc-900/50 overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-red-700/30 bg-red-950/40">
          <span className="text-lg">{agent.icon}</span>
          <span className="text-sm font-bold text-red-400">{agent.name}</span>
          <span className="text-xs text-red-600">· {agent.title}</span>
        </div>
        <div className="px-5 py-4 text-sm text-red-100/90 leading-relaxed whitespace-pre-wrap">
          {content || <span className="text-red-500/50 italic">正在思考...</span>}
        </div>
      </div>
    );
  }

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
