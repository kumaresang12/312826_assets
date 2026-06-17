import { useState, useEffect } from 'react';
import { list_team_members } from '../api-client';
import { TeamMemberResponse, TeamMemberListParams } from '../types';
export default function TeamMembersPage() {
  const [members, setMembers] = useState<TeamMemberResponse[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<TeamMemberListParams>({ search: '', page: 1, page_size: 50 });
  const [debounceTimer, setDebounceTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await list_team_members(filters);
        setMembers(res.items);
        setTotal(res.total);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [filters]);
  const handleSearchChange = (value: string) => {
    if (debounceTimer) clearTimeout(debounceTimer);
    const timer = setTimeout(() => {
      setFilters(f => ({ ...f, search: value, page: 1 }));
    }, 300);
    setDebounceTimer(timer);
  };
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Team Members</h1>
      </div>
      <div className="filters-bar">
        <div className="filter-group">
          <label className="filter-label">Search</label>
          <input
            type="text"
            className="filter-input"
            placeholder="Search by name or email..."
            defaultValue={filters.search}
            onChange={e => handleSearchChange(e.target.value)}
          />
        </div>
      </div>
      <div className="card">
        {loading ? (
          <div style={{ padding: 20 }}>
            {[...Array(5)].map((_, i) => <div key={i} className="skeleton skeleton-row" />)}
          </div>
        ) : members.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">👥</div>
            <div className="empty-title">No team members found</div>
            <div className="empty-text">Team members will appear here when available</div>
          </div>
        ) : (
          <div style={{ padding: 20 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
              {members.map(member => (
                <div key={member.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 12, background: 'var(--color-bg)', borderRadius: 'var(--radius-md)' }}>
                  {member.avatar_url ? (
                    <img src={member.avatar_url} alt={member.name} style={{ width: 40, height: 40, borderRadius: '50%' }} />
                  ) : (
                    <span className="avatar" style={{ width: 40, height: 40, fontSize: 14 }}>
                      {member.name.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <div>
                    <div style={{ fontWeight: 500 }}>{member.name}</div>
                    <div style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>{member.email}</div>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 16, fontSize: 14, color: 'var(--color-text-secondary)' }}>
              Showing {members.length} of {total} team members
            </div>
          </div>
        )}
      </div>
    </div>
  );
}