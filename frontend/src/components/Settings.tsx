/**
 * Settings page placeholder
 */
import { User, Bell, Shield, Database } from "lucide-react";
import Header from "./Header";

export default function Settings() {
  return (
    <>
      <Header title="Settings" />
      <div className="page-content">
        <div className="grid grid-cols-2 gap-6">
          <div className="card">
            <div className="card-header">
              <h3 className="card-title"><User size={20} style={{ display: "inline", marginRight: "8px" }} />Profile Settings</h3>
            </div>
            <div className="card-body">
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input type="text" className="form-input" defaultValue="System Administrator" />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" className="form-input" defaultValue="admin@lmp.com" />
              </div>
              <div className="form-group">
                <label className="form-label">Role</label>
                <input type="text" className="form-input" defaultValue="System Admin" disabled />
              </div>
              <button className="btn btn-primary">Save Changes</button>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title"><Bell size={20} style={{ display: "inline", marginRight: "8px" }} />Notification Preferences</h3>
            </div>
            <div className="card-body">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <div className="font-medium">Email Notifications</div>
                  <div className="text-sm text-gray-500">Receive email updates</div>
                </div>
                <input type="checkbox" defaultChecked />
              </div>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <div className="font-medium">SMS Notifications</div>
                  <div className="text-sm text-gray-500">Receive SMS alerts</div>
                </div>
                <input type="checkbox" defaultChecked />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium">Push Notifications</div>
                  <div className="text-sm text-gray-500">Browser push notifications</div>
                </div>
                <input type="checkbox" />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title"><Shield size={20} style={{ display: "inline", marginRight: "8px" }} />Security</h3>
            </div>
            <div className="card-body">
              <div className="form-group">
                <label className="form-label">Current Password</label>
                <input type="password" className="form-input" />
              </div>
              <div className="form-group">
                <label className="form-label">New Password</label>
                <input type="password" className="form-input" />
              </div>
              <div className="form-group">
                <label className="form-label">Confirm New Password</label>
                <input type="password" className="form-input" />
              </div>
              <button className="btn btn-primary">Update Password</button>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title"><Database size={20} style={{ display: "inline", marginRight: "8px" }} />System Info</h3>
            </div>
            <div className="card-body">
              <div className="detail-grid">
                <div className="detail-item"><div className="detail-label">Version</div><div className="detail-value">1.0.0</div></div>
                <div className="detail-item"><div className="detail-label">Environment</div><div className="detail-value">Production</div></div>
                <div className="detail-item"><div className="detail-label">Database</div><div className="detail-value">In-Memory</div></div>
                <div className="detail-item"><div className="detail-label">API Status</div><div className="detail-value"><span className="badge status-approved">Healthy</span></div></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
