import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BASE, create_chat } from '../api-client';

interface Starter {
  id: string;
  text: string;
  bold: string;
}

const STARTERS: Starter[] = [
  { id: 's1', text: 'Identify the {b} for your client and account', bold: 'next best move' },
  { id: 's2', text: 'Surface {b}', bold: 'white-space and growth opportunities' },
  { id: 's3', text: 'Identify {b} in client processes', bold: 'next-wave reinvention opportunities' },
];

export default function AIChatHomePage() {
  const navigate = useNavigate();
  const [prompt, setPrompt] = useState('');
  const [agentMode, setAgentMode] = useState<'Agent' | 'Chat'>('Agent');
  const [autoMode, setAutoMode] = useState<'Auto' | 'Manual'>('Auto');
  const [showAgentMenu, setShowAgentMenu] = useState(false);
  const [showAutoMenu, setShowAutoMenu] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [activeStarter, setActiveStarter] = useState(0);

  const submit = async (text: string) => {
    if (!text.trim()) return;
    setSubmitting(true);
    try {
      const c = await create_chat({ title: text.slice(0, 100) });
      setToast('Chat created');
      navigate(`/chat?id=${c.id}`);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleStarter = (s: Starter, idx: number) => {
    setActiveStarter(idx);
    submit(s.text.replace('{b}', s.bold));
  };

  const renderStarter = (s: Starter) => {
    const parts = s.text.split('{b}');
    return (
      <span className="aih-card-text">
        {parts[0]}<strong>{s.bold}</strong>{parts[1]}
      </span>
    );
  };

  return (
    <div className="aih-root">
      <div className="aih-bg-blob aih-blob-1" />
      <div className="aih-bg-blob aih-blob-2" />
      <div className="aih-bg-blob aih-blob-3" />
      <div className="aih-bg-blob aih-blob-4" />

      <div className="aih-content">
        <div className="aih-hero">
          <div className="aih-title-wrap">
            <h1 className="aih-title">Reinvent</h1>
            <span className="aih-subtitle">WHAT'S NEXT.</span>
          </div>

          <button className="aih-prompt-link" onClick={() => setToast('Opening Prompt Library')}>
            <span>Prompt Library</span>
            <img src={`${BASE}/icons/arrow-3-1.svg`} alt="arrow" style={{ width: 14, height: 2 }} />
          </button>
        </div>

        <div className="aih-cards">
          {STARTERS.map((s, i) => (
            <button
              key={s.id}
              className={`aih-card ${activeStarter === i ? 'active' : ''}`}
              onClick={() => handleStarter(s, i)}
              disabled={submitting}
            >
              <span className="aih-card-icon">
                <img src={`${BASE}/icons/stars-01.svg`} alt="stars" style={{ width: 26, height: 26 }} />
              </span>
              {renderStarter(s)}
            </button>
          ))}
        </div>

        <div className="aih-dots">
          <span className="aih-dot active" />
          <span className="aih-dot" />
          <span className="aih-dot" />
        </div>

        <div className="aih-composer">
          <input
            className="aih-composer-input"
            placeholder="Ask anything"
            value={prompt}
            onChange={e => setPrompt(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter') submit(prompt); }}
            disabled={submitting}
          />
          <div className="aih-composer-bottom">
            <div className="aih-composer-pills">
              <button
                className="aih-pill"
                onClick={() => { setShowAgentMenu(s => !s); setShowAutoMenu(false); }}
              >
                <span>{agentMode}</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" style={{ width: 18, height: 18 }} />
                {showAgentMenu && (
                  <div className="aih-pill-menu" onClick={e => e.stopPropagation()}>
                    {(['Agent', 'Chat'] as const).map(v => (
                      <div key={v} className="aih-pill-item" onClick={() => { setAgentMode(v); setShowAgentMenu(false); }}>{v}</div>
                    ))}
                  </div>
                )}
              </button>
              <button
                className="aih-pill"
                onClick={() => { setShowAutoMenu(s => !s); setShowAgentMenu(false); }}
              >
                <span>{autoMode}</span>
                <img src={`${BASE}/icons/chevron-down.svg`} alt="chevron" style={{ width: 18, height: 18 }} />
                {showAutoMenu && (
                  <div className="aih-pill-menu" onClick={e => e.stopPropagation()}>
                    {(['Auto', 'Manual'] as const).map(v => (
                      <div key={v} className="aih-pill-item" onClick={() => { setAutoMode(v); setShowAutoMenu(false); }}>{v}</div>
                    ))}
                  </div>
                )}
              </button>
            </div>
            <div className="aih-composer-actions">
              <button className="aih-icon-btn" aria-label="Add" onClick={() => setToast('Attach coming soon')}>
                <img src={`${BASE}/icons/plus.svg`} alt="add" style={{ width: 20, height: 20 }} />
              </button>
              <button className="aih-icon-btn" aria-label="Voice" onClick={() => setToast('Voice coming soon')}>
                <img src={`${BASE}/icons/microphone-01.svg`} alt="mic" style={{ width: 20, height: 20 }} />
              </button>
              <button
                className="aih-icon-btn aih-send"
                aria-label="Send"
                onClick={() => submit(prompt)}
                disabled={submitting || !prompt.trim()}
              >
                <img src={`${BASE}/icons/arrow-3.svg`} alt="send" style={{ width: 12, height: 13 }} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}