import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Home, ArrowLeft } from 'lucide-react';
import { Button } from '../components/common/Button';

export function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="not-found-page">
      <div className="not-found-content">
        <h1 className="not-found-title">404</h1>
        <h2 className="not-found-subtitle">Page Not Found</h2>
        <p className="not-found-description">
          The page you are looking for doesn't exist or has been moved.
        </p>
        <div className="not-found-actions">
          <Button variant="secondary" onClick={() => navigate(-1)}>
            <ArrowLeft size={18} />
            Go Back
          </Button>
          <Button onClick={() => navigate('/')}>
            <Home size={18} />
            Go to Dashboard
          </Button>
        </div>
      </div>
    </div>
  );
}
