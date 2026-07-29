import { useState, useEffect } from 'react';
import {
  Phone,
  Clock,
  AlertTriangle,
  Stethoscope,
  CheckCircle2,
  SkipForward,
  XCircle,
  Users,
} from 'lucide-react';
import {
  getQueues,
  getQueueEntries,
  updateQueueEntry,
  callNextPatient,
} from '../api-client';
import type { Queue, QueueEntryWithDetails, QueueEntryStatus, QueuePriority } from '../types';

function QueueManagement() {
  const [queues, setQueues] = useState<Queue[]>([]);
  const [selectedQueue, setSelectedQueue] = useState<string>('');
  const [queueEntries, setQueueEntries] = useState<QueueEntryWithDetails[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  useEffect(() => {
    loadQueues();
  }, []);

  useEffect(() => {
    loadQueueEntries();
    const interval = setInterval(loadQueueEntries, 10000);
    return () => clearInterval(interval);
  }, [selectedQueue]);

  const loadQueues = async () => {
    try {
      const data = await getQueues();
      setQueues(data);
      if (data.length > 0 && !selectedQueue) {
        setSelectedQueue(data[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load queues');
    }
  };

  const loadQueueEntries = async () => {
    try {
      setLoading(true);
      const data = await getQueueEntries({
        queue_id: selectedQueue || undefined,
        include_completed: false,
      });
      setQueueEntries(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load queue entries');
    } finally {
      setLoading(false);
    }
  };

  const handleCallNext = async (queueId: string) => {
    try {
      setActionLoading('call-next');
      await callNextPatient(queueId);
      await loadQueueEntries();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to call next patient');
    } finally {
      setActionLoading(null);
    }
  };

  const handleUpdateStatus = async (entryId: string, status: QueueEntryStatus) => {
    try {
      setActionLoading(entryId);
      await updateQueueEntry(entryId, { status });
      await loadQueueEntries();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update status');
    } finally {
      setActionLoading(null);
    }
  };

  const handleSetPriority = async (entryId: string, priority: QueuePriority) => {
    try {
      setActionLoading(entryId);
      await updateQueueEntry(entryId, { priority });
      await loadQueueEntries();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to update priority');
    } finally {
      setActionLoading(null);
    }
  };

  const getStatusBadge = (status: QueueEntryStatus) => {
    const statusMap: Record<string, { class: string; label: string }> = {
      WAITING: { class: 'badge-primary', label: 'Waiting' },
      CALLED: { class: 'badge-warning', label: 'Called' },
      IN_VITALS: { class: 'badge-teal', label: 'In Vitals' },
      WITH_DOCTOR: { class: 'badge-purple', label: 'With Doctor' },
      ON_HOLD: { class: 'badge-gray', label: 'On Hold' },
      COMPLETED: { class: 'badge-success', label: 'Completed' },
      SKIPPED: { class: 'badge-error', label: 'Skipped' },
      NO_SHOW: { class: 'badge-error', label: 'No Show' },
    };
    const badge = statusMap[status] || { class: 'badge-gray', label: status };
    return <span className={`badge ${badge.class}`}>{badge.label}</span>;
  };

  const getPriorityBadge = (priority: QueuePriority) => {
    const priorityMap: Record<string, { class: string; label: string }> = {
      EMERGENCY: { class: 'badge-error', label: 'Emergency' },
      SCHEDULED: { class: 'badge-primary', label: 'Scheduled' },
      WALK_IN: { class: 'badge-gray', label: 'Walk-In' },
    };
    const badge = priorityMap[priority] || { class: 'badge-gray', label: priority };
    return <span className={`badge ${badge.class}`}>{badge.label}</span>;
  };

  const formatWaitTime = (checkInTime: string): string => {
    const checkIn = new Date(checkInTime);
    const now = new Date();
    const diffMs = now.getTime() - checkIn.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 60) {
      return `${diffMins} min`;
    }
    const hours = Math.floor(diffMins / 60);
    const mins = diffMins % 60;
    return `${hours}h ${mins}m`;
  };

  const selectedQueueData = queues.find((q) => q.id === selectedQueue);

  // Group entries by status for display
  const waitingEntries = queueEntries.filter((e) => e.status === 'WAITING');
  const calledEntries = queueEntries.filter((e) => e.status === 'CALLED');
  const inProgressEntries = queueEntries.filter((e) =>
    ['IN_VITALS', 'WITH_DOCTOR'].includes(e.status)
  );

  return (
    <div>
      {/* Queue Selector */}
      <div className="filter-bar">
        <div className="filter-group" style={{ minWidth: '250px' }}>
          <label className="filter-label">Select Queue</label>
          <select
            className="form-select"
            value={selectedQueue}
            onChange={(e) => setSelectedQueue(e.target.value)}
          >
            <option value="">All Queues</option>
            {queues.map((queue) => (
              <option key={queue.id} value={queue.id}>
                {queue.name}
              </option>
            ))}
          </select>
        </div>

        {selectedQueue && (
          <div style={{ marginLeft: 'auto', alignSelf: 'flex-end' }}>
            <button
              className="btn btn-success btn-lg"
              onClick={() => handleCallNext(selectedQueue)}
              disabled={actionLoading === 'call-next' || waitingEntries.length === 0}
            >
              <Phone size={20} />
              {actionLoading === 'call-next' ? 'Calling...' : 'Call Next Patient'}
            </button>
          </div>
        )}
      </div>

      {/* Queue Stats */}
      {selectedQueueData && (
        <div className="stats-grid" style={{ marginBottom: 'var(--spacing-6)' }}>
          <div className="stat-card">
            <div className="stat-icon primary">
              <Users size={24} />
            </div>
            <div className="stat-content">
              <div className="stat-label">Waiting</div>
              <div className="stat-value">{waitingEntries.length}</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon warning">
              <Phone size={24} />
            </div>
            <div className="stat-content">
              <div className="stat-label">Called</div>
              <div className="stat-value">{calledEntries.length}</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon teal">
              <Stethoscope size={24} />
            </div>
            <div className="stat-content">
              <div className="stat-label">In Progress</div>
              <div className="stat-value">{inProgressEntries.length}</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon purple">
              <Clock size={24} />
            </div>
            <div className="stat-content">
              <div className="stat-label">Avg Service Time</div>
              <div className="stat-value">{selectedQueueData.avg_service_time_minutes} min</div>
            </div>
          </div>
        </div>
      )}

      {/* Queue Content */}
      {loading && queueEntries.length === 0 ? (
        <div className="loading-container">
          <div className="loading-spinner" />
        </div>
      ) : error ? (
        <div className="empty-state">
          <div className="empty-state-icon">
            <AlertTriangle size={32} />
          </div>
          <p className="empty-state-description">{error}</p>
        </div>
      ) : queueEntries.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">
              <Users size={32} />
            </div>
            <h3 className="empty-state-title">Queue is Empty</h3>
            <p className="empty-state-description">
              No patients are currently in this queue. Patients will appear here after check-in.
            </p>
          </div>
        </div>
      ) : (
        <div className="grid-2">
          {/* Waiting & Called */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Waiting & Called</h3>
              <span className="badge badge-primary">
                {waitingEntries.length + calledEntries.length}
              </span>
            </div>
            <div className="card-body" style={{ padding: 'var(--spacing-4)' }}>
              <div className="queue-list">
                {[...calledEntries, ...waitingEntries].map((entry) => (
                  <div
                    key={entry.id}
                    className={`queue-item ${entry.priority === 'EMERGENCY' ? 'emergency' : ''} ${
                      entry.status === 'CALLED' ? 'called' : ''
                    }`}
                  >
                    <div className="queue-token">{entry.token_number}</div>

                    <div className="queue-patient">
                      <div className="queue-patient-name">
                        {entry.patient_name}
                      </div>
                      <div className="queue-patient-info">
                        Appointment: {entry.appointment_time || 'N/A'}
                        {' • '}
                        {getPriorityBadge(entry.priority)}
                      </div>
                    </div>

                    <div className="queue-wait">
                      <div className="queue-wait-label">Wait Time</div>
                      <div className="queue-wait-time">
                        {formatWaitTime(entry.check_in_time)}
                      </div>
                    </div>

                    <div className="queue-actions">
                      {entry.status === 'WAITING' && (
                        <>
                          <button
                            className="btn btn-primary btn-sm"
                            onClick={() => handleUpdateStatus(entry.id, 'CALLED')}
                            disabled={actionLoading === entry.id}
                            title="Call Patient"
                          >
                            <Phone size={14} />
                          </button>
                          {entry.priority !== 'EMERGENCY' && (
                            <button
                              className="btn btn-danger btn-sm"
                              onClick={() => handleSetPriority(entry.id, 'EMERGENCY')}
                              disabled={actionLoading === entry.id}
                              title="Mark Emergency"
                            >
                              <AlertTriangle size={14} />
                            </button>
                          )}
                        </>
                      )}
                      {entry.status === 'CALLED' && (
                        <>
                          <button
                            className="btn btn-teal btn-sm"
                            onClick={() => handleUpdateStatus(entry.id, 'IN_VITALS')}
                            disabled={actionLoading === entry.id}
                            title="Start Vitals"
                            style={{
                              background: 'var(--color-teal-600)',
                              color: 'white',
                            }}
                          >
                            <Stethoscope size={14} />
                          </button>
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => handleUpdateStatus(entry.id, 'NO_SHOW')}
                            disabled={actionLoading === entry.id}
                            title="Mark No Show"
                          >
                            <XCircle size={14} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}

                {waitingEntries.length === 0 && calledEntries.length === 0 && (
                  <div className="empty-state" style={{ padding: 'var(--spacing-6)' }}>
                    <p className="empty-state-description">No patients waiting</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* In Progress */}
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">In Progress</h3>
              <span className="badge badge-teal">{inProgressEntries.length}</span>
            </div>
            <div className="card-body" style={{ padding: 'var(--spacing-4)' }}>
              <div className="queue-list">
                {inProgressEntries.map((entry) => (
                  <div key={entry.id} className="queue-item">
                    <div className="queue-token">{entry.token_number}</div>

                    <div className="queue-patient">
                      <div className="queue-patient-name">
                        {entry.patient_name}
                      </div>
                      <div className="queue-patient-info">
                        {entry.doctor_name}
                        {' • '}
                        {getStatusBadge(entry.status)}
                      </div>
                    </div>

                    <div className="queue-wait">
                      <div className="queue-wait-label">Total Time</div>
                      <div className="queue-wait-time">
                        {formatWaitTime(entry.check_in_time)}
                      </div>
                    </div>

                    <div className="queue-actions">
                      {entry.status === 'IN_VITALS' && (
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => handleUpdateStatus(entry.id, 'WITH_DOCTOR')}
                          disabled={actionLoading === entry.id}
                          title="Send to Doctor"
                          style={{
                            background: 'var(--color-purple-600)',
                            color: 'white',
                          }}
                        >
                          <Stethoscope size={14} />
                        </button>
                      )}
                      {entry.status === 'WITH_DOCTOR' && (
                        <button
                          className="btn btn-success btn-sm"
                          onClick={() => handleUpdateStatus(entry.id, 'COMPLETED')}
                          disabled={actionLoading === entry.id}
                          title="Mark Complete"
                        >
                          <CheckCircle2 size={14} />
                        </button>
                      )}
                      <button
                        className="btn btn-ghost btn-sm"
                        onClick={() => handleUpdateStatus(entry.id, 'SKIPPED')}
                        disabled={actionLoading === entry.id}
                        title="Skip"
                      >
                        <SkipForward size={14} />
                      </button>
                    </div>
                  </div>
                ))}

                {inProgressEntries.length === 0 && (
                  <div className="empty-state" style={{ padding: 'var(--spacing-6)' }}>
                    <p className="empty-state-description">No patients in progress</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Queue Status Legend */}
      <div className="card" style={{ marginTop: 'var(--spacing-6)' }}>
        <div className="card-body">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-6)' }}>
            <div>
              <strong style={{ fontSize: 'var(--font-size-sm)', marginBottom: 'var(--spacing-2)', display: 'block' }}>
                Status Flow
              </strong>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)', flexWrap: 'wrap' }}>
                <span className="badge badge-primary">Waiting</span>
                <span style={{ color: 'var(--text-tertiary)' }}>→</span>
                <span className="badge badge-warning">Called</span>
                <span style={{ color: 'var(--text-tertiary)' }}>→</span>
                <span className="badge badge-teal">In Vitals</span>
                <span style={{ color: 'var(--text-tertiary)' }}>→</span>
                <span className="badge badge-purple">With Doctor</span>
                <span style={{ color: 'var(--text-tertiary)' }}>→</span>
                <span className="badge badge-success">Completed</span>
              </div>
            </div>
            <div>
              <strong style={{ fontSize: 'var(--font-size-sm)', marginBottom: 'var(--spacing-2)', display: 'block' }}>
                Priority Levels
              </strong>
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--spacing-2)' }}>
                <span className="badge badge-error">Emergency</span>
                <span className="badge badge-primary">Scheduled</span>
                <span className="badge badge-gray">Walk-In</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default QueueManagement;
