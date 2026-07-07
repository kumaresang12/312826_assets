import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { get_work_items_summary } from '../api-client';
import type { WorkItemSummaryResponse } from '../types';

const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [summary, setSummary] = useState<WorkItemSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await get_work_items_summary();
        setSummary(data);
      } catch (e) {
        setError((e as Error).message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleCardClick = (status: string) => {
    navigate(`/worklist?status=${status}`);
  };

  if (loading) {
    return (
      <div>
        <div className="page-header">
          <h2 className="page-title">Overview</h2>
        </div>
        <div className="summary-grid">
          {[1, 2, 3, 4, 5, 6, 7].map(i => (
            <div key={i} className="skeleton skeleton-card" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <div className="page-header">
          <h2 className="page-title">Overview</h2>
        </div>
        <div className="card">
          <div className="card-body" style={{ color: 'var(--color-danger)' }}>
            Error: {error}
          </div>
        </div>
      </div>
    );
  }

  const cards = [
    { key: 'total', label: 'Total Items', value: summary?.total ?? 0, color: '--color-primary', bgColor: '--color-info-bg', status: '' },
    { key: 'pending', label: 'Pending', value: summary?.pending ?? 0, color: '--color-status-pending', bgColor: '--color-status-pending-bg', status: 'pending' },
    { key: 'in_progress', label: 'In Progress', value: summary?.in_progress ?? 0, color: '--color-status-in-progress', bgColor: '--color-status-in-progress-bg', status: 'in_progress' },
    { key: 'on_hold', label: 'On Hold', value: summary?.on_hold ?? 0, color: '--color-status-on-hold', bgColor: '--color-status-on-hold-bg', status: 'on_hold' },
    { key: 'completed', label: 'Completed', value: summary?.completed ?? 0, color: '--color-status-completed', bgColor: '--color-status-completed-bg', status: 'completed' },
    { key: 'cancelled', label: 'Cancelled', value: summary?.cancelled ?? 0, color: '--color-status-cancelled', bgColor: '--color-status-cancelled-bg', status: 'cancelled' },
    { key: 'overdue', label: 'Overdue', value: summary?.overdue ?? 0, color: '--color-danger', bgColor: '--color-danger-bg', status: '' }
  ];

  return (
    <div>
      <div className="page-header">
        <h2 className="page-title">Overview</h2>
      </div>
      <div className="summary-grid">
        {cards.map(card => (
          <div
            key={card.key}
            className="summary-card"
            onClick={() => card.status && handleCardClick(card.status)}
            style={{ cursor: card.status ? 'pointer' : 'default' }}
          >
            <div
              className="summary-card-icon"
              style={{ backgroundColor: `var(${card.bgColor})` }}
            >
              <svg
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke={`var(${card.color})`}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                {card.key === 'total' && (
                  <>
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <polyline points="22 4 12 14.01 9 11.01" />
                  </>
                )}
                {card.key === 'pending' && <circle cx="12" cy="12" r="10" />}
                {card.key === 'in_progress' && (
                  <>
                    <line x1="12" y1="2" x2="12" y2="6" />
                    <line x1="12" y1="18" x2="12" y2="22" />
                    <line x1="4.93" y1="4.93" x2="7.76" y2="7.76" />
                    <line x1="16.24" y1="16.24" x2="19.07" y2="19.07" />
                    <line x1="2" y1="12" x2="6" y2="12" />
                    <line x1="18" y1="12" x2="22" y2="12" />
                    <line x1="4.93" y1="19.07" x2="7.76" y2="16.24" />
                    <line x1="16.24" y1="7.76" x2="19.07" y2="4.93" />
                  </>
                )}
                {card.key === 'on_hold' && (
                  <>
                    <circle cx="12" cy="12" r="10" />
                    <line x1="10" y1="15" x2="10" y2="9" />
                    <line x1="14" y1="15" x2="14" y2="9" />
                  </>
                )}
                {card.key === 'completed' && (
                  <>
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                    <polyline points="22 4 12 14.01 9 11.01" />
                  </>
                )}
                {card.key === 'cancelled' && (
                  <>
                    <circle cx="12" cy="12" r="10" />
                    <line x1="15" y1="9" x2="9" y2="15" />
                    <line x1="9" y1="9" x2="15" y2="15" />
                  </>
                )}
                {card.key === 'overdue' && (
                  <>
                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                    <line x1="12" y1="9" x2="12" y2="13" />
                    <line x1="12" y1="17" x2="12.01" y2="17" />
                  </>
                )}
              </svg>
            </div>
            <div className="summary-card-value">{card.value}</div>
            <div className="summary-card-label">{card.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default DashboardPage;