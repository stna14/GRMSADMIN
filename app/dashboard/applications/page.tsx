"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { Card, CardBody, Badge, Button, Avatar } from "@/components/ui";
import { api, ApiError } from "@/lib/api";

// ---------- Types ----------
interface ApplicationListItem {
  id: string;
  reference: string;
  status: string;
  applied_at: string | null;
  reviewed_at: string | null;
  employee_id: string | null;
  employee_reference: string | null;
  employee_name: string;
  employee_email: string | null;
  job_id: string;
  job_title: string;
  company_name: string;
  job_location: string | null;
}

type Tab = "all" | "submitted" | "under_review" | "accepted" | "rejected" | "withdrawn";

const TABS: { id: Tab; label: string }[] = [
  { id: "all", label: "All" },
  { id: "submitted", label: "New" },
  { id: "under_review", label: "Under Review" },
  { id: "accepted", label: "Accepted" },
  { id: "rejected", label: "Rejected" },
  { id: "withdrawn", label: "Withdrawn" },
];

// ---------- Helpers ----------
function formatDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function statusVariant(status: string): string {
  switch (status) {
    case "accepted":
      return "active";
    case "under_review":
      return "pending";
    case "rejected":
      return "rejected";
    case "withdrawn":
      return "teal";
    case "submitted":
    default:
      return "draft";
  }
}

function statusLabel(status: string): string {
  if (status === "submitted") return "New";
  return status
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

// ---------- Page ----------
export default function ApplicationsPage() {
  const [activeTab, setActiveTab] = useState<Tab>("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [byStatus, setByStatus] = useState<Record<string, ApplicationListItem[]>>({});
  const currentApps = byStatus[activeTab] ?? [];

  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const path =
          activeTab === "all"
            ? "/api/v1/admin/applications?status=all"
            : `/api/v1/admin/applications?status=${activeTab}`;
        const data = await api.get<ApplicationListItem[]>(path);
        if (!mounted) return;
        setByStatus((prev) => ({ ...prev, [activeTab]: data }));
      } catch (err) {
        if (!mounted) return;
        setError(err instanceof ApiError ? err.message : "Failed to load applications.");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [activeTab]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return currentApps.filter((a) => {
      if (q === "") return true;
      return (
        a.employee_name.toLowerCase().includes(q) ||
        a.reference.toLowerCase().includes(q) ||
        a.job_title.toLowerCase().includes(q) ||
        a.company_name.toLowerCase().includes(q)
      );
    });
  }, [currentApps, search]);

  const counts = useMemo(() => {
    const all = byStatus["all"] ?? [];
    return {
      total: all.length,
      submitted: all.filter((a) => a.status === "submitted").length,
      under_review: all.filter((a) => a.status === "under_review").length,
      accepted: all.filter((a) => a.status === "accepted").length,
      rejected: all.filter((a) => a.status === "rejected").length,
      withdrawn: all.filter((a) => a.status === "withdrawn").length,
    };
  }, [byStatus]);

  return (
    <div>
      {/* Header */}
      <div className="px-6 md:px-8 pt-7 pb-5">
        <div className="flex items-end justify-between flex-wrap gap-4">
          <div>
            <p className="font-mono text-[10px] text-faint tracking-[0.06em] uppercase font-bold">
              Admin Portal / Applications
            </p>
            <h1 className="text-[25px] mt-1">Applications</h1>
            <p className="text-sm text-muted mt-1">
              Review, accept, reject, or restore guard applications
            </p>
          </div>
        </div>
      </div>

      <div className="px-6 md:px-8 pb-10">
        {/* Search + tabs */}
        <Card className="mb-6">
          <CardBody>
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center">
              <div className="relative flex-1 max-w-md w-full">
                <svg
                  className="w-4 h-4 text-faint absolute left-3.5 top-1/2 -translate-y-1/2"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="11" cy="11" r="7" />
                  <path d="M21 21l-4.3-4.3" />
                </svg>
                <input
                  placeholder="Search by candidate, reference, job or company"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-[10px] border border-border bg-white font-sans text-sm text-text outline-none transition-all focus:border-primary focus:shadow-[0_0_0_4px_rgba(34,52,143,0.10)]"
                />
              </div>
              <div className="flex flex-wrap gap-2">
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
                  </button>
                ))}
              </div>
            </div>
          </CardBody>
        </Card>

        {/* Counts */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <Card className="p-5">
            <div className="text-[11px] text-muted font-bold">Total</div>
            <div className="font-display text-[28px] font-extrabold mt-2">
              {counts.total}
            </div>
          </Card>
          <Card className="p-5">
            <div className="text-[11px] text-muted font-bold">New / Submitted</div>
            <div className="font-display text-[28px] font-extrabold mt-2 text-muted">
              {counts.submitted}
            </div>
          </Card>
          <Card className="p-5">
            <div className="text-[11px] text-muted font-bold">Under Review</div>
            <div className="font-display text-[28px] font-extrabold mt-2 text-orange">
              {counts.under_review}
            </div>
          </Card>
          <Card className="p-5">
            <div className="text-[11px] text-muted font-bold">Accepted</div>
            <div className="font-display text-[28px] font-extrabold mt-2 text-success">
              {counts.accepted}
            </div>
          </Card>
        </div>

        {/* Table */}
        <Card>
          <CardBody className="p-0">
            {loading ? (
              <div className="p-8 space-y-3">
                {[0, 1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-12 bg-[#EEF0F5] rounded animate-pulse" />
                ))}
              </div>
            ) : error ? (
              <div className="p-8 text-center">
                <div className="text-sm font-bold text-danger mb-1">
                  Could not load applications
                </div>
                <div className="text-xs text-muted">{error}</div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border-spacing-y-2.5">
                  <thead>
                    <tr>
                      <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-5 py-2">
                        Reference
                      </th>
                      <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-5 py-2">
                        Candidate
                      </th>
                      <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-5 py-2">
                        Job / Company
                      </th>
                      <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-5 py-2">
                        Location
                      </th>
                      <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-5 py-2">
                        Applied
                      </th>
                      <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-5 py-2">
                        Status
                      </th>
                      <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-5 py-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((a) => (
                      <tr
                        key={a.id}
                        className="bg-white shadow-[0_1px_2px_rgba(19,26,51,0.04),0_10px_28px_-12px_rgba(19,26,51,0.12)]"
                      >
                        <td className="px-5 py-4 border-t border-border">
                          <Link
                            href={`/dashboard/applications/${a.id}`}
                            className="no-underline font-mono text-xs font-bold text-primary hover:underline"
                          >
                            {a.reference}
                          </Link>
                        </td>
                        <td className="px-5 py-4 border-t border-border">
                          <Link
                            href={`/dashboard/applications/${a.id}`}
                            className="flex items-center gap-3 no-underline group"
                          >
                            <Avatar size="sm">{initials(a.employee_name)}</Avatar>
                            <div>
                              <div className="text-sm font-bold text-text group-hover:text-primary transition-colors">
                                {a.employee_name}
                              </div>
                              {a.employee_email && (
                                <div className="text-[11px] text-faint truncate max-w-[200px]">
                                  {a.employee_email}
                                </div>
                              )}
                            </div>
                          </Link>
                        </td>
                        <td className="px-5 py-4 border-t border-border">
                          <div className="text-sm font-bold text-text">
                            {a.job_title}
                          </div>
                          <div className="text-[11px] text-faint mt-0.5">
                            {a.company_name}
                          </div>
                        </td>
                        <td className="px-5 py-4 text-sm text-muted border-t border-border">
                          {a.job_location ?? "—"}
                        </td>
                        <td className="px-5 py-4 text-sm text-faint border-t border-border">
                          {formatDate(a.applied_at)}
                        </td>
                        <td className="px-5 py-4 border-t border-border">
                          <Badge variant={statusVariant(a.status) as any}>
                            {statusLabel(a.status)}
                          </Badge>
                        </td>
                        <td className="px-5 py-4 border-t border-border">
                          <Link
                            href={`/dashboard/applications/${a.id}`}
                            className="no-underline"
                          >
                            <Button size="sm" variant="ghost">
                              View
                              <svg
                                width="14"
                                height="14"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <path d="M5 12h14M13 6l6 6-6 6" />
                              </svg>
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    ))}
                    {filtered.length === 0 && (
                      <tr>
                        <td
                          colSpan={7}
                          className="text-center py-10 text-sm text-muted border-t border-border"
                        >
                          No applications found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}