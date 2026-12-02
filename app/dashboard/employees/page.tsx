"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { Card, CardBody, Badge, Button, Avatar } from "@/components/ui";
import { api, ApiError } from "@/lib/api";

// ---------- Types ----------
interface EmployeeListItem {
  id: string;
  reference: string;
  name: string;
  gender: string | null;
  region_name: string | null;
  country_name: string | null;
  status: string;
  completion_percent: number;
  email: string | null;
  phone: string | null;
  created_at: string | null;
}

type Filter = "all" | "draft" | "submitted" | "approved" | "rejected";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "draft", label: "Draft" },
  { id: "submitted", label: "Submitted" },
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Rejected" },
];

// ---------- Helpers ----------
function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function statusBadgeVariant(status: string): string {
  switch (status) {
    case "approved":
      return "active";
    case "submitted":
      return "pending";
    case "rejected":
      return "rejected";
    case "draft":
    default:
      return "draft";
  }
}

function statusLabel(status: string): string {
  return status
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

// ---------- Page ----------
export default function EmployeesPage() {
  const [employees, setEmployees] = useState<EmployeeListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await api.get<EmployeeListItem[]>("/api/v1/admin/employees");
        if (mounted) setEmployees(data);
      } catch (err) {
        if (!mounted) return;
        setError(err instanceof ApiError ? err.message : "Failed to load guards.");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    return employees.filter((e) => {
      const matchesQuery =
        q === "" ||
        e.name.toLowerCase().includes(q) ||
        e.reference.toLowerCase().includes(q) ||
        (e.email ?? "").toLowerCase().includes(q);

      const matchesFilter = filter === "all" || e.status === filter;

      return matchesQuery && matchesFilter;
    });
  }, [employees, query, filter]);

  return (
    <div>
      {/* Header */}
      <div className="px-6 md:px-8 pt-7 pb-5">
        <div className="flex items-end justify-between flex-wrap gap-4">
          <div>
            <p className="font-mono text-[10px] text-faint tracking-[0.06em] uppercase font-bold">
              Admin Portal / Guards
            </p>
            <h1 className="text-[25px] mt-1">Guards</h1>
          </div>
        </div>
      </div>

      <div className="px-6 md:px-8 pb-10">
        {/* Search + filters */}
        <Card className="mb-6">
          <CardBody>
            <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center mb-4">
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
                  placeholder="Search by name, reference or email"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-[10px] border border-border bg-white font-sans text-sm text-text outline-none transition-all focus:border-primary focus:shadow-[0_0_0_4px_rgba(34,52,143,0.10)]"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFilter(f.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer whitespace-nowrap ${
                    filter === f.id
                      ? "bg-primary-deep text-white border-primary-deep shadow-sm"
                      : "bg-white text-text border-border hover:border-primary hover:text-primary"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </CardBody>
        </Card>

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
                <div className="text-sm font-bold text-danger mb-1">Could not load guards</div>
                <div className="text-xs text-muted">{error}</div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border-spacing-y-2.5">
                  <thead>
                    <tr>
                      <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-5 py-2">Guard</th>
                      <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-5 py-2">Gender</th>
                      <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-5 py-2">Region</th>
                      <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-5 py-2">Status</th>
                      <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-5 py-2">Registered</th>
                      <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-5 py-2">Completion</th>
                      <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-5 py-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((emp) => (
                      <tr
                        key={emp.id}
                        className="bg-white shadow-[0_1px_2px_rgba(19,26,51,0.04),0_10px_28px_-12px_rgba(19,26,51,0.12)]"
                      >
                        <td className="px-5 py-4 border-t border-border">
                          <Link
                            href={`/dashboard/employees/${emp.id}`}
                            className="flex items-center gap-3 no-underline group"
                          >
                            <Avatar size="sm">{initials(emp.name)}</Avatar>
                            <div>
                              <div className="text-sm font-bold text-text group-hover:text-primary transition-colors">
                                {emp.name}
                              </div>
                              <div className="font-mono text-[11px] text-faint">
                                {emp.reference}
                              </div>
                            </div>
                          </Link>
                        </td>
                        <td className="px-5 py-4 text-sm text-muted border-t border-border">
                          {emp.gender ?? "—"}
                        </td>
                        <td className="px-5 py-4 text-sm text-muted border-t border-border">
                          {emp.region_name ?? "—"}
                        </td>
                        <td className="px-5 py-4 border-t border-border">
                          <Badge variant={statusBadgeVariant(emp.status) as any}>
                            {statusLabel(emp.status)}
                          </Badge>
                        </td>
                        <td className="px-5 py-4 text-sm text-faint border-t border-border">
                          {formatDate(emp.created_at)}
                        </td>
                        <td className="px-5 py-4 border-t border-border">
                          <div className="flex items-center gap-2">
                            <div className="w-20 h-2 bg-border rounded-full overflow-hidden">
                              <div
                                className="h-full bg-primary rounded-full"
                                style={{ width: `${emp.completion_percent}%` }}
                              />
                            </div>
                            <span className="text-[11px] text-faint font-bold">
                              {Math.round(emp.completion_percent)}%
                            </span>
                          </div>
                        </td>
                        <td className="px-5 py-4 border-t border-border">
                          <Link href={`/dashboard/employees/${emp.id}`} className="no-underline">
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
                        <td colSpan={7} className="text-center py-10 text-sm text-muted border-t border-border">
                          No guards found.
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