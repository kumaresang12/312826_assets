import { useState, useEffect } from "react";
import { Search, Bell } from "lucide-react";
import { getNotifications, markNotificationRead, markAllNotificationsRead } from "../api-client";
import { Notification, User } from "../types";

interface TopbarProps {
  title: string;
  user: User;
}

export default function Topbar({ title, user }: TopbarProps) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [search, setSearch] = useState("");

  useEffect(() => {
    loadNotifications();
  }, [user.id]);

  const loadNotifications = async () => {
    try {
      const data = await getNotifications(user.id);
      setNotifications(data);
    } catch (error) {
      console.error("Failed to load notifications:", error);
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const handleMarkRead = async (id: string) => {
    try {
      await markNotificationRead(id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
    } catch (error) {
      console.error("Failed to mark notification as read:", error);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsRead(user.id);
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch (error) {
      console.error("Failed to mark all notifications as read:", error);
    }
  };

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <header className="topbar">
      <div className="topbar-left">
        <h1 className="topbar-title">{title}</h1>
      </div>

      <div className="topbar-right">
        <div className="topbar-search">
          <Search />
          <input
            type="text"
            placeholder="Search... (Ctrl+K)"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div style={{ position: "relative" }}>
          <button
            className="topbar-notifications"
            onClick={() => setShowNotifications(!showNotifications)}
          >
            <Bell />
            {unreadCount > 0 && (
              <span className="topbar-notifications-badge">{unreadCount}</span>
            )}
          </button>

          {showNotifications && (
            <>
              <div
                style={{
                  position: "fixed",
                  inset: 0,
                  zIndex: 40,
                }}
                onClick={() => setShowNotifications(false)}
              />
              <div
                style={{
                  position: "absolute",
                  top: "calc(100% + 8px)",
                  right: 0,
                  width: 360,
                  background: "white",
                  borderRadius: "var(--radius-xl)",
                  boxShadow: "var(--shadow-xl)",
                  border: "1px solid var(--color-gray-200)",
                  zIndex: 50,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    padding: "var(--spacing-4)",
                    borderBottom: "1px solid var(--color-gray-200)",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span
                    style={{
                      fontWeight: "var(--font-weight-semibold)",
                    }}
                  >
                    Notifications
                  </span>
                  {unreadCount > 0 && (
                    <button
                      onClick={handleMarkAllRead}
                      style={{
                        fontSize: "var(--font-size-sm)",
                        color: "var(--color-primary-600)",
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                      }}
                    >
                      Mark all as read
                    </button>
                  )}
                </div>

                <div
                  style={{
                    maxHeight: 400,
                    overflowY: "auto",
                  }}
                >
                  {notifications.length === 0 ? (
                    <div
                      style={{
                        padding: "var(--spacing-8)",
                        textAlign: "center",
                        color: "var(--color-gray-500)",
                      }}
                    >
                      No notifications
                    </div>
                  ) : (
                    notifications.map((notification) => (
                      <div
                        key={notification.id}
                        style={{
                          padding: "var(--spacing-3) var(--spacing-4)",
                          borderBottom: "1px solid var(--color-gray-100)",
                          background: notification.is_read
                            ? "white"
                            : "var(--color-primary-50)",
                          cursor: "pointer",
                          display: "flex",
                          gap: "var(--spacing-3)",
                        }}
                        onClick={() => handleMarkRead(notification.id)}
                      >
                        <div style={{ flex: 1 }}>
                          <div
                            style={{
                              fontWeight: notification.is_read
                                ? "var(--font-weight-normal)"
                                : "var(--font-weight-medium)",
                              fontSize: "var(--font-size-sm)",
                              marginBottom: "var(--spacing-1)",
                            }}
                          >
                            {notification.title}
                          </div>
                          <div
                            style={{
                              fontSize: "var(--font-size-xs)",
                              color: "var(--color-gray-600)",
                            }}
                          >
                            {notification.message}
                          </div>
                          <div
                            style={{
                              fontSize: "var(--font-size-xs)",
                              color: "var(--color-gray-400)",
                              marginTop: "var(--spacing-1)",
                            }}
                          >
                            {formatTime(notification.created_at)}
                          </div>
                        </div>
                        {!notification.is_read && (
                          <div
                            style={{
                              width: 8,
                              height: 8,
                              background: "var(--color-primary-500)",
                              borderRadius: "var(--radius-full)",
                              flexShrink: 0,
                              marginTop: 6,
                            }}
                          />
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
