import { useState, useEffect } from 'react';
import DataTable, { Column } from '../components/DataTable';
import { get_at_risk_students, generate_report, list_students, list_courses } from '../api-client';
import type { AtRiskStudent, AtRiskStudentListParams, ReportRequest, StudentResponse, CourseResponse } from '../types';
import { REPORT_TYPE_OPTIONS, REPORT_FORMAT_OPTIONS } from '../types';
export default function AtRiskStudentsPage() {
  const [students, setStudents] = useState<AtRiskStudent[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [pages, setPages] = useState(0);
  const [threshold, setThreshold] = useState(75);
  const [loading, setLoading] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [allStudents, setAllStudents] = useState<StudentResponse[]>([]);
  const [allCourses, setAllCourses] = useState<CourseResponse[]>([]);
  const [reportForm, setReportForm] = useState<ReportRequest>({
    report_type: 'at_risk_analysis',
    format: 'pdf',
    date_from: null,
    date_to: null,
    student_ids: null,
    course_ids: null
  });
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    loadData();
  }, [threshold, page]);
  useEffect(() => {
    loadStudents();
    loadCourses();
  }, []);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => setToast(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  const loadData = async () => {
    setLoading(true);
    try {
      const result = await get_at_risk_students({ threshold, page, page_size: pageSize });
      setStudents(result.items);
      setTotal(result.total);
      setPages(result.pages);
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const loadStudents = async () => {
    try {
      const result = await list_students({ page_size: 100 });
      setAllStudents(result.items);
    } catch (e) {
      console.error(e);
    }
  };
  const loadCourses = async () => {
    try {
      const result = await list_courses({ page_size: 100 });
      setAllCourses(result.items);
    } catch (e) {
      console.error(e);
    }
  };
  const handleGenerateReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await generate_report(reportForm);
      setShowReportModal(false);
      setToast('Report generation started');
    } catch (e) {
      setToast((e as Error).message);
    } finally {
      setLoading(false);
    }
  };
  const getRiskScoreClass = (score: number) => {
    if (score > 70) return 'risk-score-high';
    if (score >= 40) return 'risk-score-medium';
    return 'risk-score-low';
  };
  const getAttendanceRateClass = (rate: number) => {
    if (rate > 85) return 'attendance-rate-high';
    if (rate >= 75) return 'attendance-rate-medium';
    return 'attendance-rate-low';
  };
  const columns: Column<AtRiskStudent>[] = [
    { key: 'student_id', header: 'Student ID' },
    { key: 'last_name', header: 'Last Name' },
    { key: 'first_name', header: 'First Name' },
    {
      key: 'program',
      header: 'Program',
      render: (val) => val || '—'
    },
    {
      key: 'attendance_rate',
      header: 'Attendance',
      render: (val) => (
        <span className={`attendance-rate ${getAttendanceRateClass(Number(val))}`}>
          {Number(val).toFixed(2)}%
        </span>
      )
    },
    {
      key: 'risk_score',
      header: 'Risk Score',
      render: (val) => (
        <span className={`risk-score ${getRiskScoreClass(Number(val))}`}>
          {val}
        </span>
      )
    },
    {
      key: 'last_attended',
      header: 'Last Attended',
      render: (val) => val || '—'
    }
  ];
  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">At-Risk Students</h1>
        <button className="button button-primary" onClick={() => setShowReportModal(true)}>Generate Report</button>
      </div>
      <div className="filters-bar">
        <div className="form-field">
          <label className="form-label">Threshold (%)</label>
          <input
            type="number"
            className="form-input"
            value={threshold}
            onChange={(e) => setThreshold(Number(e.target.value))}
            min={0}
            max={100}
          />
        </div>
      </div>
      {loading ? (
        <div className="loading"><div className="spinner"></div></div>
      ) : (
        <DataTable
          data={students}
          columns={columns}
          page={page}
          pageSize={pageSize}
          total={total}
          pages={pages}
          onPageChange={setPage}
        />
      )}
      {showReportModal && (
        <div className="modal-overlay" onClick={() => setShowReportModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 className="modal-title">Generate Report</h2>
              <button className="modal-close" onClick={() => setShowReportModal(false)}>×</button>
            </div>
            <form onSubmit={handleGenerateReport}>
              <div className="modal-body">
                <div className="form-field">
                  <label className="form-label">Report Type *</label>
                  <select
                    className="form-select"
                    value={reportForm.report_type}
                    onChange={(e) => setReportForm({ ...reportForm, report_type: e.target.value as ReportRequest['report_type'] })}
                    required
                  >
                    {REPORT_TYPE_OPTIONS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-field">
                  <label className="form-label">Format *</label>
                  <select
                    className="form-select"
                    value={reportForm.format}
                    onChange={(e) => setReportForm({ ...reportForm, format: e.target.value as ReportRequest['format'] })}
                    required
                  >
                    {REPORT_FORMAT_OPTIONS.map(f => <option key={f} value={f}>{f}</option>)}
                  </select>
                </div>
                <div className="form-field">
                  <label className="form-label">Date From</label>
                  <input
                    type="date"
                    className="form-input"
                    onChange={(e) => setReportForm({ ...reportForm, date_from: e.target.value || null })}
                  />
                </div>
                <div className="form-field">
                  <label className="form-label">Date To</label>
                  <input
                    type="date"
                    className="form-input"
                    onChange={(e) => setReportForm({ ...reportForm, date_to: e.target.value || null })}
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="button button-secondary" onClick={() => setShowReportModal(false)}>Cancel</button>
                <button type="submit" className="button button-primary" disabled={loading}>Generate</button>
              </div>
            </form>
          </div>
        </div>
      )}
      {toast && (
        <div className={`toast ${toast.includes('success') ? 'toast-success' : 'toast-error'}`}>
          <div className="toast-message">{toast}</div>
        </div>
      )}
    </div>
  );
}