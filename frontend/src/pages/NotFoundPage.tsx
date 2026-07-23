import { Link } from 'react-router-dom';
import { Home, ArrowLeft } from 'lucide-react';
import { Button } from '../components/ui/Button';

export function NotFoundPage() {
  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'column',
      textAlign: 'center',
      padding: 'var(--space-8)',
    }}>
      <h1 style={{ fontSize: 'var(--font-size-4xl)', fontWeight: 'bold', marginBottom: 'var(--space-4)' }}>
        404
      </h1>
      <p style={{ fontSize: 'var(--font-size-xl)', color: 'var(--color-text-secondary)', marginBottom: 'var(--space-2)' }}>
        Page not found
      </p>
      <p style={{ color: 'var(--color-text-muted)', marginBottom: 'var(--space-6)', maxWidth: '400px' }}>
        The page you are looking for doesn't exist or has been moved.
      </p>
      <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
        <Button variant="outline" onClick={() => window.history.back()}>
          <ArrowLeft size={18} /> Go Back
        </Button>
        <Link to="/dashboard">
          <Button>
            <Home size={18} /> Dashboard
          </Button>
        </Link>
      </div>
    </div>
  );
}
