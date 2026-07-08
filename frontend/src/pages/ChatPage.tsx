import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, create_chat, send_chat_message, get_prompts } from '../api-client';
import type { AgentType, PromptResponse, ChatMessage } from '../types';
export default function ChatPage() {
  const navigate = useNavigate();
  const [inputValue, setInputValue] = useState('');
  const [agentType, setAgentType] = useState<AgentType>('auto');
  const [agentDropdownOpen, setAgentDropdownOpen] = useState(false);
  const [autoDropdownOpen, setAutoDropdownOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [prompts, setPrompts] = useState<PromptResponse[]>([]);
  const [promptModalOpen, setPromptModalOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatId, setChatId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [carouselIndex, setCarouselIndex] = useState(0);
  useEffect(() => {
    const loadPrompts = async () => {
      try {
        const res = await get_prompts({ category: 'whats_next' });
        setPrompts(res.items);
      } catch (e) {
        console.error(e);
      }
    };
    loadPrompts();
  }, []);
  const handleSendMessage = async (content: string) => {
    if (!content.trim() || sending) return;
    setSending(true);
    try {
      let currentChatId = chatId;
      if (!currentChatId) {
        const chat = await create_chat({ agent_type: agentType, initial_message: content });
        currentChatId = chat.id;
        setChatId(currentChatId);
      }
      const response = await send_chat_message(currentChatId, { content });
      setMessages(prev => [...prev, response.user_message, response.assistant_message]);
      setInputValue('');
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 3000);
    } finally {
      setSending(false);
    }
  };
  const handlePromptClick = (prompt: PromptResponse) => {
    setInputValue(prompt.content);
  };
  const promptCards = [
    { title: 'Identify the', highlight: 'next best move', rest: ' for your client and account' },
    { title: 'Surface', highlight: 'white-space and growth opportunities', rest: '' },
    { title: 'Identify', highlight: 'next-wave reinvention opportunities', rest: ' in client processes' }
  ];
  if (messages.length > 0) {
    return (
      <div className="chat-page chat-page--active">
        <div className="chat-messages">
          {messages.map((msg) => (
            <div key={msg.id} className={`chat-message chat-message--${msg.role}`}>
              <div className="chat-message-content">{msg.content}</div>
            </div>
          ))}
          {sending && <div className="chat-message chat-message--assistant"><div className="chat-message-content">Thinking...</div></div>}
        </div>
        <div className="chat-input-container chat-input-container--bottom">
          <div className="chat-input-wrapper">
            <input
              type="text"
              className="chat-input"
              placeholder="Ask anything"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendMessage(inputValue)}
              disabled={sending}
            />
            <div className="chat-input-actions">
              <div className="chat-selectors">
                <div className="chat-selector">
                  <button className="chat-selector-btn" onClick={() => setAgentDropdownOpen(!agentDropdownOpen)}>
                    <span>Agent</span>
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" style={{ width: 18, height: 18 }} />
                  </button>
                </div>
                <div className="chat-selector">
                  <button className="chat-selector-btn" onClick={() => setAutoDropdownOpen(!autoDropdownOpen)}>
                    <span>{agentType === 'auto' ? 'Auto' : 'Reinvent'}</span>
                    <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" style={{ width: 18, height: 18 }} />
                  </button>
                  {autoDropdownOpen && (
                    <div className="chat-dropdown">
                      <button onClick={() => { setAgentType('auto'); setAutoDropdownOpen(false); }}>Auto</button>
                      <button onClick={() => { setAgentType('reinvent'); setAutoDropdownOpen(false); }}>Reinvent</button>
                    </div>
                  )}
                </div>
              </div>
              <div className="chat-input-icons">
                <button className="chat-icon-btn">
                  <img src={`${BASE}/icons/plus.svg`} alt="plus" style={{ width: 20, height: 20 }} />
                </button>
                <button className="chat-icon-btn">
                  <img src={`${BASE}/icons/microphone-01.svg`} alt="microphone" style={{ width: 20, height: 20 }} />
                </button>
                <button className="chat-icon-btn chat-icon-btn--send" onClick={() => handleSendMessage(inputValue)} disabled={sending}>
                  <img src={`${BASE}/icons/arrow-3.svg`} alt="send" style={{ width: 13, height: 13 }} />
                </button>
              </div>
            </div>
          </div>
        </div>
        {toast && <div className="toast">{toast}</div>}
      </div>
    );
  }
  return (
    <div className="chat-page">
      <div className="chat-hero">
        <div className="chat-hero-bg">
          <div className="chat-hero-ellipse chat-hero-ellipse--1" />
          <div className="chat-hero-ellipse chat-hero-ellipse--2" />
          <div className="chat-hero-ellipse chat-hero-ellipse--3" />
          <div className="chat-hero-bubble chat-hero-bubble--main" />
          <div className="chat-hero-bubble chat-hero-bubble--small" />
        </div>
        <div className="chat-hero-content">
          <div className="chat-hero-title">
            <span className="chat-hero-title-gradient">Reinvent </span>
            <span className="chat-hero-title-whats">WHAT'S NEXT.</span>
          </div>
          <button className="chat-prompt-library-btn" onClick={() => setPromptModalOpen(true)}>
            <span>Prompt Library</span>
            <img src={`${BASE}/icons/arrow-3-1.svg`} alt="arrow" style={{ width: 14, height: 14 }} />
          </button>
        </div>
        <div className="chat-prompt-cards">
          {promptCards.map((card, idx) => (
            <button
              key={idx}
              className="chat-prompt-card"
              onClick={() => {
                const prompt = prompts[idx];
                if (prompt) handlePromptClick(prompt);
                else setInputValue(`${card.title} ${card.highlight}${card.rest}`);
              }}
            >
              <div className="chat-prompt-card-icon">
                <img src={`${BASE}/icons/stars-01.svg`} alt="stars" style={{ width: 31, height: 31 }} />
              </div>
              <div className="chat-prompt-card-text">
                <span>{card.title} </span>
                <strong>{card.highlight}</strong>
                <span>{card.rest}</span>
              </div>
            </button>
          ))}
        </div>
        <div className="chat-carousel-dots">
          {[0, 1, 2].map((i) => (
            <button
              key={i}
              className={`chat-carousel-dot ${carouselIndex === i ? 'chat-carousel-dot--active' : ''}`}
              onClick={() => setCarouselIndex(i)}
            />
          ))}
        </div>
      </div>
      <div className="chat-input-container">
        <div className="chat-input-wrapper">
          <input
            type="text"
            className="chat-input"
            placeholder="Ask anything"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSendMessage(inputValue)}
            disabled={sending}
          />
          <div className="chat-input-actions">
            <div className="chat-selectors">
              <div className="chat-selector">
                <button className="chat-selector-btn" onClick={() => setAgentDropdownOpen(!agentDropdownOpen)}>
                  <span>Agent</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" style={{ width: 18, height: 18 }} />
                </button>
              </div>
              <div className="chat-selector">
                <button className="chat-selector-btn" onClick={() => setAutoDropdownOpen(!autoDropdownOpen)}>
                  <span>{agentType === 'auto' ? 'Auto' : 'Reinvent'}</span>
                  <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" style={{ width: 18, height: 18 }} />
                </button>
                {autoDropdownOpen && (
                  <div className="chat-dropdown">
                    <button onClick={() => { setAgentType('auto'); setAutoDropdownOpen(false); }}>Auto</button>
                    <button onClick={() => { setAgentType('reinvent'); setAutoDropdownOpen(false); }}>Reinvent</button>
                  </div>
                )}
              </div>
            </div>
            <div className="chat-input-icons">
              <button className="chat-icon-btn">
                <img src={`${BASE}/icons/plus.svg`} alt="plus" style={{ width: 20, height: 20 }} />
              </button>
              <button className="chat-icon-btn">
                <img src={`${BASE}/icons/microphone-01.svg`} alt="microphone" style={{ width: 20, height: 20 }} />
              </button>
              <button className="chat-icon-btn chat-icon-btn--send" onClick={() => handleSendMessage(inputValue)} disabled={sending}>
                <img src={`${BASE}/icons/arrow-3.svg`} alt="send" style={{ width: 13, height: 13 }} />
              </button>
            </div>
          </div>
        </div>
      </div>
      <div className="chat-footer">
        <span className="chat-footer-text">© 2026 Accenture. All rights reserved.</span>
      </div>
      {promptModalOpen && (
        <div className="prompt-modal-overlay" onClick={() => setPromptModalOpen(false)}>
          <div className="prompt-modal" onClick={(e) => e.stopPropagation()}>
            <div className="prompt-modal-header">
              <h2>Prompt Library</h2>
              <button className="prompt-modal-close" onClick={() => setPromptModalOpen(false)}>×</button>
            </div>
            <div className="prompt-modal-content">
              {prompts.length === 0 ? (
                <p>No prompts available.</p>
              ) : (
                prompts.map((p) => (
                  <button
                    key={p.id}
                    className="prompt-modal-item"
                    onClick={() => { handlePromptClick(p); setPromptModalOpen(false); }}
                  >
                    <div className="prompt-modal-item-title">{p.title}</div>
                    {p.description && <div className="prompt-modal-item-desc">{p.description}</div>}
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}