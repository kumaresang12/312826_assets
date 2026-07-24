import { useState, useEffect } from 'react';
import { Megaphone } from 'lucide-react';
import { PageHeader } from '../../components/layout/PageHeader';
import { Card, CardBody } from '../../components/ui/Card';
import { Loading } from '../../components/ui/Spinner';
import { EmptyState } from '../../components/ui/EmptyState';
import { StatusBadge } from '../../components/ui/Badge';
import { announcementsApi } from '../../api-client';
import { useNotifications } from '../../contexts/NotificationContext';
import type { Announcement, ApiError } from '../../types';

export function AnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const { showError } = useNotifications();

  useEffect(() => {
    const fetchAnnouncements = async () => {
      try {
        const data = await announcementsApi.list();
        setAnnouncements(data.items);
      } catch (err) {
        const error = err as ApiError;
        showError('Failed to load announcements', error.detail);
      } finally {
        setLoading(false);
      }
    };
    fetchAnnouncements();
  }, [showError]);

  return (
    <div>
      <PageHeader
        title="Announcements"
        description="School-wide announcements and updates"
        breadcrumbs={[{ label: 'Dashboard', path: '/' }, { label: 'Announcements' }]}
      />

      {loading ? (
        <Loading />
      ) : announcements.length === 0 ? (
        <Card>
          <CardBody>
            <EmptyState
              icon={<Megaphone size={64} />}
              title="No announcements"
              description="There are no announcements at this time"
            />
          </CardBody>
        </Card>
      ) : (
        <div className="flex flex-col gap-4">
          {announcements.map(announcement => (
            <Card key={announcement.id}>
              <CardBody>
                <div className="flex items-start justify-between mb-2">
                  <h3 style={{ fontWeight: 600, fontSize: 'var(--font-size-lg)' }}>
                    {announcement.title}
                  </h3>
                  <StatusBadge status={announcement.is_published ? 'approved' : 'pending'}>
                    {announcement.is_published ? 'Published' : 'Draft'}
                  </StatusBadge>
                </div>
                <p style={{ marginBottom: 'var(--space-4)', lineHeight: 1.6 }}>
                  {announcement.content}
                </p>
                <div className="flex items-center justify-between text-muted" style={{ fontSize: 'var(--font-size-sm)' }}>
                  <div className="flex gap-2">
                    {announcement.target_roles.map((role: string) => (
                      <span key={role} className="badge badge-gray">{role}</span>
                    ))}
                  </div>
                  <div>
                    By {announcement.published_by_name} • {new Date(announcement.created_at).toLocaleDateString()}
                  </div>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
