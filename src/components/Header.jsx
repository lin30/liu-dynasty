import { Settings, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import useStore, { MODES, MODE_LABELS, MODE_ICONS } from '../store/useStore';
import ApiKeyModal from './ApiKeyModal';

const MODE_LIST = [
  { key: MODES.COURT, icon: MODE_ICONS.court, label: MODE_LABELS.court },
  { key: MODES.DEBATE, icon: MODE_ICONS.debate, label: MODE_LABELS.debate },
  { key: MODES.EXAM, icon: MODE_ICONS.exam, label: MODE_LABELS.exam },
  { key: MODES.ROUND_TABLE, icon: MODE_ICONS.round_table, label: MODE_LABELS.round_table },
  { key: MODES.BOOK_CLUB, icon: MODE_ICONS.book_club, label: MODE_LABELS.book_club },
];

export default function Header() {
  const reset = useStore((s) => s.reset);
  const apiKey = useStore((s) => s.apiKey);
  const mode = useStore((s) => s.mode);
  const setMode = useStore((s) => s.setMode);
  const [showModal, setShowModal] = useState(false);

  return (
    <>
      <header className="h-14 border-b border-zinc-800 flex items-center justify-between px-6 bg-zinc-950/80 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🏛️</span>
          <h1 className="text-lg font-bold text-amber-400 tracking-wide">刘氏王朝 · {MODE_LABELS[mode]}</h1>
        </div>
        <div className="flex items-center gap-1">
          {MODE_LIST.map((m) => (
            <button
              key={m.key}
              onClick={() => setMode(m.key)}
              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
                mode === m.key
                  ? 'bg-amber-600 text-white'
                  : 'text-zinc-400 hover:bg-zinc-800 hover:text-zinc-300'
              }`}
            >
              <span>{m.icon}</span>
              <span>{m.label}</span>
            </button>
          ))}
          <div className="w-px h-6 bg-zinc-700 mx-1" />
          <button onClick={() => setShowModal(true)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm text-zinc-300 hover:bg-zinc-800 transition-colors">
            <Settings size={15} />
            {apiKey ? '已设置' : '设置 Key'}
          </button>
          <button onClick={reset} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm text-zinc-300 hover:bg-zinc-800 transition-colors">
            <RotateCcw size={15} />
            重置
          </button>
        </div>
      </header>
      <ApiKeyModal open={showModal || !apiKey} onClose={() => setShowModal(false)} />
    </>
  );
}
