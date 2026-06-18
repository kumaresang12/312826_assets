import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { get_chat, send_chat_message, submit_message_feedback, copy_message } from '../api-client';
import type { ChatDetailResponse, ChatMessageItem, MessageFeedback } from '../types';

export default function ChatPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [chat, setChat] = useState<ChatDetailResponse | null>(null);
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isResponding, setIsResponding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [feedbackState, setFeedbackState] = useState<Record<string, MessageFeedback | null>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);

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
      const initialFeedback: Record<string, MessageFeedback | null> = {};
      (data.messages || []).forEach((msg) => {
        if (msg.feedback) {
          initialFeedback[msg.id] = msg.feedback;
        }
      });
      setFeedbackState(initialFeedback);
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
  }, [messages, isResponding]);

  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id || !inputValue.trim() || isResponding) return;
    const content = inputValue.trim();
    setInputValue('');
    setIsResponding(true);
    setError(null);
    try {
      const response = await send_chat_message(id, { content });
      setMessages((prev) => [...prev, response.user_message, response.assistant_message]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setIsResponding(false);
    }
  };

  const handleFeedback = async (messageId: string, feedback: MessageFeedback) => {
    if (!id) return;
    try {
      await submit_message_feedback(id, messageId, { feedback });
      setFeedbackState((prev) => ({ ...prev, [messageId]: feedback }));
      setToast(`Feedback submitted: ${feedback === 'thumbs_up' ? 'Positive' : 'Negative'}`);
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const handleCopy = async (messageId: string, content: string) => {
    if (!id) return;
    try {
      await navigator.clipboard.writeText(content);
      await copy_message(id, messageId);
      setToast('Message copied to clipboard');
    } catch (e) {
      setToast((e as Error).message);
    }
  };

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <Layout onNewChat={() => navigate('/chat/new')}>
      <div className="chat-layout" style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        maxHeight: 'calc(100vh - var(--topbar-height))',
        paddingTop: 'var(--space-16)',
      }}>
        <div className="chat-header" style={{
          padding: 'var(--space-4) var(--space-6)',
          borderBottom: '1px solid var(--color-border)',
          background: 'var(--color-secondary)',
          flexShrink: 0,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
            <button
              onClick={() => navigate(-1)}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: 'var(--space-2)',
                borderRadius: '6px',
                color: 'var(--color-accent)',
                fontSize: '0.875rem',
                fontWeight: 500,
              }}
            >
              ← Back
            </button>
            <div style={{ flex: 1 }}>
              <h1 style={{
                fontSize: '1.25rem',
                fontWeight: 600,
                color: 'var(--color-accent)',
                margin: 0,
              }}>
                {isLoading ? 'Loading...' : chat?.title || 'Chat'}
              </h1>
              {chat && (
                <div style={{
                  display: 'flex',
                  gap: 'var(--space-3)',
                  fontSize: '0.75rem',
                  color: 'var(--color-primary)',
                  marginTop: 'var(--space-1)',
                }}>
                  {chat.agent_name && <span>Agent: {chat.agent_name}</span>}
                  {chat.project_name && <span>Project: {chat.project_name}</span>}
                </div>
              )}
            </div>
          </div>
        </div>
        {error && (
          <div className="error-banner" role="alert" style={{
            padding: 'var(--space-3) var(--space-4)',
            background: '#FEF2F2',
            border: '1px solid #FCA5A5',
            borderRadius: '6px',
            color: '#DC2626',
            margin: 'var(--space-4) var(--space-6)',
            flexShrink: 0,
          }}>
            {error}
          </div>
        )}
        <div className="messages-container" style={{
          flex: 1,
          overflowY: 'auto',
          padding: 'var(--space-6)',
          display: 'flex',
          flexDirection: 'column',
          gap: 'var(--space-4)',
        }}>
          {isLoading && (
            <div className="skeleton-container" style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 'var(--space-4)',
            }}>
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  className="skeleton-row"
                  style={{
                    height: '64px',
                    borderRadius: '12px',
                    background: 'linear-gradient(90deg,#f0f0f0 25%,#e0e0e0 50%,#f0f0f0 75%)',
                    backgroundSize: '200% 100%',
                    animation: 'skeleton-pulse 1.5s infinite',
                    alignSelf: i % 2 === 0 ? 'flex-end' : 'flex-start',
                    width: '70%',
                  }}
                />
              ))}
            </div>
          )}
          {!isLoading && messages.length === 0 && (
            <div className="empty-state" style={{
              textAlign: 'center',
              padding: 'var(--space-16) var(--space-4)',
              color: 'var(--color-text-secondary)',
            }}>
              <p style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--color-primary)' }}>
                No messages yet
              </p>
              <p style={{ fontSize: '0.875rem', marginTop: 'var(--space-2)', color: 'var(--color-primary)' }}>
                Start the conversation by typing a message below.
              </p>
            </div>
          )}
          {!isLoading && messages.map((msg) => (
            <div
              key={msg.id}
              className="message-bubble"
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                maxWidth: '70%',
              }}
            >
              <div style={{
                padding: 'var(--space-3) var(--space-4)',
                borderRadius: msg.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                background: msg.role === 'user'
                  ? 'linear-gradient(135deg, var(--color-warning) 0%, var(--color-gold-end) 100%)'
                  : 'var(--color-light)',
                color: msg.role === 'user' ? 'var(--color-secondary)' : 'var(--color-accent)',
                fontSize: '0.875rem',
                lineHeight: 1.5,
                wordBreak: 'break-word',
              }}>
                {msg.content}
              </div>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--space-2)',
                marginTop: 'var(--space-1)',
                paddingLeft: msg.role === 'user' ? '0' : 'var(--space-2)',
                paddingRight: msg.role === 'user' ? 'var(--space-2)' : '0',
                justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
              }}>
                <span style={{ fontSize: '0.6875rem', color: 'var(--color-primary)' }}>
                  {formatTime(msg.created_at)}
                </span>
                {msg.response_time_ms && (
                  <span style={{ fontSize: '0.6875rem', color: 'var(--color-primary)' }}>
                    • {msg.response_time_ms}ms
                  </span>
                )}
                {msg.role === 'assistant' && (
                  <div style={{ display: 'flex', gap: 'var(--space-1)', marginLeft: 'var(--space-2)' }}>
                    <button
                      onClick={() => handleCopy(msg.id, msg.content)}
                      style={{
                        background: 'none',
                        border: '1px solid var(--color-border)',
                        borderRadius: '4px',
                        padding: '2px 6px',
                        fontSize: '0.6875rem',
                        color: 'var(--color-primary)',
                        cursor: 'pointer',
                      }}
                    >
                      Copy
                    </button>
                    <button
                      onClick={() => handleFeedback(msg.id, 'thumbs_up')}
                      style={{
                        background: feedbackState[msg.id] === 'thumbs_up' ? 'var(--color-info)' : 'none',
                        border: '1px solid var(--color-border)',
                        borderRadius: '4px',
                        padding: '2px 6px',
                        fontSize: '0.6875rem',
                        color: feedbackState[msg.id] === 'thumbs_up' ? 'var(--color-secondary)' : 'var(--color-primary)',
                        cursor: 'pointer',
                      }}
                    >
                      👍
                    </button>
                    <button
                      onClick={() => handleFeedback(msg.id, 'thumbs_down')}
                      style={{
                        background: feedbackState[msg.id] === 'thumbs_down' ? '#DC2626' : 'none',
                        border: '1px solid var(--color-border)',
                        borderRadius: '4px',
                        padding: '2px 6px',
                        fontSize: '0.6875rem',
                        color: feedbackState[msg.id] === 'thumbs_down' ? 'var(--color-secondary)' : 'var(--color-primary)',
                        cursor: 'pointer',
                      }}
                    >
                      👎
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
          {isResponding && (
            <div style={{
              alignSelf: 'flex-start',
              maxWidth: '70%',
              padding: 'var(--space-3) var(--space-4)',
              borderRadius: '16px 16px 16px 4px',
              background: 'var(--color-light)',
              color: 'var(--color-primary)',
              fontSize: '0.875rem',
            }}>
              <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                <span style={{ animation: 'pulse 1s infinite' }}>●</span>
                <span style={{ animation: 'pulse 1s infinite 0.2s' }}>●</span>
                <span style={{ animation: 'pulse 1s infinite 0.4s' }}>●</span>
                <span style={{ marginLeft: 'var(--space-2)' }}>AI is typing...</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>
        <form onSubmit={handleSendMessage} className="chat-input" style={{
          padding: 'var(--space-4) var(--space-6)',
          borderTop: '1px solid var(--color-border)',
          background: 'var(--color-secondary)',
          flexShrink: 0,
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 'var(--space-3)',
            padding: 'var(--space-3) var(--space-4)',
            background: 'var(--color-light)',
            borderRadius: '12px',
            border: '1px solid var(--color-border)',
          }}>
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Type your message..."
              disabled={isResponding || isLoading}
              style={{
                flex: 1,
                border: 'none',
                outline: 'none',
                background: 'transparent',
                fontSize: '0.875rem',
                color: 'var(--color-accent)',
              }}
            />
            <button
              type="submit"
              disabled={!inputValue.trim() || isResponding || isLoading}
              style={{
                padding: 'var(--space-2) var(--space-4)',
                borderRadius: '8px',
                border: 'none',
                background: inputValue.trim() && !isResponding
                  ? 'linear-gradient(135deg, var(--color-warning) 0%, var(--color-gold-end) 100%)'
                  : 'var(--color-muted)',
                color: inputValue.trim() && !isResponding ? 'var(--color-secondary)' : 'var(--color-primary)',
                fontWeight: 500,
                fontSize: '0.875rem',
                cursor: inputValue.trim() && !isResponding ? 'pointer' : 'not-allowed',
              }}
            >
              {isResponding ? 'Sending...' : 'Send'}
            </button>
          </div>
        </form>
      </div>
      {toast && (
        <div style={{
          position: 'fixed',
          bottom: 'var(--space-6)',
          right: 'var(--space-6)',
          padding: 'var(--space-3) var(--space-4)',
          background: 'var(--color-accent)',
          color: 'var(--color-secondary)',
          borderRadius: '8px',
          fontSize: '0.875rem',
          boxShadow: '0px 4px 12px rgba(0,0,0,0.15)',
          zIndex: 1000,
        }}>
          {toast}
        </div>
      )}
      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 0.3; }
          50% { opacity: 1; }
        }
      `}</style>
    </Layout>
  );
}