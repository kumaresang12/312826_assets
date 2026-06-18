import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { get_chat, send_message, upload_file, BASE } from '../api-client';
import type { ChatDetailResponse, MessageResponse, FileResponse } from '../types';

export default function ChatDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [chat, setChat] = useState<ChatDetailResponse | null>(null);
  const [messages, setMessages] = useState<MessageResponse[]>([]);
  const [newMessage, setNewMessage] = useState<string>('');
  const [attachments, setAttachments] = useState<FileResponse[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSending, setIsSending] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const fetchChat = async () => {
    if (!id) return;
    setIsLoading(true);
    setError(null);
    try {
      const data = await get_chat(id);
      setChat(data);
      setMessages(data.messages || []);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchChat();
  }, [id]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async () => {
    if (!id || !newMessage.trim()) return;
    setIsSending(true);
    setError(null);
    const userMsg: MessageResponse = {
      id: `temp-${Date.now()}`,
      role: 'user',
      content: newMessage,
      attachments: attachments.length > 0 ? attachments : undefined,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    const msgContent = newMessage;
    const attachmentIds = attachments.map((a) => a.id);
    setNewMessage('');
    setAttachments([]);
    try {
      const response = await send_message(id, {
        content: msgContent,
        attachment_ids: attachmentIds.length > 0 ? attachmentIds : undefined,
      });
      setMessages((prev) => [...prev, response]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsSending(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const uploaded = await upload_file(file, 'chat');
      setAttachments((prev) => [...prev, uploaded]);
    } catch (err) {
      setError((err as Error).message);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const removeAttachment = (fileId: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== fileId));
  };

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <Layout>
      <div className="chat-container" style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - var(--topbar-height))', maxWidth: 900, margin: '0 auto', padding: 'var(--space-4)' }}>
        <div className="chat-header" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', paddingBottom: 'var(--space-4)', borderBottom: '1px solid var(--color-border)' }}>
          <button
            onClick={() => navigate('/')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--space-2)',
              padding: 'var(--space-2) var(--space-3)',
              background: 'var(--color-light)',
              border: '1px solid var(--color-border)',
              borderRadius: 8,
              cursor: 'pointer',
              fontSize: 14,
              fontWeight: 500,
              color: 'var(--color-accent)',
            }}
          >
            Back
          </button>
          <div style={{ flex: 1 }}>
            <h1 style={{ fontSize: 18, fontWeight: 600, color: 'var(--color-accent)', margin: 0 }}>
              {isLoading ? 'Loading...' : chat?.title || 'Chat'}
            </h1>
            {chat?.project_name && (
              <p style={{ fontSize: 12, color: 'var(--color-primary)', margin: 0, marginTop: 'var(--space-1)' }}>
                Project: {chat.project_name}
              </p>
            )}
          </div>
          {chat?.is_archived && (
            <span style={{ padding: 'var(--space-1) var(--space-2)', background: 'var(--color-muted)', borderRadius: 4, fontSize: 12, color: 'var(--color-primary)' }}>
              Archived
            </span>
          )}
        </div>

        {error && (
          <div
            className="error-banner"
            role="alert"
            style={{
              padding: 'var(--space-3) var(--space-4)',
              background: '#FEF2F2',
              border: '1px solid #FCA5A5',
              borderRadius: 6,
              color: '#DC2626',
              marginTop: 'var(--space-4)',
            }}
          >
            {error}
          </div>
        )}

        <div className="messages-list" style={{ flex: 1, overflowY: 'auto', padding: 'var(--space-4) 0', display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          {isLoading && (
            <div className="skeleton-container" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="skeleton-row"
                  style={{
                    height: 60,
                    borderRadius: 12,
                    background: 'linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)',
                    backgroundSize: '200% 100%',
                    animation: 'skeleton-pulse 1.5s infinite',
                    alignSelf: i % 2 === 0 ? 'flex-start' : 'flex-end',
                    width: '60%',
                  }}
                />
              ))}
            </div>
          )}

          {!isLoading && messages.length === 0 && (
            <div
              className="empty-state"
              style={{
                textAlign: 'center',
                padding: 'var(--space-16) var(--space-4)',
                color: 'var(--color-text-secondary)',
              }}
            >
              <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-primary)' }}>No messages yet</p>
              <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)', color: 'var(--color-primary)' }}>
                Start the conversation by sending a message below.
              </p>
            </div>
          )}

          {!isLoading && messages.map((msg) => (
            <div
              key={msg.id}
              className="message-bubble"
              style={{
                maxWidth: '70%',
                alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                background: msg.role === 'user' ? 'linear-gradient(135deg, var(--color-teal-start), var(--color-teal-end))' : 'var(--color-light)',
                color: msg.role === 'user' ? 'var(--color-secondary)' : 'var(--color-accent)',
                padding: 'var(--space-3) var(--space-4)',
                borderRadius: msg.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                boxShadow: '0px 2px 8px 0px rgba(0,0,0,0.08)',
              }}
            >
              <p style={{ margin: 0, fontSize: 14, lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>{msg.content}</p>
              {msg.attachments && msg.attachments.length > 0 && (
                <div style={{ marginTop: 'var(--space-2)', display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
                  {msg.attachments.map((file) => (
                    <span
                      key={file.id}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 'var(--space-1)',
                        padding: 'var(--space-1) var(--space-2)',
                        background: msg.role === 'user' ? 'rgba(255,255,255,0.2)' : 'var(--color-border)',
                        borderRadius: 4,
                        fontSize: 12,
                      }}
                    >
                      {file.filename}
                    </span>
                  ))}
                </div>
              )}
              <span style={{ display: 'block', fontSize: 10, marginTop: 'var(--space-2)', opacity: 0.7 }}>
                {formatTime(msg.created_at)}
              </span>
            </div>
          ))}

          {isSending && (
            <div
              style={{
                alignSelf: 'flex-start',
                background: 'var(--color-light)',
                padding: 'var(--space-3) var(--space-4)',
                borderRadius: '16px 16px 16px 4px',
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-2)',
              }}
            >
              <span style={{ fontSize: 14, color: 'var(--color-primary)' }}>Typing</span>
              <span style={{ display: 'flex', gap: 4 }}>
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      background: 'var(--color-warning)',
                      animation: `typing-dot 1s infinite ${i * 0.2}s`,
                    }}
                  />
                ))}
              </span>
              <style>{`
                @keyframes typing-dot {
                  0%, 60%, 100% { opacity: 0.3; transform: translateY(0); }
                  30% { opacity: 1; transform: translateY(-4px); }
                }
              `}</style>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        <div className="chat-input-wrapper" style={{ borderTop: '1px solid var(--color-border)', paddingTop: 'var(--space-4)' }}>
          {attachments.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', marginBottom: 'var(--space-3)' }}>
              {attachments.map((file) => (
                <span
                  key={file.id}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 'var(--space-2)',
                    padding: 'var(--space-1) var(--space-2)',
                    background: 'var(--color-light)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 6,
                    fontSize: 12,
                    color: 'var(--color-accent)',
                  }}
                >
                  {file.filename}
                  <button
                    onClick={() => removeAttachment(file.id)}
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      padding: 0,
                      fontSize: 14,
                      color: 'var(--color-primary)',
                      lineHeight: 1,
                    }}
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', gap: 'var(--space-3)', alignItems: 'flex-end' }}>
            <textarea
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type your message..."
              disabled={isSending || chat?.is_archived}
              style={{
                flex: 1,
                minHeight: 44,
                maxHeight: 120,
                padding: 'var(--space-3)',
                border: '1px solid var(--color-border)',
                borderRadius: 12,
                fontSize: 14,
                fontFamily: 'var(--font-family)',
                resize: 'none',
                outline: 'none',
                background: 'var(--color-secondary)',
                color: 'var(--color-accent)',
              }}
            />
            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileUpload}
              style={{ display: 'none' }}
            />
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={isSending || chat?.is_archived}
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                border: '1px solid var(--color-border)',
                background: 'var(--color-light)',
                cursor: chat?.is_archived ? 'not-allowed' : 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 18,
                color: 'var(--color-primary)',
                opacity: chat?.is_archived ? 0.5 : 1,
              }}
              title="Attach file"
            >
              +
            </button>
            <button
              onClick={handleSendMessage}
              disabled={isSending || !newMessage.trim() || chat?.is_archived}
              style={{
                padding: 'var(--space-3) var(--space-6)',
                background: isSending || !newMessage.trim() || chat?.is_archived ? 'var(--color-muted)' : 'linear-gradient(135deg, var(--color-teal-start), var(--color-teal-end))',
                color: 'var(--color-secondary)',
                border: 'none',
                borderRadius: 12,
                fontSize: 14,
                fontWeight: 500,
                cursor: isSending || !newMessage.trim() || chat?.is_archived ? 'not-allowed' : 'pointer',
                minWidth: 80,
              }}
            >
              {isSending ? 'Sending...' : 'Send'}
            </button>
          </div>
        </div>
      </div>
    </Layout>
  );
}