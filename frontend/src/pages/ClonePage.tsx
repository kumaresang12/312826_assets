import { useNavigate } from 'react-router-dom';
import { useEffect } from 'react';

export default function ClonePage() {
  const navigate = useNavigate();
  useEffect(() => { navigate('/templates'); }, [navigate]);
  return null;
}