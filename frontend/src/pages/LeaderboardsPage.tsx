import React, { useState, useEffect } from 'react';
import DataTable from '../components/DataTable';
import type { Column } from '../components/DataTable';
import type { LeaderboardEntry, LeaderboardsListParams, LeaderboardCategory, Biome, Region } from '../types';
import { LEADERBOARD_CATEGORY_OPTIONS, BIOME_OPTIONS, REGION_OPTIONS } from '../types';
import { get_leaderboards } from '../api-client';

export default function LeaderboardsPage() {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<LeaderboardsListParams>({ category: 'daily' });

  const loadLeaderboards = async (params: LeaderboardsListParams = {}) => {
    try {
      setLoading(true);
      const response = await get_leaderboards(params);
      setEntries(response.items);
      setError(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLeaderboards(filters);
  }, [filters]);

  const formatDuration = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  const columns: Column<LeaderboardEntry>[] = [
    {
      key: 'rank',
      header: 'Rank',
      render: (value) => `#${value}`
    },
    {
      key: 'username',
      header: 'Player',
      render: (value, row) => (
        <span>
          {value}
          {row.verified && <span className="verified-icon"></span>}
        </span>
      )
    },
    {
      key: 'score',
      header: 'Score',
      render: (value) => Number(value).toLocaleString()
    },
    {
      key: 'duration',
      header: 'Duration',
      render: (value) => <span className="duration">{formatDuration(Number(value))}</span>
    },
    {
      key: 'biome',
      header: 'Biome',
      render: (value) => String(value).charAt(0).toUpperCase() + String(value).slice(1)
    },
    {
      key: 'category',
      header: 'Category',
      render: (value) => String(value).charAt(0).toUpperCase() + String(value).slice(1)
    },
    {
      key: 'region',
      header: 'Region',
      render: (value) => String(value).toUpperCase()
    },
    {
      key: 'verified',
      header: 'Verified',
      render: (value) => value ? '✓' : '✗'
    },
    {
      key: 'achieved_at',
      header: 'Achieved',
      render: (value) => new Date(String(value)).toLocaleDateString()
    }
  ];

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">Leaderboards</h2>
        <button className="btn btn-secondary" onClick={() => loadLeaderboards(filters)}>
          🔄 Refresh
        </button>
      </div>

      <div className="card-body">
        <div className="filters">
          <div className="filter-group">
            <label className="filter-label">Category</label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              {LEADERBOARD_CATEGORY_OPTIONS.map(category => (
                <button
                  key={category}
                  className={`btn btn-sm ${filters.category === category ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setFilters(prev => ({ ...prev, category }))}
                >
                  {category.charAt(0).toUpperCase() + category.slice(1)}
                </button>
              ))}
            </div>
          </div>
          <div className="filter-group">
            <label className="filter-label">Region</label>
            <select
              className="select"
              value={filters.region || 'global'}
              onChange={(e) => setFilters(prev => ({ ...prev, region: e.target.value as Region }))}
            >
              {REGION_OPTIONS.map(region => (
                <option key={region} value={region}>{region.toUpperCase()}</option>
              ))}
            </select>
          </div>
          <div className="filter-group">
            <label className="filter-label">Biome</label>
            <select
              className="select"
              value={filters.biome || ''}
              onChange={(e) => setFilters(prev => ({ ...prev, biome: e.target.value as Biome || undefined }))}
            >
              <option value="">All</option>
              {BIOME_OPTIONS.map(biome => (
                <option key={biome} value={biome}>{biome}</option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="loading">Loading leaderboard...</div>
        ) : error ? (
          <div className="error">Error: {error}</div>
        ) : (
          <DataTable data={entries} columns={columns} emptyMessage="No leaderboard entries" />
        )}
      </div>
    </div>
  );
}