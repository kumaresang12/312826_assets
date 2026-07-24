import { useState, useEffect } from 'react';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card, CardHeader, CardBody } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Loading } from '../../components/ui/Spinner';
import { settingsApi } from '../../api-client';
import { useNotifications } from '../../contexts/NotificationContext';
import type { SchoolSettings, AttendanceRules, ApiError } from '../../types';

export function SettingsPage() {
  const [schoolSettings, setSchoolSettings] = useState<SchoolSettings | null>(null);
  const [attendanceRules, setAttendanceRules] = useState<AttendanceRules | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingSchool, setSavingSchool] = useState(false);
  const [savingRules, setSavingRules] = useState(false);
  const { showError, showSuccess } = useNotifications();

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const [school, rules] = await Promise.all([
          settingsApi.getSchool(),
          settingsApi.getAttendanceRules(),
        ]);
        setSchoolSettings(school);
        setAttendanceRules(rules);
      } catch (err) {
        const error = err as ApiError;
        showError('Failed to load settings', error.detail);
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, [showError]);

  const handleSchoolChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setSchoolSettings((prev: SchoolSettings | null) => prev ? { ...prev, [name]: value } : null);
  };

  const handleRulesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;
    setAttendanceRules((prev: AttendanceRules | null) => prev ? {
      ...prev,
      [name]: type === 'number' ? parseInt(value) || 0 : value,
    } : null);
  };

  const saveSchoolSettings = async () => {
    if (!schoolSettings) return;
    setSavingSchool(true);
    try {
      const updated = await settingsApi.updateSchool(schoolSettings);
      setSchoolSettings(updated);
      showSuccess('School settings saved');
    } catch (err) {
      const error = err as ApiError;
      showError('Failed to save settings', error.detail);
    } finally {
      setSavingSchool(false);
    }
  };

  const saveAttendanceRules = async () => {
    if (!attendanceRules) return;
    setSavingRules(true);
    try {
      const updated = await settingsApi.updateAttendanceRules(attendanceRules);
      setAttendanceRules(updated);
      showSuccess('Attendance rules saved');
    } catch (err) {
      const error = err as ApiError;
      showError('Failed to save rules', error.detail);
    } finally {
      setSavingRules(false);
    }
  };

  if (loading) return <Loading />;

  return (
    <div>
      <PageHeader
        title="Settings"
        description="Configure system settings"
        breadcrumbs={[{ label: 'Dashboard', path: '/' }, { label: 'Settings' }]}
      />

      <div className="flex flex-col gap-4">
        <Card>
          <CardHeader>School Information</CardHeader>
          <CardBody>
            {schoolSettings && (
              <>
                <div className="grid-2">
                  <Input
                    label="School Name"
                    name="school_name"
                    value={schoolSettings.school_name}
                    onChange={handleSchoolChange}
                  />
                  <Input
                    label="Timezone"
                    name="timezone"
                    value={schoolSettings.timezone}
                    onChange={handleSchoolChange}
                  />
                </div>
                <div className="mt-4">
                  <Input
                    label="Address"
                    name="address"
                    value={schoolSettings.address || ''}
                    onChange={handleSchoolChange}
                  />
                </div>
                <div className="mt-4" style={{ textAlign: 'right' }}>
                  <Button onClick={saveSchoolSettings} loading={savingSchool}>
                    Save School Settings
                  </Button>
                </div>
              </>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>Attendance Rules</CardHeader>
          <CardBody>
            {attendanceRules && (
              <>
                <div className="grid-2">
                  <Input
                    label="Late Threshold (minutes)"
                    type="number"
                    name="late_threshold_minutes"
                    value={attendanceRules.late_threshold_minutes.toString()}
                    onChange={handleRulesChange}
                  />
                  <Input
                    label="Half Day Threshold Time"
                    type="time"
                    name="half_day_threshold_time"
                    value={attendanceRules.half_day_threshold_time}
                    onChange={handleRulesChange}
                  />
                </div>
                <div className="grid-2 mt-4">
                  <Input
                    label="Attendance Lock Time"
                    type="time"
                    name="attendance_lock_time"
                    value={attendanceRules.attendance_lock_time}
                    onChange={handleRulesChange}
                  />
                  <Input
                    label="Attendance Threshold (%)"
                    type="number"
                    name="attendance_threshold_percentage"
                    value={attendanceRules.attendance_threshold_percentage.toString()}
                    onChange={handleRulesChange}
                  />
                </div>
                <div className="mt-4" style={{ textAlign: 'right' }}>
                  <Button onClick={saveAttendanceRules} loading={savingRules}>
                    Save Attendance Rules
                  </Button>
                </div>
              </>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
