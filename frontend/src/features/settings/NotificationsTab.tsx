import { useState, useEffect } from "react";
import { settingsApi } from "../../api-client";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { NotificationPrefsOut } from "../../types";
import { SkeletonLoader } from "../../components/shared";

interface NotificationSetting {
  key: keyof NotificationPrefsOut;
  label: string;
  description: string;
}

const NOTIFICATION_SETTINGS: NotificationSetting[] = [
  {
    key: "newRequestCreated",
    label: "New Request Created",
    description: "Receive notifications when a new request is submitted",
  },
  {
    key: "statusChanged",
    label: "Status Changed",
    description: "Receive notifications when a request status is updated",
  },
  {
    key: "commentAdded",
    label: "Comment Added",
    description: "Receive notifications when a comment is added to your requests",
  },
  {
    key: "slaBreached",
    label: "SLA Breached",
    description: "Receive notifications when an SLA is about to breach or has breached",
  },
  {
    key: "assigned",
    label: "Assigned to You",
    description: "Receive notifications when a request is assigned to you",
  },
];

export function NotificationsTab() {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [prefs, setPrefs] = useState<NotificationPrefsOut | null>(null);

  useEffect(() => {
    if (user) {
      loadPrefs();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const loadPrefs = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const data = await settingsApi.getNotifications(user.id);
      setPrefs(data);
    } catch {
      addToast("error", "Failed to load notification preferences");
    } finally {
      setLoading(false);
    }
  };

  const handleToggle = async (key: keyof NotificationPrefsOut) => {
    if (!user || !prefs) return;
    
    const newValue = !prefs[key];
    setPrefs({ ...prefs, [key]: newValue });
    
    setSaving(true);
    try {
      await settingsApi.patchNotifications(user.id, { [key]: newValue });
    } catch {
      // Revert on error
      setPrefs({ ...prefs, [key]: !newValue });
      addToast("error", "Failed to update preference");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="card">
        <div className="card-header">
          <h3>Notification Preferences</h3>
        </div>
        <div className="card-body">
          <SkeletonLoader rows={5} />
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="card-header">
        <h3>Notification Preferences</h3>
      </div>
      <div className="card-body">
        <div className="notification-list">
          {NOTIFICATION_SETTINGS.map((setting) => (
            <div key={setting.key} className="notification-item">
              <div className="notification-info">
                <h4>{setting.label}</h4>
                <p>{setting.description}</p>
              </div>
              <label className="toggle">
                <input
                  type="checkbox"
                  checked={prefs?.[setting.key] ?? true}
                  onChange={() => handleToggle(setting.key)}
                  disabled={saving}
                />
                <span className="toggle-slider" />
              </label>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
