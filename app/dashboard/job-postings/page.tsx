"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { Card, CardBody, Badge, Button } from "@/components/ui";
import { api, ApiError } from "@/lib/api";

// ---------- Types ----------
interface JobListItem {
  id: string;
  title: string;
  company_name: string;
  driver_category_name: string | null;
  country_name: string | null;
  region_name: string | null;
  location: string;
  remaining_vacancies: number;
  application_deadline: string;
  employment_type: string;
  published_at: string | null;
  created_at: string;
  status: string;
}

type Tab = "all" | "review" | "published" | "draft";

const TABS: { id: Tab; label: string }[] = [
  { id: "all", label: "All" },
  { id: "review", label: "Pending Review" },
  { id: "published", label: "Published" },
  { id: "draft", label: "Draft" },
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

function statusVariant(status: string): string {
  if (status === "published") return "active";
  if (status === "review") return "pending";
  return "draft";
}

function statusLabel(status: string): string {
  if (status === "review") return "Pending Review";
  return status.charAt(0).toUpperCase() + status.slice(1);
}

// ---------- Page ----------
export default function JobPostingsPage() {
  const [activeTab, setActiveTab] = useState<Tab>("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Cache results per tab so switching is instant
  const [byStatus, setByStatus] = useState<Record<string, JobListItem[]>>({});

  const currentJobs = byStatus[activeTab] ?? [];

  // Fetch whenever the tab changes
  useEffect(() => {
    let mounted = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const path =
          activeTab === "all"
            ? "/api/v1/admin/jobs?status=all"
            : `/api/v1/admin/jobs?status=${activeTab}`;
        const data = await api.get<JobListItem[]>(path);
        if (!mounted) return;
        setByStatus((prev) => ({ ...prev, [activeTab]: data }));
      } catch (err) {
        if (!mounted) return;
        setError(err instanceof ApiError ? err.message : "Failed to load jobs.");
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
    return currentJobs.filter((j) => {
      if (q === "") return true;
      return (
        j.title.toLowerCase().includes(q) ||
        j.company_name.toLowerCase().includes(q) ||
        j.location.toLowerCase().includes(q)
      );
    });
  }, [currentJobs, search]);

  // Summary counts
  const counts = useMemo(() => {
    const all = byStatus["all"] ?? [];
    return {
      total: all.length,
      published: all.filter((j) => j.status === "published").length,
      review: all.filter((j) => j.status === "review").length,
      draft: all.filter((j) => j.status === "draft").length,
    };
  }, [byStatus]);

  return (
    <div>
      {/* Header */}
      <div className="px-6 md:px-8 pt-7 pb-5">
        <div className="flex items-end justify-between flex-wrap gap-4">
          <div>
            <p className="font-mono text-[10px] text-faint tracking-[0.06em] uppercase font-bold">
              Admin Portal / Job Postings
            </p>
            <h1 className="text-[25px] mt-1">Job Postings</h1>
            <p className="text-sm text-muted mt-1">
              Review and publish job listings for employers
            </p>
          </div>
          <Link href="/dashboard/job-postings/new" className="no-underline">
            <Button variant="orange">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 5v14M5 12h14" />
              </svg>
              Create Job Posting
            </Button>
          </Link>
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
                  placeholder="Search by title, company, or location"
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
            <div className="text-[11px] text-muted font-bold">Total Jobs</div>
            <div className="font-display text-[28px] font-extrabold mt-2">
              {counts.total}
            </div>
          </Card>
          <Card className="p-5">
            <div className="text-[11px] text-muted font-bold">Published</div>
            <div className="font-display text-[28px] font-extrabold mt-2 text-success">
              {counts.published}
            </div>
          </Card>
          <Card className="p-5">
            <div className="text-[11px] text-muted font-bold">Pending Review</div>
            <div className="font-display text-[28px] font-extrabold mt-2 text-orange">
              {counts.review}
            </div>
          </Card>
          <Card className="p-5">
            <div className="text-[11px] text-muted font-bold">Drafts</div>
            <div className="font-display text-[28px] font-extrabold mt-2 text-muted">
              {counts.draft}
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
                  Could not load jobs
                </div>
                <div className="text-xs text-muted">{error}</div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border-spacing-y-2.5">
                  <thead>
                    <tr>
                      <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-5 py-2">Job</th>
                      <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-5 py-2">Company</th>
                      <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-5 py-2">Category</th>
                      <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-5 py-2">Location</th>
                      <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-5 py-2">Vacancies</th>
                      <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-5 py-2">Deadline</th>
                      <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-5 py-2">Status</th>
                      <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-5 py-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((job) => (
                      <tr
                        key={job.id}
                        className="bg-white shadow-[0_1px_2px_rgba(19,26,51,0.04),0_10px_28px_-12px_rgba(19,26,51,0.12)]"
                      >
                        <td className="px-5 py-4 border-t border-border">
                          <Link
                            href={`/dashboard/job-postings/${job.id}`}
                            className="no-underline group"
                          >
                            <div className="text-sm font-bold text-text group-hover:text-primary transition-colors">
                              {job.title}
                            </div>
                            <div className="text-[11px] text-faint mt-0.5 capitalize">
                              {job.employment_type.replace("_", " ")}
                            </div>
                          </Link>
                        </td>
                        <td className="px-5 py-4 text-sm text-muted border-t border-border">
                          {job.company_name}
                        </td>
                        <td className="px-5 py-4 text-sm text-muted border-t border-border">
                          {job.driver_category_name ?? "—"}
                        </td>
                        <td className="px-5 py-4 text-sm text-muted border-t border-border">
                          {job.region_name ?? job.location ?? "—"}
                        </td>
                        <td className="px-5 py-4 text-sm font-bold border-t border-border">
                          {job.remaining_vacancies}
                        </td>
                        <td className="px-5 py-4 text-sm text-faint border-t border-border">
                          {formatDate(job.application_deadline)}
                        </td>
                        <td className="px-5 py-4 border-t border-border">
                          <Badge variant={statusVariant(job.status) as any}>
                            {statusLabel(job.status)}
                          </Badge>
                        </td>
                        <td className="px-5 py-4 border-t border-border">
                          <Link
                            href={`/dashboard/job-postings/${job.id}`}
                            className="no-underline"
                          >
                            <Button size="sm" variant="ghost">
                              View
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M5 12h14M13 6l6 6-6 6" />
                              </svg>
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    ))}
                    {filtered.length === 0 && (
                      <tr>
                        <td colSpan={8} className="text-center py-10 text-sm text-muted border-t border-border">
                          No jobs found.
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