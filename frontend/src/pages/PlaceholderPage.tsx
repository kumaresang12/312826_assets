import { PageHeader } from '../components/layout/PageHeader';
import { Card, CardBody } from '../components/ui/Card';
import { Construction } from 'lucide-react';

interface PlaceholderPageProps {
  title: string;
  description?: string;
}

export function PlaceholderPage({ title, description }: PlaceholderPageProps) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <Card>
        <CardBody>
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 'var(--space-12)',
            textAlign: 'center',
          }}>
            <Construction size={64} style={{ color: 'var(--color-warning-500)', marginBottom: 'var(--space-4)' }} />
            <h3 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 600, marginBottom: 'var(--space-2)' }}>
              Coming Soon
            </h3>
            <p style={{ color: 'var(--color-text-muted)', maxWidth: '400px' }}>
              This feature is under development and will be available soon.
            </p>
          </div>
        </CardBody>
      </Card>
    </>
  );
}
