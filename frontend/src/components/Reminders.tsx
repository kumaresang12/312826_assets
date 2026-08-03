import { useEffect, useState } from "react";
import { Bell, Check, SkipForward, AlertCircle } from "lucide-react";
import { getReminders, markRecurringAsPaid, skipRecurringOccurrence } from "../api-client";
import type { Reminder } from "../types";

export default function Reminders() {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);

  useEffect(() => {
    loadReminders();
  }, []);

  const loadReminders = async () => {
    try {
      const response = await getReminders();
      setReminders(response.data);
    } catch (error) {
      console.error("Failed to load reminders:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkPaid = async (reminder: Reminder) => {
    setProcessingId(reminder.recurring_expense_id);
    try {
      await markRecurringAsPaid(reminder.recurring_expense_id, {
        occurrence_date: reminder.due_date,
      });
      await loadReminders();
    } catch (error) {
      console.error("Failed to mark as paid:", error);
    } finally {
      setProcessingId(null);
    }
  };

  const handleSkip = async (reminder: Reminder) => {
    setProcessingId(reminder.recurring_expense_id);
    try {
      await skipRecurringOccurrence(reminder.recurring_expense_id);
      await loadReminders();
    } catch (error) {
      console.error("Failed to skip:", error);
    } finally {
      setProcessingId(null);
    }
  };

  const formatCurrency = (amount: string): string => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(parseFloat(amount));
  };

  const formatDate = (dateStr: string): string => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  };

  const getDueLabel = (reminder: Reminder): string => {
    if (reminder.is_overdue) {
      return `${Math.abs(reminder.days_until_due)} day${
        Math.abs(reminder.days_until_due) !== 1 ? "s" : ""
      } overdue`;
    }
    if (reminder.days_until_due === 0) {
      return "Due today";
    }
    if (reminder.days_until_due === 1) {
      return "Due tomorrow";
    }
    return `Due in ${reminder.days_until_due} days`;
  };

  const getCategoryColor = (categoryName: string): string => {
    const colors: Record<string, string> = {
      "Food & Dining": "#ef4444",
      Transportation: "#3b82f6",
      Shopping: "#8b5cf6",
      Entertainment: "#ec4899",
      "Bills & Utilities": "#f59e0b",
      Healthcare: "#10b981",
      "Personal Care": "#06b6d4",
      Other: "#6b7280",
    };
    return colors[categoryName] || "#6b7280";
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner" />
      </div>
    );
  }

  const overdueReminders = reminders.filter((r) => r.is_overdue);
  const upcomingReminders = reminders.filter((r) => !r.is_overdue);

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Reminders</h1>
        <p className="page-subtitle">Upcoming payments from your recurring expenses</p>
      </div>

      {reminders.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <Bell className="empty-state-icon" />
            <h3 className="empty-state-title">No upcoming reminders</h3>
            <p className="empty-state-text">
              You're all caught up! No payments due in the next 7 days.
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* Overdue Section */}
          {overdueReminders.length > 0 && (
            <div className="mb-6">
              <h2
                className="flex items-center gap-2 mb-4"
                style={{
                  fontSize: "var(--font-size-lg)",
                  fontWeight: "var(--font-weight-semibold)",
                  color: "var(--color-error-600)",
                }}
              >
                <AlertCircle size={20} />
                Overdue ({overdueReminders.length})
              </h2>
              <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-3)" }}>
                {overdueReminders.map((reminder) => (
                  <ReminderCard
                    key={reminder.recurring_expense_id}
                    reminder={reminder}
                    isProcessing={processingId === reminder.recurring_expense_id}
                    onMarkPaid={() => handleMarkPaid(reminder)}
                    onSkip={() => handleSkip(reminder)}
                    formatCurrency={formatCurrency}
                    formatDate={formatDate}
                    getDueLabel={getDueLabel}
                    getCategoryColor={getCategoryColor}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Upcoming Section */}
          {upcomingReminders.length > 0 && (
            <div>
              <h2
                className="mb-4"
                style={{
                  fontSize: "var(--font-size-lg)",
                  fontWeight: "var(--font-weight-semibold)",
                  color: "var(--color-gray-900)",
                }}
              >
                Upcoming ({upcomingReminders.length})
              </h2>
              <div style={{ display: "flex", flexDirection: "column", gap: "var(--spacing-3)" }}>
                {upcomingReminders.map((reminder) => (
                  <ReminderCard
                    key={reminder.recurring_expense_id}
                    reminder={reminder}
                    isProcessing={processingId === reminder.recurring_expense_id}
                    onMarkPaid={() => handleMarkPaid(reminder)}
                    onSkip={() => handleSkip(reminder)}
                    formatCurrency={formatCurrency}
                    formatDate={formatDate}
                    getDueLabel={getDueLabel}
                    getCategoryColor={getCategoryColor}
                  />
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}

interface ReminderCardProps {
  reminder: Reminder;
  isProcessing: boolean;
  onMarkPaid: () => void;
  onSkip: () => void;
  formatCurrency: (amount: string) => string;
  formatDate: (date: string) => string;
  getDueLabel: (reminder: Reminder) => string;
  getCategoryColor: (category: string) => string;
}

function ReminderCard({
  reminder,
  isProcessing,
  onMarkPaid,
  onSkip,
  formatCurrency,
  formatDate,
  getDueLabel,
  getCategoryColor,
}: ReminderCardProps) {
  return (
    <div className={`reminder-card ${reminder.is_overdue ? "overdue" : ""}`}>
      <div
        className="category-dot"
        style={{
          backgroundColor: getCategoryColor(reminder.category_name),
          width: "12px",
          height: "12px",
          flexShrink: 0,
        }}
      />
      <div className="reminder-info">
        <div className="reminder-name">{reminder.name}</div>
        <div className="reminder-meta">
          {formatDate(reminder.due_date)} • {getDueLabel(reminder)} • {reminder.category_name}
        </div>
      </div>
      <div className="reminder-amount">{formatCurrency(reminder.amount)}</div>
      <div className="reminder-actions">
        <button
          className="btn btn-primary btn-sm"
          onClick={onMarkPaid}
          disabled={isProcessing}
          title="Mark as paid"
        >
          <Check size={14} />
          Paid
        </button>
        <button
          className="btn btn-secondary btn-sm"
          onClick={onSkip}
          disabled={isProcessing}
          title="Skip this occurrence"
        >
          <SkipForward size={14} />
          Skip
        </button>
      </div>
    </div>
  );
}
