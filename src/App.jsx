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
