import { useState } from 'react';
export default function AvailabilityPage() {
  const [info] = useState('Provider availability is viewed when scheduling appointments.');
  return (
    <div>
      <div className="page-header"><h1 className="page-title">Availability</h1></div>
      <div className="card"><p>{info}</p></div>
    </div>
  );
}