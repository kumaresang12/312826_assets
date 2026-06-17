import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
export default function ApprovePage() {
  const navigate = useNavigate();
  useEffect(() => { navigate('/assessments'); }, [navigate]);
  return null;
}