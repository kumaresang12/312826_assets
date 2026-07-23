import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, Eye, Calendar, Filter } from 'lucide-react';
import { DataTable } from '../../components/DataTable';
import { Pagination } from '../../components/Pagination';
import { Badge } from '../../components/Badge';
import { getAttendanceHistory, getClasses, getSubjects } from '../../api-client';
import { AttendanceRecord, ClassOut, Subject } from '../../types';
import { useNotification } from '../../context/NotificationContext';

const PAGE_SIZE = 20;

export function AttendanceHistoryPage() {
  const navigate = useNavigate();
  const { showNotification } = useNotification();
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [classes, setClasses] = useState<ClassOut[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [classFilter, setClassFilter] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    loadOptions();
  }, []);

  useEffect(() => {
    loadRecords();
  }, [classFilter, subjectFilter, dateFrom, dateTo]);

  async function loadOptions() {
    try {
      const [classesData, subjectsData] = await Promise.all([
        getClasses(),
        getSubjects(),
      ]);
      setClasses(classesData);
      setSubjects(subjectsData);
    } catch (error) {
      showNotification('Failed to load options', 'error');
    }
  }

  async function loadRecords() {
    setIsLoading(true);
    try {
      const data = await getAttendanceHistory({
        class_id: classFilter || undefined,
        subject_id: subjectFilter || undefined,
        start_date: dateFrom || undefined,
        end_date: dateTo || undefined,
      });
      setRecords(data);
    } catch (error) {
      showNotification('Failed to load attendance history', 'error');
    } finally {
      setIsLoading(false);
    }
  }

  const totalPages = Math.ceil(records.length / PAGE_SIZE);
  const paginatedRecords = records.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE
  );

  const columns = [
    {
      key: 'date',
      label: 'Date',
      sortable: true,
      render: (record: AttendanceRecord) => (
        <span>{new Date(record.date).toLocaleDateString()}</span>
      ),
    },
    {
      key: 'class_name',
      label: 'Class',
      sortable: true,
      render: (record: AttendanceRecord) => `${record.class_name} - ${record.section}`,
    },
    {
      key: 'subject_name',
      label: 'Subject',
      sortable: true,
    },
    {
      key: 'entries',
      label: 'Summary',
      render: (record: AttendanceRecord) => {
        const present = record.entries.filter((e) => e.status === 'present').length;
        const absent = record.entries.filter((e) => e.status === 'absent').length;
        const total = record.entries.length;
        return (
          <div className="flex gap-2">
            <Badge variant="success">{present} Present</Badge>
            <Badge variant="error">{absent} Absent</Badge>
            <span style={{ color: 'var(--color-text-muted)' }}>/ {total}</span>
          </div>
        );
      },
    },
    {
      key: 'submitted_by',
      label: 'Submitted By',
    },
    {
      key: 'is_locked',
      label: 'Status',
      render: (record: AttendanceRecord) =>
        record.is_locked ? (
          <Badge variant="gray">Locked</Badge>
        ) : (
          <Badge variant="success">Open</Badge>
        ),
    },
    {
      key: 'actions',
      label: 'Actions',
      width: '80px',
      render: (record: AttendanceRecord) => (
        <button
          className="btn btn-ghost btn-icon btn-sm"
          onClick={() => navigate(`/attendance/${record.id}`)}
          title="View Details"
        >
          <Eye size={16} />
        </button>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Attendance History</h1>
          <p className="page-subtitle">View and manage attendance records</p>
        </div>
        <Link to="/attendance/take" className="btn btn-primary">
          <Calendar size={16} />
          Take Attendance
        </Link>
      </div>

      <div className="card">
        <div className="card-body">
          <div className="filters-row">
            <select
              className="form-select"
              value={classFilter}
              onChange={(e) => {
                setClassFilter(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="">All Classes</option>
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.name}
                </option>
              ))}
            </select>

            <select
              className="form-select"
              value={subjectFilter}
              onChange={(e) => {
                setSubjectFilter(e.target.value);
                setCurrentPage(1);
              }}
            >
              <option value="">All Subjects</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>

            <input
              type="date"
              className="form-input"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="From Date"
            />

            <input
              type="date"
              className="form-input"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="To Date"
            />

            <button
              className="btn btn-secondary"
              onClick={() => {
                setClassFilter('');
                setSubjectFilter('');
                setDateFrom('');
                setDateTo('');
                setCurrentPage(1);
              }}
            >
              Clear Filters
            </button>
          </div>

          <DataTable
            columns={columns}
            data={paginatedRecords}
            keyField="id"
            isLoading={isLoading}
            emptyMessage="No attendance records found"
            onRowClick={(record) => navigate(`/attendance/${record.id}`)}
          />

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={records.length}
            pageSize={PAGE_SIZE}
            onPageChange={setCurrentPage}
          />
        </div>
      </div>
    </div>
  );
}
