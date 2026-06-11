import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, create_chat } from '../api-client';

const PROMPTS = [
  { plain1: 'Identify the ', bold: 'next best move', plain2: ' for your client and account' },
  { plain1: '', bold: 'Surface white-space and growth opportunities', plain2: '' },
  { plain1: 'Identify ', bold: 'next-wave reinvention opportunities', plain2: ' in client processes' },
];

export default function AIStartersPage() {
  const [input, setInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [agentOpen, setAgentOpen] = useState(false);
  const [autoOpen, setAutoOpen] = useState(false);
  const navigate = useNavigate();

  const submit = async (text: string) => {
    if (!text.trim()) return;
    setSubmitting(true);
    try {
      await create_chat({ title: text.slice(0, 200) });
      setToast('Chat started');
      setInput('');
      setTimeout(() => setToast(null), 2000);
    } catch (e) {
      setToast((e as Error).message);
      setTimeout(() => setToast(null), 2500);
    } finally { setSubmitting(false); }
  };

  return (
    <div className="ai-starters-page">
      <div className="ai-bg-decor">
        <div className="ai-blob ai-blob-1" />
        <div className="ai-blob ai-blob-2" />
        <div className="ai-blob ai-blob-3" />
        <div className="ai-ring" />
      </div>

      <button className="prompt-library-link" onClick={() => setToast('Prompt Library')}>
        <span>Prompt Library</span>
        <img src={`${BASE}/icons/arrow-3-1.svg`} alt="" style={{ width: 14, height: 8 }} />
      </button>

      <div className="ai-hero">
        <h1 className="ai-hero-title">Reinvent</h1>
        <div className="ai-hero-subtitle">WHAT'S NEXT.</div>
      </div>

      <div className="ai-prompts">
        {PROMPTS.map((p, i) => (
          <button key={i} className="prompt-card" onClick={() => submit(`${p.plain1}${p.bold}${p.plain2}`)}>
            <span className="prompt-card-inner">
              <span className="prompt-icon">
                <img src={`${BASE}/icons/stars-01.svg`} alt="" style={{ width: 26, height: 26 }} />
              </span>
              <span className="prompt-text">
                {p.plain1}<strong>{p.bold}</strong>{p.plain2}
              </span>
            </span>
          </button>
        ))}
      </div>

      <div className="ai-dots">
        <span className="dot active" />
        <span className="dot" />
        <span className="dot" />
      </div>

      <div className="composer">
        <input
          className="composer-input"
          placeholder="Ask anything"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') submit(input); }}
        />
        <div className="composer-bottom">
          <div className="composer-chips">
            <button className="composer-chip" onClick={() => setAgentOpen(o => !o)}>
              <span>Agent</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{ width: 18, height: 18 }} />
            </button>
            <button className="composer-chip" onClick={() => setAutoOpen(o => !o)}>
              <span>Auto</span>
              <img src={`${BASE}/icons/chevron-down.svg`} alt="" style={{ width: 18, height: 18 }} />
            </button>
            {(agentOpen || autoOpen) && <span className="composer-hint">{agentOpen ? 'Agent' : 'Auto'} mode</span>}
          </div>
          <div className="composer-actions">
            <button className="composer-icon" onClick={() => setToast('Add')} aria-label="Add">
              <img src={`${BASE}/icons/plus.svg`} alt="" style={{ width: 12, height: 12 }} />
            </button>
            <button className="composer-icon" onClick={() => setToast('Voice')} aria-label="Voice">
              <img src={`${BASE}/icons/microphone-01.svg`} alt="" style={{ width: 12, height: 17 }} />
            </button>
            <button className="composer-icon send" disabled={submitting || !input.trim()} onClick={() => submit(input)} aria-label="Send">
              <img src={`${BASE}/icons/arrow-3.svg`} alt="" style={{ width: 13, height: 13, transform: 'rotate(-90deg)' }} />
            </button>
          </div>
        </div>
      </div>

      <button style={{ display: 'none' }} onClick={() => navigate('/')} />
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}