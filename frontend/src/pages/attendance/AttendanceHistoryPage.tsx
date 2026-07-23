import { useState, useEffect } from 'react';
import { api } from '../../api-client';
import type { Class, Attendance } from '../../types';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Badge from '../../components/common/Badge';

export default function AttendanceHistoryPage() {
  const [classes, setClasses] = useState<Class[]>([]);
  const [records, setRecords] = useState<Attendance[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedClass, setSelectedClass] = useState('');
  const [selectedSection, setSelectedSection] = useState('');
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => {
    fetchClasses();
  }, []);

  useEffect(() => {
    if (selectedClass && selectedSection) fetchAttendance();
  }, [selectedClass, selectedSection, startDate, endDate]);

  const fetchClasses = async () => {
    try {
      const response = await api.getClasses();
      setClasses(response.items || []);
    } catch (error) {
      console.error('Failed to fetch classes:', error);
    }
  };

  const fetchAttendance = async () => {
    setIsLoading(true);
    try {
      const response = await api.getAttendance({
        class_id: selectedClass,
        section_id: selectedSection,
      });
      setRecords(response.items || []);
    } catch (error) {
      console.error('Failed to fetch attendance:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const selectedClassObj = classes.find((c) => c.id === selectedClass);

  return (
    <div className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Attendance History</h1>
          <p className="page-subtitle">View past attendance records</p>
        </div>
      </div>
      <div className="card mb-6">
        <div className="card-body">
          <div className="filters-row">
            <div className="filter-group">
              <label className="form-label">Start Date</label>
              <input
                type="date"
                className="form-input"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            <div className="filter-group">
              <label className="form-label">End Date</label>
              <input
                type="date"
                className="form-input"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
            <div className="filter-group">
              <label className="form-label">Class</label>
              <select
                className="form-select"
                value={selectedClass}
                onChange={(e) => {
                  setSelectedClass(e.target.value);
                  setSelectedSection('');
                }}
              >
                <option value="">Select Class</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="filter-group">
              <label className="form-label">Section</label>
              <select
                className="form-select"
                value={selectedSection}
                onChange={(e) => setSelectedSection(e.target.value)}
                disabled={!selectedClass}
              >
                <option value="">Select Section</option>
                {selectedClassObj?.sections.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-body" style={{ padding: 0 }}>
          {isLoading ? (
            <div className="loading-container">
              <LoadingSpinner />
            </div>
          ) : records.length > 0 ? (
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Class</th>
                    <th>Subject</th>
                    <th>Teacher</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {records.map((record) => (
                    <tr key={record.id}>
                      <td>{record.date}</td>
                      <td>
                        {record.class_name || '-'} {record.section_name || ''}
                      </td>
                      <td>{record.subject_name || '-'}</td>
                      <td>{record.teacher_name || '-'}</td>
                      <td>
                        <Badge variant={record.is_locked ? 'gray' : 'success'}>
                          {record.is_locked ? 'Locked' : 'Active'}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">
              <p>Select class and section to view attendance history</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
