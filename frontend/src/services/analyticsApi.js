import { supabase } from './supabaseClient';

const ANALYTICS_URL = (import.meta.env.VITE_ANALYTICS_URL || 'http://localhost:8001/api/v1/analytics').replace(/\/+$/, '');

const request = async (path) => {
  const { data: { session } } = await supabase.auth.getSession();
  const response = await fetch(`${ANALYTICS_URL}${path}`, {
    headers: session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {},
  });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.detail || 'Analytics service request failed.');
  return body;
};

export const getOverallAnalytics = () => request('/overall');
export const getUserAnalytics = (userId) => request(`/user/${userId}`);
export const getSubmissionAnalytics = () => request('/submissions');