import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { get_section_roster, get_course_section } from '../api-client';
import type { SectionRosterResponse, CourseSectionResponse } from '../types';
import DataTable, { Column } from '../components/DataTable';
export default function RosterPage() {
  const { sectionId } = useParams<{ sectionId: string }>();
  const navigate = useNavigate();
  const [section, setSection] = useState<CourseSectionResponse | null>(null);
  const [roster, setRoster] = useState<SectionRosterResponse | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!sectionId) return;
    const load = async () => {
      try {
        const [s, r] = await Promise.all([get_course_section(sectionId), get_section_roster(sectionId)]);
        setSection(s);
        setRoster(r);
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    };
    load();
  }, [sectionId]);
  type RosterStudent = SectionRosterResponse['students'][number];
  const columns: Column<RosterStudent>[] = [
    { key: 'student_number', header: 'Student #' },
    { key: 'first_name', header: 'Name', render: (_, row) => `${row.first_name} ${row.last_name}` },
    { key: 'email', header: 'Email' },
    { key: 'status', header: 'Status', render: v => <span className={`status-badge status-${v}`}>{String(v)}</span> },
    { key: 'registration_date', header: 'Registered', render: v => new Date(String(v)).toLocaleDateString() },
    { key: 'waitlist_position', header: 'Waitlist #', render: v => v !== null ? String(v) : '—' }
  ];
  if (loading) return <div className="loading"><div className="spinner"></div></div>;
  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Section Roster</h1>
          <p className="page-subtitle">{section ? `${section.course_code} - ${section.section_number} | ${section.term_name}` : ''}</p>
        </div>
        <button className="btn btn-secondary" onClick={() => navigate(-1)}>← Back</button>
      </div>
      <div className="card">
        <DataTable data={roster?.students || []} columns={columns} loading={loading} emptyMessage="No students enrolled." />
      </div>
    </div>
  );
}