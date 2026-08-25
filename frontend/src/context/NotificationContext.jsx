import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { supabase } from '../services/supabaseClient';
import { useAuth } from '../hooks/useAuth';

const NotificationContext = createContext({});

const LOCAL_STORAGE_KEY = 'dsa_platform_notifications_v3';

export const NotificationProvider = ({ children }) => {
  const { user, role, profile } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const normalizedRole = (role || profile?.role || 'USER').toUpperCase();

  // Helper to load local state (read / deleted states)
  const getLocalMeta = useCallback(() => {
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
      return stored ? JSON.parse(stored) : { readIds: [], deletedIds: [], customNotifs: [] };
    } catch {
      return { readIds: [], deletedIds: [], customNotifs: [] };
    }
  }, []);

  // Helper to save local state
  const saveLocalMeta = (meta) => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(meta));
    } catch (e) {
      console.error('LocalStorage write error:', e);
    }
  };

  // Main notification fetcher: combines database queries + dynamic generation
  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    const notifsMap = new Map();
    const meta = getLocalMeta();
    const readSet = new Set(meta.readIds || []);
    const deletedSet = new Set(meta.deletedIds || []);

    // 1. Try querying `notifications` table if created
    try {
      let query = supabase.from('notifications').select('*').order('created_at', { ascending: false });

      if (normalizedRole === 'ADMIN') {
        query = query.or(`recipient_role.eq.ADMIN,recipient_role.eq.ALL`);
      } else {
        if (user?.id) {
          query = query.or(`recipient_role.eq.USER,recipient_role.eq.ALL,user_id.eq.${user.id}`);
        } else {
          query = query.or(`recipient_role.eq.USER,recipient_role.eq.ALL`);
        }
      }

      const { data, error } = await query;
      if (!error && data && Array.isArray(data)) {
        data.forEach((n) => notifsMap.set(n.id, n));
      }
    } catch (e) {
      // Table might not exist yet; fall back seamlessly to dynamic generation below
    }

    // 2. Include custom client-dispatched notifications
    if (meta.customNotifs && Array.isArray(meta.customNotifs)) {
      meta.customNotifs.forEach((n) => {
        if (
          (normalizedRole === 'ADMIN' && (n.recipient_role === 'ADMIN' || n.recipient_role === 'ALL')) ||
          (normalizedRole === 'USER' && (n.recipient_role === 'USER' || n.recipient_role === 'ALL' || (user?.id && n.user_id === user.id)))
        ) {
          notifsMap.set(n.id, n);
        }
      });
    }

    // 3. DYNAMIC GENERATION FOR USER: Generate notifications from `problems` table
    if (normalizedRole === 'USER') {
      try {
        const { data: problems } = await supabase
          .from('problems')
          .select('*')
          .eq('status', 'PUBLISHED')
          .order('created_at', { ascending: false });

        if (problems && problems.length > 0) {
          const now = new Date();

          problems.forEach((prob) => {
            // A. New Problem Notification
            const newProbId = `dyn-new-prob-${prob.id}`;
            if (!notifsMap.has(newProbId)) {
              notifsMap.set(newProbId, {
                id: newProbId,
                recipient_role: 'USER',
                title: 'New DSA Problem Posted',
                message: `Admin posted a new DSA problem: "${prob.title}" (${prob.difficulty} - ${prob.topic}).`,
                type: 'NEW_PROBLEM',
                link: '/problems',
                is_read: false,
                created_at: prob.created_at || prob.posted_at || new Date().toISOString(),
              });
            }

            // B. Deadline Approaching Notification
            if (prob.due_date) {
              const due = new Date(prob.due_date);
              const diffHours = (due - now) / (1000 * 60 * 60);

              // Notify if due within 5 days or past due
              if (diffHours <= 120) {
                const deadlineId = `dyn-deadline-${prob.id}`;
                const daysLeft = Math.ceil(diffHours / 24);
                const deadlineMsg = daysLeft <= 0
                  ? `Deadline passed for problem "${prob.title}"!`
                  : `Problem "${prob.title}" is near to deadline (due in ${daysLeft} day${daysLeft > 1 ? 's' : ''} on ${due.toLocaleDateString()}).`;

                if (!notifsMap.has(deadlineId)) {
                  notifsMap.set(deadlineId, {
                    id: deadlineId,
                    recipient_role: 'USER',
                    title: 'Deadline Approaching',
                    message: deadlineMsg,
                    type: 'DEADLINE_APPROACHING',
                    link: '/problems',
                    is_read: false,
                    created_at: new Date().toISOString(),
                  });
                }
              }
            }
          });
        }
      } catch (err) {
        console.warn('Dynamic user notifications check issue:', err);
      }
    }

    // 4. DYNAMIC GENERATION FOR ADMIN: Generate notifications from `task_assignments` table
    if (normalizedRole === 'ADMIN') {
      try {
        const { data: completedTasks } = await supabase
          .from('task_assignments')
          .select(`
            *,
            profile:profiles(name, email),
            problem:problems(title)
          `)
          .eq('status', 'COMPLETED')
          .order('completed_at', { ascending: false });

        if (completedTasks && completedTasks.length > 0) {
          completedTasks.forEach((task) => {
            const compId = `dyn-completed-${task.id}`;
            const userName = task.profile?.name || task.profile?.email?.split('@')[0] || 'A student';
            const probTitle = task.problem?.title || 'DSA problem';

            if (!notifsMap.has(compId)) {
              notifsMap.set(compId, {
                id: compId,
                recipient_role: 'ADMIN',
                title: 'Work Completed by Student',
                message: `${userName} completed "${probTitle}" and submitted their LinkedIn URL.`,
                type: 'WORK_COMPLETED',
                link: '/admin/monitoring',
                is_read: false,
                created_at: task.completed_at || task.updated_at || new Date().toISOString(),
              });
            }
          });
        }
      } catch (err) {
        console.warn('Dynamic admin notifications check issue:', err);
      }
    }

    // 5. Build final list applying read and deleted filters
    const list = Array.from(notifsMap.values())
      .filter((n) => !deletedSet.has(n.id))
      .map((n) => ({
        ...n,
        is_read: readSet.has(n.id) || n.is_read || false,
      }));

    // Sort by created_at descending
    list.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    setNotifications(list);
    setLoading(false);
  }, [user, normalizedRole, getLocalMeta]);

  useEffect(() => {
    fetchNotifications();

    // Poll every 5 seconds to keep notifications updated live
    const interval = setInterval(() => {
      fetchNotifications();
    }, 5000);

    return () => clearInterval(interval);
  }, [fetchNotifications]);

  // Dispatch a new notification
  const addNotification = async ({ recipient_role = 'USER', user_id = null, title, message, type, link }) => {
    const newNotif = {
      id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      user_id,
      recipient_role,
      title,
      message,
      type,
      link,
      is_read: false,
      created_at: new Date().toISOString(),
    };

    // Save to local storage custom notifications
    const meta = getLocalMeta();
    meta.customNotifs = [newNotif, ...(meta.customNotifs || [])];
    saveLocalMeta(meta);

    // Update state
    setNotifications((prev) => [newNotif, ...prev.filter((n) => n.id !== newNotif.id)]);

    // Save to Supabase DB if notifications table exists
    try {
      await supabase.from('notifications').insert({
        recipient_role,
        user_id,
        title,
        message,
        type,
        link,
        is_read: false,
      });
    } catch (err) {
      console.warn('Supabase insert notice:', err);
    }
  };

  // Mark single notification as read
  const markAsRead = async (id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );

    const meta = getLocalMeta();
    if (!meta.readIds.includes(id)) {
      meta.readIds.push(id);
      saveLocalMeta(meta);
    }

    try {
      await supabase.from('notifications').update({ is_read: true }).eq('id', id);
    } catch (err) {
      console.warn('Supabase update notice:', err);
    }
  };

  // Mark all notifications as read
  const markAllAsRead = async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));

    const meta = getLocalMeta();
    notifications.forEach((n) => {
      if (!meta.readIds.includes(n.id)) meta.readIds.push(n.id);
    });
    saveLocalMeta(meta);

    try {
      if (normalizedRole === 'ADMIN') {
        await supabase.from('notifications').update({ is_read: true }).eq('recipient_role', 'ADMIN');
      } else if (user?.id) {
        await supabase.from('notifications').update({ is_read: true }).or(`user_id.eq.${user.id},recipient_role.eq.USER`);
      }
    } catch (err) {
      console.warn('Supabase update notice:', err);
    }
  };

  // Delete notification
  const deleteNotification = async (id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));

    const meta = getLocalMeta();
    if (!meta.deletedIds.includes(id)) {
      meta.deletedIds.push(id);
      saveLocalMeta(meta);
    }

    try {
      await supabase.from('notifications').delete().eq('id', id);
    } catch (err) {
      console.warn('Supabase delete notice:', err);
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const value = {
    notifications,
    unreadCount,
    loading,
    addNotification,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    refreshNotifications: fetchNotifications,
  };

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
};

export const useNotifications = () => {
  return useContext(NotificationContext);
};
