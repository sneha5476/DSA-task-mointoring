import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../services/supabaseClient';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const AuthCallback = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, role, loading } = useAuth();
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;

    const completeSignIn = async () => {
      const code = new URLSearchParams(location.search).get('code');
      if (!code) return;

      const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
      if (exchangeError && isMounted) setError(exchangeError.message);
    };

    void completeSignIn();
    return () => {
      isMounted = false;
    };
  }, [location.search]);

  useEffect(() => {
    if (loading || !user || !role) return;
    navigate(role === 'ADMIN' ? '/admin/dashboard' : '/dashboard', { replace: true });
  }, [loading, navigate, role, user]);

  if (error) {
    return <div className="min-vh-100 d-flex align-items-center justify-content-center text-danger">{error}</div>;
  }

  return <LoadingSpinner message="Completing sign in…" />;
};

export default AuthCallback;