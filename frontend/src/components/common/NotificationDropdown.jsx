import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useNotifications } from '../../hooks/useNotifications';

const NotificationDropdown = () => {
  const navigate = useNavigate();
  const { notifications, unreadCount, markAsRead, markAllAsRead, deleteNotification } = useNotifications();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNotificationClick = (notif) => {
    markAsRead(notif.id);
    setIsOpen(false);
    if (notif.link) {
      navigate(notif.link);
    }
  };

  const formatTime = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return 'Yesterday';
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const getIcon = (type) => {
    switch (type) {
      case 'NEW_PROBLEM':
        return (
          <div className="rounded-circle bg-primary bg-opacity-10 text-primary p-2 d-flex align-items-center justify-content-center" style={{ width: '38px', height: '38px', flexShrink: 0 }}>
            <i className="bi bi-file-earmark-code fs-6"></i>
          </div>
        );
      case 'DEADLINE_APPROACHING':
        return (
          <div className="rounded-circle bg-warning bg-opacity-10 text-warning p-2 d-flex align-items-center justify-content-center" style={{ width: '38px', height: '38px', flexShrink: 0 }}>
            <i className="bi bi-clock-history fs-6"></i>
          </div>
        );
      case 'WORK_COMPLETED':
        return (
          <div className="rounded-circle bg-success bg-opacity-10 text-success p-2 d-flex align-items-center justify-content-center" style={{ width: '38px', height: '38px', flexShrink: 0 }}>
            <i className="bi bi-check-circle-fill fs-6"></i>
          </div>
        );
      case 'USER_REMOVED':
        return (
          <div className="rounded-circle bg-danger bg-opacity-10 text-danger p-2 d-flex align-items-center justify-content-center" style={{ width: '38px', height: '38px', flexShrink: 0 }}>
            <i className="bi bi-person-x-fill fs-6"></i>
          </div>
        );
      default:
        return (
          <div className="rounded-circle bg-info bg-opacity-10 text-info p-2 d-flex align-items-center justify-content-center" style={{ width: '38px', height: '38px', flexShrink: 0 }}>
            <i className="bi bi-bell-fill fs-6"></i>
          </div>
        );
    }
  };

  return (
    <div className="position-relative" ref={dropdownRef}>
      {/* Notification Bell Button */}
      <button
        type="button"
        className="notification-btn btn rounded-circle position-relative p-2 d-flex align-items-center justify-content-center"
        style={{ width: '40px', height: '40px' }}
        onClick={() => setIsOpen(!isOpen)}
        title="Notifications"
        aria-label="Notifications"
      >
        <i className="bi bi-bell fs-5"></i>
        {unreadCount > 0 && (
          <span
            className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger"
            style={{ fontSize: '10px', border: '2px solid var(--card)' }}
          >
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Popover / Dropdown Menu */}
      {isOpen && (
        <div
          className="notification-dropdown position-absolute end-0 mt-2 rounded-3 shadow-lg overflow-hidden"
          style={{ width: '360px', maxWidth: '90vw', zIndex: 1050 }}
        >
          {/* Header */}
          <div className="notification-dropdown-header d-flex align-items-center justify-content-between px-3 py-3 border-bottom">
            <div className="d-flex align-items-center gap-2">
              <h6 className="fw-bold mb-0" style={{ color: 'var(--dropdown-text)' }}>Notifications</h6>
              {unreadCount > 0 && (
                <span className="badge bg-primary bg-opacity-10 text-primary rounded-pill small">
                  {unreadCount} new
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                className="btn btn-link btn-sm text-decoration-none p-0 text-primary small fw-medium"
                onClick={markAllAsRead}
              >
                Mark all read
              </button>
            )}
          </div>

          {/* List Content */}
          <div className="overflow-auto" style={{ maxHeight: '360px', backgroundColor: 'var(--dropdown-bg)' }}>
            {notifications.length === 0 ? (
              <div className="text-center py-5 px-3" style={{ backgroundColor: 'var(--dropdown-bg)' }}>
                <div
                  className="rounded-circle d-inline-flex align-items-center justify-content-center p-3 mb-2"
                  style={{ background: 'var(--bg-hover)' }}
                >
                  <i className="bi bi-bell-slash fs-4" style={{ color: 'var(--text-muted)' }}></i>
                </div>
                <h6 className="fw-medium small mb-1" style={{ color: 'var(--dropdown-text)' }}>No notifications</h6>
                <p className="small mb-0" style={{ color: 'var(--dropdown-muted)' }}>You're all caught up! Check back later.</p>
              </div>
            ) : (
              <div>
                {notifications.map((notif) => (
                  <div
                    key={notif.id}
                    className={`notification-item d-flex align-items-start gap-3 px-3 py-3 border-bottom ${!notif.is_read ? 'unread' : ''}`}
                    style={{ cursor: 'pointer', transition: 'background-color 0.15s ease-in-out' }}
                    onClick={() => handleNotificationClick(notif)}
                  >
                    {getIcon(notif.type)}

                    <div className="flex-grow-1 min-w-0">
                      <div className="d-flex align-items-center justify-content-between mb-1">
                        <span
                          className="fw-semibold small"
                          style={{ color: notif.is_read ? 'var(--text-secondary)' : 'var(--dropdown-text)' }}
                        >
                          {notif.title}
                        </span>
                        <span style={{ fontSize: '11px', color: 'var(--dropdown-muted)', flexShrink: 0, marginLeft: '8px' }}>
                          {formatTime(notif.created_at)}
                        </span>
                      </div>
                      <p className="small mb-0 lh-sm text-break" style={{ fontSize: '12px', color: 'var(--dropdown-muted)' }}>
                        {notif.message}
                      </p>
                    </div>

                    <button
                      type="button"
                      className="btn btn-link btn-sm p-0"
                      style={{ color: 'var(--text-muted)', opacity: 0.6 }}
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteNotification(notif.id);
                      }}
                      title="Remove notification"
                    >
                      <i className="bi bi-x-lg" style={{ fontSize: '12px' }}></i>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          {notifications.length > 0 && (
            <div className="notification-dropdown-footer p-2 border-top text-center">
              <span style={{ fontSize: '11px', color: 'var(--dropdown-muted)' }}>
                Task Monitoring Real-time Notifications
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationDropdown;
