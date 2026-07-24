import { useState, useEffect } from "react";
import { settingsApi, usersApi } from "../../api-client";
import { useToast } from "../../context/ToastContext";
import { useUnsavedChanges } from "../../hooks";
import { GeneralSettingsOut, UserPublic } from "../../types";
import { SkeletonLoader } from "../../components/shared";

export function GeneralSettingsTab() {
  const { addToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [agents, setAgents] = useState<UserPublic[]>([]);

  const [organizationName, setOrganizationName] = useState("");
  const [supportEmail, setSupportEmail] = useState("");
  const [defaultPriority, setDefaultPriority] = useState("Medium");
  const [defaultAssigneeId, setDefaultAssigneeId] = useState("");
  const [timezone, setTimezone] = useState("UTC");

  const [originalSettings, setOriginalSettings] = useState<GeneralSettingsOut | null>(null);

  const isDirty = originalSettings && (
    organizationName !== originalSettings.organizationName ||
    supportEmail !== originalSettings.supportEmail ||
    defaultPriority !== originalSettings.defaultPriority ||
    (defaultAssigneeId || null) !== originalSettings.defaultAssigneeId ||
    timezone !== originalSettings.timezone
  );

  useUnsavedChanges(isDirty || false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    setLoading(true);
    try {
      const [settings, agts] = await Promise.all([
        settingsApi.getGeneral(),
        usersApi.listAgents(),
      ]);
      setOrganizationName(settings.organizationName);
      setSupportEmail(settings.supportEmail);
      setDefaultPriority(settings.defaultPriority);
      setDefaultAssigneeId(settings.defaultAssigneeId || "");
      setTimezone(settings.timezone);
      setOriginalSettings(settings);
      setAgents(agts);
    } catch {
      addToast("error", "Failed to load settings");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const updated = await settingsApi.patchGeneral({
        organizationName,
        supportEmail,
        defaultPriority,
        defaultAssigneeId: defaultAssigneeId || null,
        timezone,
      });
      setOriginalSettings(updated);
      addToast("success", "Settings saved");
    } catch {
      addToast("error", "Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="card">
        <div className="card-header">
          <h3>General Settings</h3>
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
        <h3>General Settings</h3>
      </div>
      <div className="card-body">
        <div className="settings-form">
          <div className="form-group">
            <label htmlFor="orgName">Organization Name</label>
            <input
              id="orgName"
              type="text"
              value={organizationName}
              onChange={(e) => setOrganizationName(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="supportEmail">Support Email</label>
            <input
              id="supportEmail"
              type="email"
              value={supportEmail}
              onChange={(e) => setSupportEmail(e.target.value)}
            />
          </div>

          <div className="form-group">
            <label htmlFor="defaultPriority">Default Priority</label>
            <select
              id="defaultPriority"
              value={defaultPriority}
              onChange={(e) => setDefaultPriority(e.target.value)}
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Critical">Critical</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="defaultAssignee">Default Assignee</label>
            <select
              id="defaultAssignee"
              value={defaultAssigneeId}
              onChange={(e) => setDefaultAssigneeId(e.target.value)}
            >
              <option value="">None</option>
              {agents.map((agent) => (
                <option key={agent.id} value={agent.id}>{agent.name}</option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="timezone">Timezone</label>
            <select
              id="timezone"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
            >
              <option value="UTC">UTC</option>
              <option value="America/New_York">Eastern Time</option>
              <option value="America/Chicago">Central Time</option>
              <option value="America/Denver">Mountain Time</option>
              <option value="America/Los_Angeles">Pacific Time</option>
            </select>
          </div>

          <div className="form-actions">
            <button
              className="btn btn-primary"
              onClick={handleSave}
              disabled={saving || !isDirty}
            >
              {saving ? <span className="loading-spinner" /> : "Save Changes"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
