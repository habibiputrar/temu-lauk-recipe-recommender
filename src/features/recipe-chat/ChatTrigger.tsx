import { MessageCircle } from 'lucide-react';

export function ChatTrigger({ open, onClick }: { open: boolean; onClick: () => void }) {
  return <button id="tanya-resep-button" type="button" className="button secondary chat-trigger"
    aria-haspopup="dialog" aria-controls="tanya-resep-panel" aria-expanded={open} onClick={onClick}>
    <MessageCircle size={18} aria-hidden="true" />Tanya Resep
  </button>;
}
