import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, create_chat, list_marketplace_items } from '../api-client';
import type { MarketplaceItem } from '../types';

interface StarterCard { title: React.ReactNode; }

const STATIC_CARDS: StarterCard[] = [
  { title: <>Identify the <strong>next best move</strong> for your client and account</> },
  { title: <><strong>Surface white-space and growth opportunities</strong></> },
  { title: <>Identify <strong>next-wave reinvention opportunities</strong> in client processes</> },
];

export default function AIStartersPage() {
  const navigate = useNavigate();
  const [prompt, setPrompt] = useState('');
  const [agent, setAgent] = useState('Agent');
  const [mode, setMode] = useState('Auto');
  const [sending, setSending] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [activeDot, setActiveDot] = useState(0);
  const [marketplace, setMarketplace] = useState<MarketplaceItem[]>([]);

  useEffect(() => {
    list_marketplace_items({ category: ['Starter'], page_size: 12 })
      .then(r => setMarketplace(r.items))
      .catch(() => {});
  }, []);

  useEffect(() => { if (toast) { const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); } }, [toast]);

  const handleStarterClick = async (text: string) => {
    setPrompt(text);
  };

  const handleSend = async () => {
    if (!prompt.trim() || sending) return;
    setSending(true);
    try {
      const chat = await create_chat({ title: prompt.slice(0, 80), initial_message: prompt });
      setToast('Chat started');
      navigate(`/chat/${chat.id}`);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const cycleAgent = () => setAgent(a => a === 'Agent' ? 'Assistant' : 'Agent');
  const cycleMode = () => setMode(m => m === 'Auto' ? 'Manual' : 'Auto');

  const cards = marketplace.length >= 3
    ? marketplace.slice(0, 3).map(m => ({ title: <span>{m.description}</span>, text: m.description }))
    : STATIC_CARDS.map((c, i) => ({ title: c.title, text: typeof c.title === 'string' ? c.title : ['Identify the next best move for your client and account','Surface white-space and growth opportunities','Identify next-wave reinvention opportunities in client processes'][i] }));

  return (
    <div className="ai-starters">
      <div className="ai-starters__hero">
        <div className="ai-starters__title-row">
          <h1 className="ai-starters__title">Reinvent</h1>
          <span className="ai-starters__subtitle">What's Next.</span>
          <button className="ai-starters__prompt-link" onClick={() => navigate('/marketplace?category=Prompt')}>
            <span className="ai-starters__prompt-link-text">Prompt Library</span>
            <img src={`${BASE}/icons/arrow-3-1.svg`} alt="arrow" className="ai-starters__prompt-arrow" style={{ width: 14, height: 2 }} />
          </button>
        </div>

        <div className="ai-starters__cards">
          {cards.map((card, i) => (
            <button key={i} className="starter-card" onClick={() => handleStarterClick(card.text)}>
              <div className="starter-card__inner-bg" />
              <div className="starter-card__content">
                <img src={`${BASE}/icons/stars-01.svg`} alt="stars" className="starter-card__icon" style={{ width: 31, height: 31 }} />
                <div className="starter-card__text">{card.title}</div>
              </div>
            </button>
          ))}
        </div>

        <div className="ai-starters__pagination-dots">
          {[0,1,2].map(i => (
            <button key={i} className={`dot ${activeDot === i ? 'dot--active' : ''}`} onClick={() => setActiveDot(i)} aria-label={`page ${i+1}`} />
          ))}
        </div>
      </div>

      <div className="ai-starters__composer">
        <input
          className="composer__input"
          type="text"
          placeholder="Ask anything"
          value={prompt}
          onChange={e => setPrompt(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <div className="composer__row">
          <div className="composer__chips">
            <button className="composer__chip" onClick={cycleAgent}>
              <span className="composer__chip-text">{agent}</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="dropdown" style={{ width: 18, height: 18 }} />
            </button>
            <button className="composer__chip" onClick={cycleMode}>
              <span className="composer__chip-text">{mode}</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="dropdown" style={{ width: 18, height: 18 }} />
            </button>
          </div>
          <div className="composer__actions">
            <button className="composer__action-btn" onClick={() => setToast('Attach file')} aria-label="attach">
              <img src={`${BASE}/icons/plus.svg`} alt="plus" style={{ width: 20, height: 20 }} />
            </button>
            <button className="composer__action-btn" onClick={() => setToast('Voice input')} aria-label="microphone">
              <img src={`${BASE}/icons/microphone-01.svg`} alt="mic" style={{ width: 20, height: 20 }} />
            </button>
            <button className="composer__action-btn composer__action-btn--send" onClick={handleSend} disabled={sending} aria-label="send">
              <img src={`${BASE}/icons/arrow-3.svg`} alt="send" style={{ width: 20, height: 20 }} />
            </button>
          </div>
        </div>
      </div>

      <div className="ai-starters__footer">
        <span className="ai-starters__footer-text">© 2026 Accenture. All rights reserved.</span>
      </div>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}