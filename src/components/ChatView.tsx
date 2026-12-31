import { FormEvent, useEffect, useRef, useState } from 'react';
import { Send, Trash2 } from 'lucide-react';
import { CHAT_ROOMS } from '../data/catalog';
import { ChatMessage, ChatRoomId, DirectChat, DirectMessage, UserProfile } from '../types';
import { formatRelativeTime } from '../utils/countdown';
import { Avatar } from './Avatar';

interface ChatViewProps {
  isSignedIn: boolean;
  onSignIn: () => void;
  currentUser: UserProfile | null;
  activeRoom: ChatRoomId;
  onSelectRoom: (room: ChatRoomId) => void;
  publicMessages: ChatMessage[];
  onSendPublicMessage: (roomId: ChatRoomId, text: string) => Promise<void>;
  onDeletePublicMessage: (messageId: string) => Promise<void>;
  directChats: DirectChat[];
  activeDirectChatId: string | null;
  onSelectDirectChat: (chatId: string | null) => void;
  directMessages: DirectMessage[];
  onSendDirectMessage: (chatId: string, text: string) => Promise<void>;
}

export function ChatView({
  isSignedIn,
  onSignIn,
  currentUser,
  activeRoom,
  onSelectRoom,
  publicMessages,
  onSendPublicMessage,
  onDeletePublicMessage,
  directChats,
  activeDirectChatId,
  onSelectDirectChat,
  directMessages,
  onSendDirectMessage,
}: ChatViewProps) {
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listEndRef = useRef<HTMLDivElement | null>(null);

  const selectedRoomMeta = CHAT_ROOMS.find((r) => r.id === activeRoom) ?? CHAT_ROOMS[0];
  const activeDirectChat = activeDirectChatId
    ? directChats.find((c) => c.id === activeDirectChatId) ?? null
    : null;

  const roomMessages = publicMessages.filter((m) => m.roomId === activeRoom);

  useEffect(() => {
    listEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeRoom, activeDirectChatId, roomMessages.length, directMessages.length]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned) {
      setError('Type a message first.');
      return;
    }
    if (!isSignedIn) {
      onSignIn();
      return;
    }
    setError(null);
    setSending(true);
    try {
      if (activeDirectChat) {
        await onSendDirectMessage(activeDirectChat.id, cleaned);
      } else {
        await onSendPublicMessage(activeRoom, cleaned);
      }
      setDraft('');
    } catch {
      setError('Could not send. Try again.');
    } finally {
      setSending(false);
    }
  };

  const getPartnerName = (chat: DirectChat) => {
    const partnerUid = chat.participantIds.find((id) => id !== currentUser?.uid) ?? chat.participantIds[0];
    return chat.participantNames[partnerUid] || 'Friend';
  };

  const getPartnerPhoto = (chat: DirectChat) => {
    const partnerUid = chat.participantIds.find((id) => id !== currentUser?.uid) ?? chat.participantIds[0];
    return chat.participantPhotos[partnerUid] || '';
  };

  return (
    <section className="max-w-6xl mx-auto px-4 md:px-6 py-8">
      <div className="mb-6">
        <h1 className="font-display text-3xl md:text-4xl font-bold text-[#1d243b]">
          Chat
        </h1>
      </div>

      <div className="grid lg:grid-cols-12 gap-5 items-stretch">
        <aside className="lg:col-span-3 space-y-4">
          <div className="space-y-1.5">
            {CHAT_ROOMS.map((room) => {
              const isSelected = !activeDirectChatId && activeRoom === room.id;
              return (
                <button
                  key={room.id}
                  type="button"
                  onClick={() => {
                    onSelectDirectChat(null);
                    onSelectRoom(room.id);
                  }}
                  className={`w-full text-left px-4 py-2.5 rounded-xl border-2 text-sm font-semibold transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#f5b83d] border-[#1d243b] text-[#1d243b]'
                      : 'bg-white border-[#1d243b]/15 text-[#1d243b]/80 hover:border-[#1d243b]'
                  }`}
                >
                  {room.name}
                </button>
              );
            })}
          </div>

          {isSignedIn && directChats.length > 0 && (
            <div className="pt-4 border-t-2 border-[#1d243b]/15 space-y-1.5">
              <h2 className="text-xs font-bold text-[#1d243b]/60 px-1">Direct Chats</h2>
              {directChats.map((chat) => {
                const isSelected = activeDirectChatId === chat.id;
                const partnerName = getPartnerName(chat);
                return (
                  <button
                    key={chat.id}
                    type="button"
                    onClick={() => onSelectDirectChat(chat.id)}
                    className={`w-full text-left px-3 py-2 rounded-xl border-2 flex items-center gap-2.5 cursor-pointer ${
                      isSelected
                        ? 'bg-[#dceeff] border-[#1d243b] text-[#1d243b]'
                        : 'bg-white border-[#1d243b]/15 text-[#1d243b]'
                    }`}
                  >
                    <Avatar name={partnerName} photoURL={getPartnerPhoto(chat)} size="sm" />
                    <span className="text-sm font-semibold truncate">{partnerName}</span>
                  </button>
                );
              })}
            </div>
          )}
        </aside>

        <div className="lg:col-span-9 comic-card flex flex-col min-h-[480px] max-h-[640px] overflow-hidden">
          <div className="px-5 py-3.5 bg-[#f5ecd7] border-b-2 border-[#1d243b] flex items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold text-[#1d243b] truncate">
              {activeDirectChat ? getPartnerName(activeDirectChat) : selectedRoomMeta.name}
            </h2>
            {!isSignedIn && (
              <button
                type="button"
                onClick={onSignIn}
                className="px-3 py-1.5 text-xs font-bold bg-[#f5b83d] text-[#1d243b] border-2 border-[#1d243b] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign in to chat
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto salon-scroll p-5 space-y-4 bg-white">
            {activeDirectChat ? (
              directMessages.length === 0 ? (
                <p className="py-16 text-center text-sm text-[#1d243b]/60">Say hello!</p>
              ) : (
                directMessages.map((msg) => {
                  const mine = msg.authorId === currentUser?.uid;
                  return (
                    <div key={msg.id} className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}>
                      <p className="text-xs text-[#1d243b]/55 mb-1">
                        {mine ? 'You' : msg.authorName} · {formatRelativeTime(msg.createdAtMs)}
                      </p>
                      <div
                        className={`max-w-[82%] rounded-2xl border-2 border-[#1d243b] px-4 py-2.5 text-sm ${
                          mine ? 'bg-[#f5b83d]/40' : 'bg-[#fdf6e7]'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  );
                })
              )
            ) : roomMessages.length === 0 ? (
              <p className="py-16 text-center text-sm text-[#1d243b]/60">
                No messages yet. Say hi!
              </p>
            ) : (
              roomMessages.map((msg) => {
                const mine = currentUser?.uid === msg.authorId;
                return (
                  <div key={msg.id} className="flex items-start gap-3">
                    <Avatar name={msg.authorName} photoURL={msg.authorPhoto} size="sm" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-bold text-[#1d243b]">{msg.authorName}</span>
                        <span className="text-xs text-[#1d243b]/55">
                          {formatRelativeTime(msg.createdAtMs)}
                        </span>
                        {mine && (
                          <button
                            type="button"
                            onClick={() => onDeletePublicMessage(msg.id)}
                            aria-label={`Delete message ${msg.text.slice(0, 20)}`}
                            className="ml-auto text-[#1d243b]/50 hover:text-[#d94b4b] cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                      <div className="inline-block max-w-full bg-[#fdf6e7] border-2 border-[#1d243b]/15 rounded-2xl px-3.5 py-2 text-sm text-[#1d243b] break-words">
                        {msg.text}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={listEndRef} />
          </div>

          <form
            onSubmit={handleSubmit}
            className="p-3.5 border-t-2 border-[#1d243b] bg-[#f5ecd7]"
          >
            {error && <p className="text-xs font-semibold text-[#d94b4b] mb-2">{error}</p>}
            <div className="flex items-center gap-2.5">
              <label htmlFor="chat-message-input" className="sr-only">
                Write a message
              </label>
              <input
                id="chat-message-input"
                type="text"
                value={draft}
                onChange={(e) => {
                  setDraft(e.target.value);
                  if (error) setError(null);
                }}
                maxLength={600}
                placeholder={isSignedIn ? 'Type a message...' : 'Sign in to chat...'}
                className="flex-1 min-w-0 rounded-xl bg-white border-2 border-[#1d243b] px-3.5 py-2.5 text-base text-[#1d243b] placeholder:text-[#1d243b]/45 focus:outline-none focus:ring-2 focus:ring-[#f5b83d]"
              />
              <button
                type="submit"
                disabled={sending}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-bold bg-[#d94b4b] text-white comic-btn whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                <span>{isSignedIn ? (sending ? '...' : 'Send') : 'Sign in'}</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
