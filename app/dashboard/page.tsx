"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardHeader, CardBody } from "@/components/ui";
import { DonutChart, DonutSlice } from "@/components/ui/donut-chart";
import { api, ApiError } from "@/lib/api";

// ---------- Palette (from globals.css) ----------
const COLORS = {
  orange: "#F2790F",
  teal: "#0EA394",
  navy: "#22348F",
  blue: "#3B54C4",
  success: "#17A567",
  danger: "#DE4A45",
  faint: "#9AA2BC",
};

// ---------- Types ----------
interface Stats {
  employers: { pending: number; registered: number };
  employees: { pending: number; registered: number; draft: number };
  jobs: { pending: number; published: number };
  applications: { total: number; under_review: number; accepted: number };
}

// ---------- Icons (kept from existing design) ----------
const iconColors: Record<string, string> = {
  blue: "bg-[#E7ECFB] text-primary",
  teal: "bg-teal-bg text-teal",
  orange: "bg-orange-bg text-orange",
  grey: "bg-[#EEF0F5] text-muted",
};

function Icon({ id, className }: { id: string; className?: string }) {
  const icons: Record<string, React.ReactNode> = {
    "ic-building": <path d="M12 2 3 7v5c0 5 4 8.5 9 10 5-1.5 9-5 9-10V7l-9-5z" />,
    "ic-users": (
      <>
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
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
    "ic-arrow": <path d="M5 12h14M13 6l6 6-6 6" />,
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

// ---------- Greeting helper ----------
function greeting(): string {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

// ---------- Page ----------
export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await api.get<Stats>("/api/v1/admin/stats");
        if (mounted) setStats(data);
      } catch (err) {
        if (!mounted) return;
        if (err instanceof ApiError) setError(err.message);
        else setError("Failed to load dashboard data.");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // Build donut slices from stats (safe on null)
  const employerSlices: DonutSlice[] = stats
    ? [
        { label: "Pending", value: stats.employers.pending, color: COLORS.orange },
        { label: "Registered", value: stats.employers.registered, color: COLORS.teal },
      ]
    : [];
  const employeeSlices: DonutSlice[] = stats
    ? [
        { label: "Pending", value: stats.employees.pending, color: COLORS.orange },
        { label: "Registered", value: stats.employees.registered, color: COLORS.teal },
        { label: "Draft", value: stats.employees.draft ?? 0, color: COLORS.faint },
      ].filter((s) => s.value > 0)
    : [];
  const jobSlices: DonutSlice[] = stats
    ? [
        { label: "Pending", value: stats.jobs.pending, color: COLORS.orange },
        { label: "Published", value: stats.jobs.published, color: COLORS.navy },
      ]
    : [];
  const applicationSlices: DonutSlice[] = stats
    ? [
        { label: "Under Review", value: stats.applications.under_review, color: COLORS.orange },
        { label: "Accepted", value: stats.applications.accepted, color: COLORS.success },
      ]
    : [];

  return (
    <div>
      {/* Header */}
      <div className="px-6 md:px-8 pt-7 pb-5">
        <div className="flex items-end justify-between flex-wrap gap-4">
          <div>
            <p className="font-mono text-[10px] text-faint tracking-[0.06em] uppercase font-bold">
              Admin Portal / Dashboard
            </p>
            <h1 className="text-[25px] mt-1">{greeting()}, Admin</h1>
          </div>
          <span className="inline-flex items-center gap-1.5 bg-[#EEF1FC] text-primary text-[11px] font-extrabold px-2.5 py-1 rounded-full uppercase tracking-wide">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
              <path d="M12 2 4 5v6c0 5.2 3.4 9 8 11 4.6-2 8-5.8 8-11V5l-8-3z" />
              <path d="m9 12 2 2 4-4" />
            </svg>
            Admin Access
          </span>
        </div>
      </div>

      <div className="px-6 md:px-8 pb-8">
        {/* Loading state */}
        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            {[0, 1, 2, 3].map((i) => (
              <Card key={i} className="p-6">
                <div className="h-4 w-24 bg-[#EEF0F5] rounded mb-4 animate-pulse" />
                <div className="flex gap-5">
                  <div className="w-[140px] h-[140px] rounded-full bg-[#EEF0F5] animate-pulse" />
                  <div className="flex-1 space-y-3 pt-4">
                    <div className="h-3 bg-[#EEF0F5] rounded animate-pulse" />
                    <div className="h-3 bg-[#EEF0F5] rounded w-3/4 animate-pulse" />
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* Error state */}
        {!loading && error && (
          <Card className="p-6 mb-6 border-red-200 bg-[#FCEAE9]">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-red-100 text-[#DE4A45] flex items-center justify-center">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                  <path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
                </svg>
              </div>
              <div className="flex-1">
                <div className="text-sm font-extrabold text-[#DE4A45]">
                  Could not load dashboard
                </div>
                <div className="text-[11.5px] text-[#DE4A45] mt-0.5">{error}</div>
              </div>
            </div>
          </Card>
        )}

        {/* Donut charts */}
        {!loading && !error && stats && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <Card className="p-6">
                <DonutChart title="Employers" slices={employerSlices} />
              </Card>
              <Card className="p-6">
                <DonutChart title="Guards" slices={employeeSlices} />
              </Card>
              <Card className="p-6">
                <DonutChart title="Jobs" slices={jobSlices} />
              </Card>
              <Card className="p-6">
                <DonutChart title="Applications" slices={applicationSlices} />
              </Card>
            </div>

            {/* Needs Attention */}
            <Card>
              <CardHeader>
                <h3 className="text-[15px]">Needs Attention</h3>
              </CardHeader>
              <CardBody className="p-0">
                <ul className="list-none m-0 p-0">
                  <AttentionRow
                    icon="ic-building"
                    color="orange"
                    title={`${stats.employers.pending} employer registration${stats.employers.pending === 1 ? "" : "s"} pending`}
                    subtitle="Waiting for wizard completion or review"
                    href="/dashboard/employers"
                    disabled={stats.employers.pending === 0}
                  />
                  <AttentionRow
                    icon="ic-users"
                    color="orange"
                    title={`${stats.employees.pending} guard verification${stats.employees.pending === 1 ? "" : "s"} pending`}
                    subtitle="Submitted profiles awaiting review"
                    href="/dashboard/employees"
                    disabled={stats.employees.pending === 0}
                  />
                  <AttentionRow
                    icon="ic-job"
                    color="orange"
                    title={`${stats.jobs.pending} job posting${stats.jobs.pending === 1 ? "" : "s"} awaiting approval`}
                    subtitle="Employer-submitted jobs in review"
                    href="/dashboard/job-postings"
                    disabled={stats.jobs.pending === 0}
                  />
                  <AttentionRow
                    icon="ic-doc"
                    color="orange"
                    title={`${stats.applications.under_review} application${stats.applications.under_review === 1 ? "" : "s"} under review`}
                    subtitle="Candidates pending a decision"
                    href="/dashboard/applications"
                    disabled={stats.applications.under_review === 0}
                  />
                </ul>
              </CardBody>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}

// ---------- Attention row ----------
function AttentionRow({
  icon,
  color,
  title,
  subtitle,
  href,
  disabled,
}: {
  icon: string;
  color: string;
  title: string;
  subtitle: string;
  href: string;
  disabled: boolean;
}) {
  const inner = (
    <div
      className={`flex items-center gap-3.5 px-5 py-3.5 border-b border-border last:border-b-0 ${
        disabled ? "opacity-50" : "hover:bg-[#F8F9FC] cursor-pointer"
      }`}
    >
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${iconColors[color]}`}>
        <Icon id={icon} className="w-4 h-4" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-bold text-text">{title}</div>
        <div className="text-[11px] text-faint mt-0.5">{subtitle}</div>
      </div>
      {!disabled && (
        <Icon id="ic-arrow" className="w-4 h-4 text-faint shrink-0" />
      )}
    </div>
  );

  if (disabled) return <li>{inner}</li>;
  return (
    <li className="list-none">
      <Link href={href} className="no-underline block">
        {inner}
      </Link>
    </li>
  );
}