import { useState } from 'react';

export default function QrCodePage() {
  const [qrToken] = useState('sample-qr-token-12345');

  return (
    <div>
      <div className="page-header">
        <h1>QR Code Scanner</h1>
      </div>

      <div className="card">
        <div className="card-content" style={{ textAlign: 'center' }}>
          <div style={{ 
            width: '300px', 
            height: '300px', 
            border: '2px solid var(--gray-300)', 
            margin: '2rem auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'var(--gray-50)',
            borderRadius: '8px'
          }}>
            <div>
              <div style={{ fontSize: '2rem', marginBottom: '1rem' }}>📱</div>
              <p>QR Scanner Placeholder</p>
              <p style={{ fontSize: '0.875rem', color: 'var(--gray-600)' }}>
                Token: {qrToken}
              </p>
            </div>
          </div>
          
          <p style={{ color: 'var(--gray-600)', marginBottom: '2rem' }}>
            Use your camera to scan the QR code displayed by your teacher to mark attendance.
          </p>
          
          <button className="btn btn-primary">
            Start Camera
          </button>
        </div>
      </div>
    </div>
  );
}