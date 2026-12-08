"use client";
// Notification bell data for one role, shared by every bell on the page.
//
// The header renders each bell twice (mobile and desktop layouts, one hidden by CSS), so the data
// lives in one store per role: both copies show the same list and only one timer polls.
// - The unread count polls every 30 s, only while the tab is visible and someone is signed in;
//   it refreshes at once when the tab comes back into view.
// - The list loads when a bell is opened, not on every page load.
// - Errors back off (30 s, 60 s, ... up to 5 min); a 401 stops polling (axios signs the user out).
import { useEffect, useSyncExternalStore } from "react";
import api from "@/lib/axios";
import { getToken } from "@/lib/auth";

const POLL_MS = 30_000;
const MAX_BACKOFF_MS = 5 * 60_000;

// Each role's endpoints and response shapes, as the API returns them.
const ROLES = {
  CUSTOMER: {
    list: "/notifications/filter",
    count: "/notifications/unread-count",
    read: (id) => api.put(`/notifications/${id}/read`),
    readAll: () => api.put("/notifications/read-all"),
    pickList: (body) => body?.data?.data ?? [],
  },
  OWNER: {
    list: "/owner/notifications",
    count: "/owner/notifications/unread-count",
    read: (id) => api.post(`/owner/notifications/${id}/read`),
    readAll: () => api.post("/owner/notifications/read-all"),
    pickList: (body) => body?.notifications?.data ?? body?.data ?? [],
  },
  ADMIN: {
    list: "/admin/notifications",
    count: "/admin/notifications/unread-count",
    read: (id) => api.put(`/admin/notifications/${id}/read`),
    readAll: () => api.put("/admin/notifications/read-all"),
    pickList: (body) => (Array.isArray(body) ? body : body?.data ?? []),
  },
};

const stores = {};

function createStore(role) {
  const cfg = ROLES[role];
  let state = { notifications: [], unreadCount: 0, loadingList: false };
  const listeners = new Set();
  let users = 0;
  let timer = null;
  let failures = 0;
  let countRequest = null;

  const set = (patch) => {
    state = { ...state, ...patch };
    listeners.forEach((l) => l());
  };

  const visible = () => typeof document === "undefined" || document.visibilityState === "visible";

  async function fetchCount() {
    if (!getToken()) {
      if (state.notifications.length || state.unreadCount) set(EMPTY); // signed out: drop the last user's data
      return;
    }
    if (!visible()) return;
    if (countRequest) return countRequest; // one request at a time
    countRequest = api
      .get(cfg.count)
      .then((res) => {
        failures = 0;
        set({ unreadCount: res.data?.unread_count ?? res.data?.count ?? 0 });
      })
      .catch((err) => {
        failures = err.response?.status === 401 ? Infinity : failures + 1;
      })
      .finally(() => {
        countRequest = null;
      });
    return countRequest;
  }

  async function fetchList() {
    if (!getToken()) return;
    set({ loadingList: true });
    try {
      const res = await api.get(cfg.list);
      set({ notifications: cfg.pickList(res.data) });
    } catch (err) {
      console.error(err);
    } finally {
      set({ loadingList: false });
    }
  }

  function schedule() {
    clearTimeout(timer);
    if (!users || failures === Infinity) return;
    const delay = Math.min(POLL_MS * 2 ** failures, MAX_BACKOFF_MS);
    timer = setTimeout(async () => {
      await fetchCount();
      schedule();
    }, delay);
  }

  function onVisibility() {
    if (visible()) fetchCount();
  }

  return {
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    getSnapshot: () => state,
    // Called by each mounted bell; polling runs while at least one is mounted.
    attach() {
      users++;
      if (users === 1) {
        failures = 0;
        fetchCount();
        schedule();
        document.addEventListener("visibilitychange", onVisibility);
      }
      return () => {
        users--;
        if (users === 0) {
          clearTimeout(timer);
          document.removeEventListener("visibilitychange", onVisibility);
        }
      };
    },
    open() {
      fetchList();
      fetchCount();
    },
    async markRead(id) {
      const before = state;
      set({
        notifications: state.notifications.map((n) => (n.id === id ? { ...n, is_read: true } : n)),
        unreadCount: Math.max(state.unreadCount - 1, 0),
      });
      try {
        await cfg.read(id);
      } catch (err) {
        console.error(err);
        set({ notifications: before.notifications, unreadCount: before.unreadCount });
      }
    },
    async markAllRead() {
      const before = state;
      set({ notifications: state.notifications.map((n) => ({ ...n, is_read: true })), unreadCount: 0 });
      try {
        await cfg.readAll();
      } catch (err) {
        console.error(err);
        set({ notifications: before.notifications, unreadCount: before.unreadCount });
      }
    },
  };
}

const EMPTY = { notifications: [], unreadCount: 0, loadingList: false };
const noop = () => () => {};

export function useNotifications(role) {
  const store = ROLES[role] ? (stores[role] ??= createStore(role)) : null;
  const state = useSyncExternalStore(
    store ? store.subscribe : noop,
    store ? store.getSnapshot : () => EMPTY,
    () => EMPTY,
  );

  useEffect(() => (store ? store.attach() : undefined), [store]);

  return {
    ...state,
    open: () => store?.open(),
    markRead: (id) => store?.markRead(id),
    markAllRead: () => store?.markAllRead(),
  };
}
