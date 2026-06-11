import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { create_chat, get_dashboard_summary } from '../api-client';
import type { DashboardSummary } from '../types';

const ICON = (n: string) => `${import.meta.env.BASE_URL}icons/${n}`;

interface PromptCard {
  id: string;
  parts: { text: string; bold?: boolean }[];
}

const PROMPT_CARDS: PromptCard[] = [
  {
    id: 'next-best-move',
    parts: [
      { text: 'Identify the ' },
      { text: 'next best  move', bold: true },
      { text: ' for your client  and account' },
    ],
  },
  {
    id: 'white-space',
    parts: [
      { text: 'Surface ' },
      { text: ' white-space and  growth opportunities', bold: true },
    ],
  },
  {
    id: 'next-wave',
    parts: [
      { text: 'Identify ' },
      { text: 'next-wave  reinvention opportunities', bold: true },
      { text: ' in client processes' },
    ],
  },
];

export default function DashboardPage() {
  const navigate = useNavigate();
  const [, setSummary] = useState<DashboardSummary | null>(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [composerValue, setComposerValue] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    get_dashboard_summary().then(setSummary).catch(() => {});
  }, []);

  useEffect(() => {
    if (toast) { const t = setTimeout(() => setToast(null), 2500); return () => clearTimeout(t); }
  }, [toast]);

  const handlePromptClick = async (card: PromptCard) => {
    const title = card.parts.map(p => p.text).join('').trim();
    setSubmitting(true);
    try {
      const chat = await create_chat({ title });
      setToast('Chat started');
      navigate(`/worklist`);
      void chat;
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };

  const handleSubmit = async () => {
    const title = composerValue.trim();
    if (!title) { setToast('Please type a question'); return; }
    setSubmitting(true);
    try {
      await create_chat({ title });
      setToast('Chat started');
      setComposerValue('');
    } catch (e) { setToast((e as Error).message); }
    finally { setSubmitting(false); }
  };

  return (
    <div className="dash-page">
      <div className="dash-bg">
        <div className="dash-bg__ellipse dash-bg__ellipse--1" />
        <div className="dash-bg__ellipse dash-bg__ellipse--2" />
        <div className="dash-bg__ellipse dash-bg__ellipse--3" />
        <div className="dash-bg__halo" />
        <div className="dash-bg__bubble" />
      </div>

      <div className="dash-prompt-library" onClick={() => navigate('/marketplace')}>
        <span>Prompt Library</span>
        <img src={ICON('arrow-3-1.svg')} alt="arrow" style={{ width: 14, height: 2 }} />
      </div>

      <div className="dash-hero">
        <h1 className="dash-hero__title">Reinvent</h1>
        <span className="dash-hero__subtitle">WHAT'S NEXT.</span>
      </div>

      <div className="dash-cards">
        {PROMPT_CARDS.map((card, idx) => (
          <button
            key={card.id}
            className={`dash-card ${activeIdx === idx ? 'dash-card--active' : ''}`}
            onClick={() => { setActiveIdx(idx); handlePromptClick(card); }}
            disabled={submitting}>
            <span className="dash-card__icon">
              <img src={ICON('stars-01.svg')} alt="" style={{ width: 31, height: 31 }} />
            </span>
            <span className="dash-card__text">
              {card.parts.map((p, i) => p.bold
                ? <strong key={i}>{p.text}</strong>
                : <span key={i}>{p.text}</span>)}
            </span>
          </button>
        ))}
      </div>

      <div className="dash-dots">
        {PROMPT_CARDS.map((_, i) => (
          <button key={i}
                  className={`dash-dot ${activeIdx === i ? 'dash-dot--active' : ''}`}
                  onClick={() => setActiveIdx(i)}
                  aria-label={`Slide ${i + 1}`} />
        ))}
      </div>

      <div className="dash-composer">
        <input
          className="dash-composer__input"
          placeholder="Ask anything"
          value={composerValue}
          onChange={(e) => setComposerValue(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') handleSubmit(); }}
        />
        <div className="dash-composer__row">
          <div className="dash-composer__chips">
            <button className="dash-chip">
              <span>Agent</span>
              <img src={ICON('chevron-down.svg')} alt="" style={{ width: 18, height: 18 }} />
            </button>
            <button className="dash-chip">
              <span>Auto</span>
              <img src={ICON('chevron-down.svg')} alt="" style={{ width: 18, height: 18 }} />
            </button>
          </div>
          <div className="dash-composer__actions">
            <button className="dash-iconbtn" aria-label="Add">
              <img src={ICON('plus.svg')} alt="add" style={{ width: 20, height: 20 }} />
            </button>
            <button className="dash-iconbtn" aria-label="Voice">
              <img src={ICON('microphone-01.svg')} alt="mic" style={{ width: 20, height: 20 }} />
            </button>
            <button className="dash-iconbtn dash-iconbtn--send" aria-label="Send"
                    onClick={handleSubmit} disabled={submitting}>
              <img src={ICON('arrow-3.svg')} alt="send" style={{ width: 14, height: 14 }} />
            </button>
          </div>
        </div>
      </div>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}