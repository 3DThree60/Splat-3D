import ChatWindow from '@/components/ChatWindow';

export const metadata = {
  title: 'CodeMate NZ — NZ Building Code Assistant',
  description: 'AI-powered compliance assistant for New Zealand construction professionals',
};

export default function ChatPage() {
  return (
    <div className="flex flex-col" style={{ height: 'calc(100vh - 65px)' }}>
      <ChatWindow />
    </div>
  );
}
