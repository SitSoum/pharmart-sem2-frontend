"use client";

import { useState } from "react";
import { LuBell } from "react-icons/lu";
import { useNotifications } from "@/hooks/useNotifications";

const CustomerNotificationSkeleton = () => (
  <div className="p-3 animate-pulse">
    <div className="h-3 w-3/4 bg-gray-200 rounded mb-2" />
    <div className="h-2 w-1/3 bg-gray-100 rounded" />
  </div>
);

const CustomerNotificationButtonBell = () => {
  const [isOpen, setIsOpen] = useState(false);

  // Shared with this bell's other copy in the header: one poll, paused while the tab is hidden.
  const { notifications, unreadCount, loadingList, open, markRead, markAllRead } =
    useNotifications("CUSTOMER");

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
        className="relative p-2 rounded-full hover:bg-gray-100"
      >
        <LuBell size={24} className="text-gray-700" />

        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 w-3 h-3 bg-red-500 rounded-full animate-pulse" />
        )}
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-white shadow-lg rounded-lg border z-50">
          {/* HEADER */}
          <div className="flex justify-between items-center p-3 border-b">
            <span className="font-semibold text-sm">Notifications</span>

            {unreadCount > 0 && (
              <button
                onClick={markAllRead}
                className="text-xs text-pink-500 hover:underline"
              >
                Mark all read
              </button>
            )}
          </div>

          {/* LIST */}
          <div className="max-h-80 overflow-y-auto">
            {loadingList && (
              <>
                <CustomerNotificationSkeleton />
                <CustomerNotificationSkeleton  />
                <CustomerNotificationSkeleton  />
              </>
            )}

            {!loadingList && notifications.length === 0 && (
              <p className="text-center text-sm text-gray-400 p-4">
                No notifications
              </p>
            )}

            {!loadingList &&
              notifications.map((n) => (
                <div
                  key={n.id}
                  onClick={() => markRead(n.id)}
                  className={`p-3 border-b cursor-pointer hover:bg-gray-50 ${
                    n.is_read ? "text-gray-500" : "bg-gray-50 font-medium"
                  }`}
                >
                  <p className="text-sm">{n.message}</p>
                  <p className="text-xs text-gray-400">{formatDate(n.created_at)}</p>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default CustomerNotificationButtonBell;
