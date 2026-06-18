import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_phase_progress } from '../api-client';
import type { PhaseProgress } from '../types';

export default function PhaseProgressPage() {
  const navigate = useNavigate();
  const [phases, setPhases] = useState<PhaseProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const data = await get_phase_progress();
        setPhases(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <div className="loading">Loading phase progress...</div>;
  if (error) return <div className="empty-state"><p className="empty-state-text">Error: {error}</p></div>;

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Phase Progress</h1>
      </div>
      <div className="card">
        <div className="phase-list">
          {phases.map((p) => (
            <div key={p.phase} className="phase-item" onClick={() => navigate(`/components?phase=${p.phase}`)}>
              <div className={`phase-number ${p.status}`}>{p.phase}</div>
              <div className="phase-info">
                <div className="phase-name">{p.phase_name}</div>
                <div className="phase-stats">{p.completed_components}/{p.total_components} components ({p.progress_percent.toFixed(1)}%)</div>
              </div>
              <div className="phase-progress" style={{ width: '150px' }}>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${p.progress_percent}%` }} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}