import React, { useEffect, useState, useCallback } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { notificationsApi } from '../../api/endpoints';
import type { NotificationRecord } from '../../types/api';

export const NotificationBell: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationRecord[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const navigate = useNavigate();

  const loadNotifications = useCallback(async () => {
    try {
      const res = await notificationsApi.list();
      setItems(res.data.notifications);
      setUnreadCount(res.data.unreadCount);
    } catch {
      // Ignore silent polling errors
    }
  }, []);

  useEffect(() => {
    loadNotifications();
    const timer = setInterval(loadNotifications, 30000);
    return () => clearInterval(timer);
  }, [loadNotifications]);

  const handleMarkAll = async () => {
    await notificationsApi.markAllRead();
    loadNotifications();
  };

  const handleItemClick = async (item: NotificationRecord) => {
    if (!item.readAt) {
      await notificationsApi.markRead(item._id);
    }
    setOpen(false);
    loadNotifications();
    if (item.link) navigate(item.link);
  };

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(v => !v)}
        aria-label="Notifications"
        className="relative rounded-lg border border-surface-200 bg-white p-2 text-navy-900 transition hover:bg-surface-50"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-gold-500 px-1 text-[10px] font-bold text-white">
            {unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-40 mt-2 w-80 rounded-xl border border-surface-200 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-surface-100 px-4 py-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-navy-900">Notifications</span>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAll}
                className="inline-flex items-center gap-1 text-xs font-medium text-gold-600 hover:text-gold-700"
              >
                <CheckCheck className="h-3.5 w-3.5" /> Mark all read
              </button>
            )}
          </div>
          <div className="max-h-72 divide-y divide-surface-100 overflow-y-auto">
            {items.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs text-slate-500">No notifications yet.</p>
            ) : (
              items.slice(0, 12).map(n => (
                <button
                  key={n._id}
                  onClick={() => handleItemClick(n)}
                  className={`block w-full px-4 py-3 text-left transition hover:bg-surface-50 ${
                    !n.readAt ? 'bg-gold-50/40' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-navy-950">{n.title}</p>
                    {!n.readAt && <span className="h-2 w-2 rounded-full bg-gold-500" />}
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-xs text-slate-600">{n.message}</p>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};
