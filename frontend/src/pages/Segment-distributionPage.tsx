import { useEffect, useState } from 'react';
import { get_segment_distribution } from '../api-client';
import type { SegmentDistribution } from '../types';
export default function SegmentDistributionPage() {
  const [data, setData] = useState<SegmentDistribution[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const load = async () => {
      try {
        const res = await get_segment_distribution();
        setData(res);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);
  if (loading) return <div className="loading"><div className="spinner"></div>Loading...</div>;
  if (error) return <div className="empty-state"><p>Error: {error}</p></div>;
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Segment Distribution</h1></div>
      <div className="card">
        <div className="card-body">
          {data.length === 0 ? <p>No data available</p> : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {data.map(s => (
                <div key={s.segment} style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  <span className={`pill segment-${s.segment}`} style={{ minWidth: '40px', textAlign: 'center' }}>{s.segment}</span>
                  <div style={{ flex: 1, background: 'var(--bg-tertiary)', borderRadius: '4px', height: '12px' }}>
                    <div style={{ width: `${s.percentage}%`, height: '100%', background: 'var(--accent)', borderRadius: '4px' }}></div>
                  </div>
                  <span style={{ minWidth: '80px', fontSize: '0.9rem' }}>{s.count} ({s.percentage.toFixed(1)}%)</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}