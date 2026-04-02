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
