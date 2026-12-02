"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Card, CardBody, CardHeader, Button, Badge } from "@/components/ui";
import { api, ApiError } from "@/lib/api";

// ---------- Types ----------
interface NotificationItem {
  id: string;
  type: string;
  title: string;
  body: string | null;
  related_entity_type: string | null;
  related_entity_id: string | null;
  is_read: boolean;
  created_at: string;
  read_at: string | null;
}

interface NotificationListResponse {
  items: NotificationItem[];
  unread_count: number;
  total: number;
}

type Tab = "all" | "unread" | "read";

const TABS: { id: Tab; label: string }[] = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "read", label: "Read" },
];

const POLL_INTERVAL_MS = 20000; // 20s

// ---------- Helpers ----------

/**
 * Parse a backend ISO date string safely.
 * Backend sends datetime without timezone info → we assume UTC.
 */
function parseISO(iso: string): Date {
  if (!iso) return new Date();
  // Already has Z or +00:00 / -05:00 style
  if (iso.endsWith("Z") || /[+-]\d{2}:?\d{2}$/.test(iso)) {
    return new Date(iso);
  }
  // Assume UTC
  return new Date(iso + "Z");
}

function timeAgo(iso: string): string {
  const d = parseISO(iso);
  const seconds = Math.floor((Date.now() - d.getTime()) / 1000);

  if (seconds < 10) return "just now";
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function typeMeta(type: string): {
  label: string;
  color: string;
  icon: "user" | "job" | "application" | "signup" | "system";
} {
  switch (type) {
    case "new_job":
      return { label: "Job", color: "bg-[#E7ECFB] text-primary", icon: "job" };
    case "new_application":
      return { label: "Application", color: "bg-teal-bg text-teal", icon: "application" };
    case "application_status":
      return { label: "Status", color: "bg-orange-bg text-orange", icon: "application" };
    case "new_signup":
      return { label: "Signup", color: "bg-success-bg text-success", icon: "signup" };
    default:
      return { label: "System", color: "bg-[#EEF0F5] text-muted", icon: "system" };
  }
}

function buildLink(n: NotificationItem): string | null {
  if (!n.related_entity_type || !n.related_entity_id) return null;
  switch (n.related_entity_type) {
    case "job":
      return `/dashboard/job-postings/${n.related_entity_id}`;
    case "application":
      return `/dashboard/applications/${n.related_entity_id}`;
    case "employee":
      return `/dashboard/employees/${n.related_entity_id}`;
    case "employer":
      return `/dashboard/employers/${n.related_entity_id}`;
    default:
      return null;
  }
}

function Icon({ id, className }: { id: string; className?: string }) {
  const icons: Record<string, React.ReactNode> = {
    "ic-bell": (
      <>
        <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.7 21a2 2 0 0 1-3.4 0" />
      </>
    ),
    "ic-user": (
      <>
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </>
    ),
    "ic-job": (
      <>
        <rect x="2" y="7" width="14" height="11" rx="1.5" />
        <path d="M16 11h3l3 3v3h-6z" />
        <circle cx="7" cy="19" r="1.6" />
        <circle cx="17.5" cy="19" r="1.6" />
      </>
    ),
    "ic-doc": (
      <>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <path d="M14 2v6h6" />
      </>
    ),
    "ic-info": (
      <>
        <circle cx="12" cy="12" r="10" />
        <path d="M12 16v-4M12 8h.01" />
      </>
    ),
  };
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {icons[id]}
    </svg>
  );
}

function TypeIcon({ icon }: { icon: ReturnType<typeof typeMeta>["icon"] }) {
  switch (icon) {
    case "job":
      return <Icon id="ic-job" className="w-4 h-4" />;
    case "application":
      return <Icon id="ic-doc" className="w-4 h-4" />;
    case "signup":
      return <Icon id="ic-user" className="w-4 h-4" />;
    default:
      return <Icon id="ic-info" className="w-4 h-4" />;
  }
}

// ---------- Page ----------
export default function NotificationsPage() {
  const [activeTab, setActiveTab] = useState<Tab>("all");
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionId, setActionId] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [tick, setTick] = useState(0); // forces re-render for time-ago strings

  const load = useCallback(
    async (showSkeleton: boolean = false) => {
      if (showSkeleton) setLoading(true);
      try {
        const path =
          activeTab === "unread"
            ? "/api/v1/notifications?only_unread=true"
            : "/api/v1/notifications";
        const data = await api.get<NotificationListResponse>(path);
        let items = data.items;
        if (activeTab === "read") {
          items = items.filter((n) => n.is_read);
        }
        setNotifications(items);
        setUnreadCount(data.unread_count);
        setError(null);
        setLastUpdated(new Date());
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Failed to load notifications.");
      } finally {
        if (showSkeleton) setLoading(false);
      }
    },
    [activeTab]
  );

  // Initial + on tab change
  useEffect(() => {
    load(true);
  }, [load]);

  // Poll every 20s (silently — no skeleton)
  useEffect(() => {
    const interval = setInterval(() => {
      load(false);
    }, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [load]);

  // Refresh "time ago" strings every 15s (so "just now" becomes "1 min ago", etc.)
  useEffect(() => {
    const interval = setInterval(() => setTick((t) => t + 1), 15000);
    return () => clearInterval(interval);
  }, []);

  // Refresh when the user returns to the tab
  useEffect(() => {
    function handleVisibility() {
      if (!document.hidden) load(false);
    }
    document.addEventListener("visibilitychange", handleVisibility);
    return () => document.removeEventListener("visibilitychange", handleVisibility);
  }, [load]);

  async function handleMarkRead(id: string) {
    if (actionId) return;
    setActionId(id);
    try {
      const res = await api.patch<{ unread_count: number }>(
        `/api/v1/notifications/${id}/read`
      );
      setNotifications((prev) =>
        prev.map((n) =>
          n.id === id
            ? { ...n, is_read: true, read_at: new Date().toISOString() }
            : n
        )
      );
      setUnreadCount(res.unread_count);
      if (activeTab === "unread") {
        setNotifications((prev) => prev.filter((n) => n.id !== id));
      }
    } catch (err) {
      alert(err instanceof ApiError ? err.message : "Failed to mark as read");
    } finally {
      setActionId(null);
    }
  }

  async function handleMarkAllRead() {
    if (actionId) return;
    setActionId("all");
    try {
      await api.patch("/api/v1/notifications/read-all");
      setNotifications((prev) =>
        prev.map((n) =>
          n.is_read
            ? n
            : { ...n, is_read: true, read_at: new Date().toISOString() }
        )
      );
      setUnreadCount(0);
      if (activeTab === "unread") setNotifications([]);
    } catch (err) {
      alert(err instanceof ApiError ? err.message : "Failed to mark all as read");
    } finally {
      setActionId(null);
    }
  }

  async function handleDelete(id: string) {
    if (actionId) return;
    if (!confirm("Delete this notification?")) return;
    setActionId(id);
    try {
      const res = await api.delete<{ unread_count: number }>(
        `/api/v1/notifications/${id}`
      );
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      setUnreadCount(res.unread_count);
    } catch (err) {
      alert(err instanceof ApiError ? err.message : "Failed to delete");
    } finally {
      setActionId(null);
    }
  }

  return (
    <div>
      {/* Header */}
      <div className="px-6 md:px-8 pt-7 pb-5">
        <div className="flex items-end justify-between flex-wrap gap-4">
          <div>
            <p className="font-mono text-[10px] text-faint tracking-[0.06em] uppercase font-bold">
              Admin Portal / Notifications
            </p>
            <h1 className="text-[25px] mt-1">Notifications</h1>
            <div className="flex items-center gap-3 mt-1">
              {unreadCount > 0 && (
                <p className="text-sm text-muted">
                  You have{" "}
                  <span className="font-bold text-orange">{unreadCount}</span>{" "}
                  unread notification{unreadCount === 1 ? "" : "s"}
                </p>
              )}
              {lastUpdated && (
                <span className="text-[11px] text-faint font-mono">
                  · Updated {timeAgo(lastUpdated.toISOString())}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="px-6 md:px-8 pb-10">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between w-full flex-wrap gap-3">
              <div className="flex gap-2">
                {TABS.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setActiveTab(t.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer whitespace-nowrap ${
                      activeTab === t.id
                        ? "bg-primary-deep text-white border-primary-deep shadow-sm"
                        : "bg-white text-text border-border hover:border-primary hover:text-primary"
                    }`}
                  >
                    {t.label}
                    {t.id === "unread" && unreadCount > 0 && (
                      <span className="ml-1.5 bg-orange text-white text-[10px] font-extrabold rounded-full px-1.5 py-0.5">
                        {unreadCount}
                      </span>
                    )}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => load(false)}
                  className="px-3 py-1.5 rounded-full text-xs font-bold border border-border hover:border-primary hover:text-primary transition-all cursor-pointer"
                  title="Refresh"
                >
                  ↻ Refresh
                </button>
                {unreadCount > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleMarkAllRead}
                    disabled={actionId === "all"}
                  >
                    {actionId === "all" ? "Marking…" : "Mark all read"}
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardBody className="p-0">
            {loading ? (
              <div className="p-8 space-y-3">
                {[0, 1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-16 bg-[#EEF0F5] rounded animate-pulse" />
                ))}
              </div>
            ) : error ? (
              <div className="p-8 text-center">
                <div className="text-sm font-bold text-danger mb-1">
                  Could not load notifications
                </div>
                <div className="text-xs text-muted">{error}</div>
              </div>
            ) : notifications.length === 0 ? (
              <div className="px-5 py-16 text-center">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-[#EEF0F5] flex items-center justify-center mb-3">
                  <Icon id="ic-bell" className="w-6 h-6 text-muted" />
                </div>
                <div className="text-sm font-bold text-text">
                  {activeTab === "unread"
                    ? "All caught up!"
                    : activeTab === "read"
                    ? "No read notifications"
                    : "No notifications yet"}
                </div>
                <div className="text-xs text-muted mt-1">
                  {activeTab === "unread"
                    ? "You have no unread notifications."
                    : "Notifications will appear here as activity happens."}
                </div>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {notifications.map((n) => {
                  const meta = typeMeta(n.type);
                  const link = buildLink(n);
                  return (
                    <div
                      key={n.id}
                      className={`flex items-start gap-4 px-5 py-4 transition-colors ${
                        !n.is_read ? "bg-bg/40" : ""
                      } hover:bg-bg/60`}
                    >
                      <div
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${meta.color}`}
                      >
                        <TypeIcon icon={meta.icon} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-text">
                            {n.title}
                          </span>
                          {!n.is_read && (
                            <span className="w-2 h-2 bg-orange rounded-full shrink-0" />
                          )}
                          <Badge variant={"draft" as any}>{meta.label}</Badge>
                        </div>
                        {n.body && (
                          <div className="text-xs text-muted mt-1">{n.body}</div>
                        )}
                        <div className="text-[10px] text-faint mt-1 font-mono">
                          {timeAgo(n.created_at)}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {link && (
                          <Link href={link} className="no-underline">
                            <Button variant="ghost" size="sm">
                              Open
                            </Button>
                          </Link>
                        )}
                        {!n.is_read && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleMarkRead(n.id)}
                            disabled={actionId === n.id}
                          >
                            {actionId === n.id ? "…" : "Mark read"}
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(n.id)}
                          disabled={actionId === n.id}
                        >
                          ✕
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
//sss