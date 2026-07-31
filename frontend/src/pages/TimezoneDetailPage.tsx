import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_timezone } from '../api-client';
import type { TimezoneDetailResponse } from '../types';
export default function TimezoneDetailPage() {
  const { tz_name } = useParams<{ tz_name: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [tz, setTz] = useState<TimezoneDetailResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!tz_name) return;
    const load = async () => {
      try {
        setLoading(true);
        const res = await get_timezone(decodeURIComponent(tz_name));
        setTz(res);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [tz_name]);
  if (loading) {
    return <div className="loading"><div className="spinner" /></div>;
  }
  if (error || !tz) {
    return (
      <div className="card" style={{ color: 'var(--danger)' }}>
        Error: {error || 'Time zone not found'}
        <br />
        <button className="btn btn-secondary" onClick={() => navigate('/timezones')}>Back to Time Zones</button>
      </div>
    );
  }
  return (
    <div>
      <div className="page-header">
        <div>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/timezones')} style={{ marginBottom: '0.5rem' }}>
            ← Back
          </button>
          <h1 className="page-title">{tz.name}</h1>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => navigate(`/converter?timezone=${encodeURIComponent(tz.name)}`)}
        >
          🔄 Use in Converter
        </button>
      </div>
      <div className="card">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">Name</div>
            <div className="detail-value">{tz.name}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Region</div>
            <div className="detail-value">{tz.region}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Abbreviation</div>
            <div className="detail-value">{tz.abbreviation || '-'}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">UTC Offset</div>
            <div className="detail-value">{tz.utc_offset} ({tz.utc_offset_seconds} seconds)</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Current Time</div>
            <div className="detail-value" style={{ fontSize: '1.25rem', fontWeight: 600 }}>
              {new Date(tz.current_time).toLocaleString()}
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">Has DST</div>
            <div className="detail-value">
              <span className={`pill ${tz.has_dst ? 'pill-blue' : 'pill-gray'}`}>
                {tz.has_dst ? 'Yes' : 'No'}
              </span>
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">DST Active</div>
            <div className="detail-value">
              <span className={`pill ${tz.is_dst_active ? 'pill-green' : 'pill-gray'}`}>
                {tz.is_dst_active ? 'Yes' : 'No'}
              </span>
            </div>
          </div>
          {tz.has_dst && (
            <>
              <div className="detail-item">
                <div className="detail-label">DST Offset</div>
                <div className="detail-value">{tz.dst_offset || '-'}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">DST Start</div>
                <div className="detail-value">{tz.dst_start ? new Date(tz.dst_start).toLocaleDateString() : '-'}</div>
              </div>
              <div className="detail-item">
                <div className="detail-label">DST End</div>
                <div className="detail-value">{tz.dst_end ? new Date(tz.dst_end).toLocaleDateString() : '-'}</div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}