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
