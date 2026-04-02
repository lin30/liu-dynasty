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
