"use client";

import { useState } from "react";
import { LuBell } from "react-icons/lu";
import { useNotifications } from "@/hooks/useNotifications";

const NotificationSkeleton = () => (
  <div className="animate-pulse border-b p-3">
    <div className="mb-2 h-3 w-3/4 rounded bg-gray-200" />
    <div className="h-2 w-1/3 rounded bg-gray-100" />
  </div>
);

const OwnerNotificationButtonBell = () => {
  const [isOpen, setIsOpen] = useState(false);

  // Shared with this bell's other copy in the header: one poll, paused while the tab is hidden.
  const { notifications, unreadCount, loadingList, open, markRead, markAllRead } =
    useNotifications("OWNER");

  // The list loads when the bell opens.
  const toggleDropdown = () => {
    if (!isOpen) open();
    setIsOpen(!isOpen);
  };

    const formatDate = (date) =>
    date
      ? new Date(date).toLocaleString("en-GB", {
          timeZone: "Asia/Phnom_Penh",
          day: "2-digit",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        })
      : "N/A";

  return (
    <div className="relative">
      {/* Bell */}
      <button
        onClick={toggleDropdown}
        className="relative rounded-full p-2 hover:bg-gray-100"
      >
        <LuBell size={24} className="text-gray-700" />

        {unreadCount > 0 && (
          <span className="absolute right-1 top-1 h-3 w-3 animate-pulse rounded-full bg-red-500" />
        )}
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border bg-white shadow-xl">
          {/* Header */}
          <div className="flex items-center justify-between border-b p-3">
            <span className="text-sm font-semibold">Notifications</span>

            {unreadCount > 0 && (
              <button
                onClick={markAllRead}
                className="text-xs text-pink-500 hover:underline"
              >
                Mark all read
              </button>
            )}
          </div>

          {/* List */}
          <div className="max-h-96 overflow-y-auto">
            {loadingList && (
              <>
                <NotificationSkeleton />
                <NotificationSkeleton />
                <NotificationSkeleton />
              </>
            )}

            {!loadingList && notifications.length === 0 && (
              <p className="p-4 text-center text-sm text-gray-400">
                No notifications
              </p>
            )}

            {!loadingList &&
              notifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => markRead(n.id)}
                  className={`cursor-pointer border-b p-3 transition hover:bg-gray-50 ${
                    n.is_read ? "text-gray-500" : "bg-pink-50 font-medium"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold">{n.title}</p>

                      <p className="mt-1 text-sm">{n.message}</p>

                      <p className="mt-2 text-xs text-gray-400">
                        {formatDate(n.created_at)}
                      </p>
                    </div>

                    {!n.is_read && (
                      <div className="mt-1 h-2 w-2 rounded-full bg-pink-500" />
                    )}
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default OwnerNotificationButtonBell;
