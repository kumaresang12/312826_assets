import React, { useState, useEffect } from 'react';
import { get_profiles } from '../api-client';
import DataTable from '../components/DataTable';
import type { ProfileResponse, ProfileListParams } from '../types';
import { YEAR_LEVEL_OPTIONS } from '../types';

export default function ProfilesPage() {
  const [profiles, setProfiles] = useState<ProfileResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<ProfileListParams>({});

  useEffect(() => {
    loadProfiles();
  }, [filters]);

  const loadProfiles = async () => {
    try {
      setLoading(true);
      const response = await get_profiles(filters);
      setProfiles(response.items);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    {
      key: 'first_name' as keyof ProfileResponse,
      header: 'Student Name',
      render: (_: string, row: ProfileResponse) => `${row.first_name} ${row.last_name}`,
    },
    { key: 'student_id' as keyof ProfileResponse, header: 'Student ID' },
    { key: 'program' as keyof ProfileResponse, header: 'Program' },
    { key: 'year_level' as keyof ProfileResponse, header: 'Year Level' },
    { key: 'phone' as keyof ProfileResponse, header: 'Phone' },
    { key: 'created_at' as keyof ProfileResponse, header: 'Created' },
  ];

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Student Profiles</h1>
      </div>

      {error && <div className="error">{error}</div>}

      <div className="card">
        <div className="card-body">
          <div className="filters">
            <div className="form-group">
              <label className="form-label">Search</label>
              <input
                type="text"
                className="form-input"
                value={filters.search || ''}
                onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                placeholder="Search profiles..."
              />
            </div>
            <div className="form-group">
              <label className="form-label">Program</label>
              <input
                type="text"
                className="form-input"
                value={filters.program || ''}
                onChange={(e) => setFilters({ ...filters, program: e.target.value })}
                placeholder="Filter by program..."
              />
            </div>
            <div className="form-group">
              <label className="form-label">Year Level</label>
              <select
                className="form-select"
                value={filters.year_level || ''}
                onChange={(e) => setFilters({ ...filters, year_level: e.target.value })}
              >
                <option value="">All Levels</option>
                {YEAR_LEVEL_OPTIONS.map(level => (
                  <option key={level} value={level}>{level}</option>
                ))}
              </select>
            </div>
          </div>

          <DataTable
            data={profiles}
            columns={columns}
            loading={loading}
            emptyMessage="No profiles found"
          />
        </div>
      </div>
    </div>
  );
}