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
        className="btn btn-light rounded-circle position-relative p-2 d-flex align-items-center justify-content-center border-0 shadow-sm"
        style={{ width: '40px', height: '40px' }}
        onClick={() => setIsOpen(!isOpen)}
        title="Notifications"
        aria-label="Notifications"
      >
        <i className="bi bi-bell fs-5 text-dark"></i>
        {unreadCount > 0 && (
          <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger border border-light" style={{ fontSize: '10px' }}>
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Popover / Dropdown Menu */}
      {isOpen && (
        <div
          className="position-absolute end-0 mt-2 bg-white rounded-3 shadow-lg border-0 overflow-hidden z-3"
          style={{ width: '360px', maxWidth: '90vw', zIndex: 1050 }}
        >
          {/* Header */}
          <div className="d-flex align-items-center justify-content-between px-3 py-3 bg-light border-bottom">
            <div className="d-flex align-items-center gap-2">
              <h6 className="fw-bold mb-0 text-dark">Notifications</h6>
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
          <div className="overflow-auto" style={{ maxHeight: '360px' }}>
            {notifications.length === 0 ? (
              <div className="text-center py-5 px-3">
                <div className="rounded-circle bg-light d-inline-flex align-items-center justify-content-center p-3 mb-2">
                  <i className="bi bi-bell-slash text-muted fs-4"></i>
                </div>
                <h6 className="fw-medium text-dark small mb-1">No notifications</h6>
                <p className="text-muted small mb-0">You're all caught up! Check back later.</p>
              </div>
            ) : (
              <div className="list-group list-group-flush">
                {notifications.map((notif) => (
                  <div
                    key={notif.id}
                    className={`list-group-item list-group-item-action border-bottom px-3 py-3 d-flex align-items-start gap-3 cursor-pointer ${
                      !notif.is_read ? 'bg-primary bg-opacity-10 border-start border-primary border-3' : ''
                    }`}
                    style={{ cursor: 'pointer', transition: 'background-color 0.15s ease-in-out' }}
                    onClick={() => handleNotificationClick(notif)}
                  >
                    {getIcon(notif.type)}

                    <div className="flex-grow-1 min-w-0">
                      <div className="d-flex align-items-center justify-content-between mb-1">
                        <span className={`fw-semibold small ${!notif.is_read ? 'text-dark' : 'text-secondary'}`}>
                          {notif.title}
                        </span>
                        <span className="text-muted" style={{ fontSize: '11px' }}>
                          {formatTime(notif.created_at)}
                        </span>
                      </div>
                      <p className="text-muted small mb-0 lh-sm text-break" style={{ fontSize: '12px' }}>
                        {notif.message}
                      </p>
                    </div>

                    <button
                      type="button"
                      className="btn btn-link btn-sm text-muted p-0 opacity-50 hover-opacity-100"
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
            <div className="p-2 bg-light border-top text-center">
              <span className="text-muted small" style={{ fontSize: '11px' }}>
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
