import { CheckCircle, Clock, XCircle, MinusCircle } from 'lucide-react';

interface ScheduleItem {
  period_number: number;
  start_time: string;
  end_time: string;
  subject_name: string;
  class_name: string;
  section_name: string;
  room?: string;
  attendance_status: string;
}

interface TodayScheduleProps {
  schedule: ScheduleItem[];
}

export function TodaySchedule({ schedule }: TodayScheduleProps) {
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'complete':
        return <CheckCircle size={16} style={{ color: 'var(--color-success-500)' }} />;
      case 'pending':
        return <Clock size={16} style={{ color: 'var(--color-warning-500)' }} />;
      case 'missed':
        return <XCircle size={16} style={{ color: 'var(--color-danger-500)' }} />;
      default:
        return <MinusCircle size={16} style={{ color: 'var(--color-gray-400)' }} />;
    }
  };

  if (schedule.length === 0) {
    return <p className="text-muted">No classes scheduled for today</p>;
  }

  return (
    <div className="schedule-timeline">
      {schedule.map((item, index) => (
        <div key={index} className="schedule-item">
          <div className="schedule-time">
            <span className="time-start">{item.start_time}</span>
            <span className="time-end">{item.end_time}</span>
          </div>
          <div className="schedule-content">
            <div className="schedule-header">
              <span className="schedule-period">Period {item.period_number}</span>
              {getStatusIcon(item.attendance_status)}
            </div>
            <div className="schedule-subject">{item.subject_name}</div>
            <div className="schedule-class">{item.class_name} - {item.section_name}</div>
            {item.room && <div className="schedule-room">{item.room}</div>}
          </div>
        </div>
      ))}
    </div>
  );
}
