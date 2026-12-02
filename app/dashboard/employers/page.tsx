"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { Card, CardBody, Badge, Button } from "@/components/ui";
import { api, ApiError } from "@/lib/api";

// ---------- Types ----------
interface EmployerListItem {
  id: string;
  reference: string;
  type: "COMPANY" | "INDIVIDUAL";
  name: string;
  contact_name: string | null;
  contact_position: string | null;
  email: string | null;
  phone: string | null;
  region_name: string | null;
  country_name: string | null;
  submitted_at: string | null;
  status: "pending" | "registered";
  verification_status: string | null;
}

type Filter = "All" | "Pending" | "Registered";

const FILTERS: Filter[] = ["All", "Pending", "Registered"];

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

// ---------- Page ----------
export default function EmployersPage() {
  const [employers, setEmployers] = useState<EmployerListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Filter>("All");

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const data = await api.get<EmployerListItem[]>("/api/v1/admin/employers");
        if (mounted) setEmployers(data);
      } catch (err) {
        if (!mounted) return;
        setError(err instanceof ApiError ? err.message : "Failed to load employers.");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return employers.filter((e) => {
      const matchesSearch =
        q === "" ||
        e.name.toLowerCase().includes(q) ||
        e.reference.toLowerCase().includes(q) ||
        (e.email ?? "").toLowerCase().includes(q) ||
        (e.contact_name ?? "").toLowerCase().includes(q);

      const matchesFilter =
        filter === "All" ||
        (filter === "Pending" && e.status === "pending") ||
        (filter === "Registered" && e.status === "registered");

      return matchesSearch && matchesFilter;
    });
  }, [employers, search, filter]);

  return (
    <div>
      {/* Header */}
      <div className="px-6 md:px-8 pt-7 pb-5">
        <div className="flex items-end justify-between flex-wrap gap-4">
          <div>
            <p className="font-mono text-[10px] text-faint tracking-[0.06em] uppercase font-bold">
              Admin Portal / Employers
            </p>
            <h1 className="text-[25px] mt-1">Employer Accounts</h1>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" disabled>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <path d="M14 2v6h6" />
              </svg>
              Export PDF
            </Button>
            <Button variant="ghost" size="sm" disabled>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 3v13M6 11l6 6 6-6" />
                <path d="M4 21h16" />
              </svg>
              Export Excel
            </Button>
          </div>
        </div>
      </div>

      <div className="px-6 md:px-8 pb-10">
        {/* Search + Filters */}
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
                  placeholder="Search by name, reference, contact or email"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-[10px] border border-border bg-white font-sans text-sm text-text outline-none transition-all focus:border-primary focus:shadow-[0_0_0_4px_rgba(34,52,143,0.10)]"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {FILTERS.map((f) => (
                  <button
                    key={f}
                    onClick={() => setFilter(f)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer whitespace-nowrap ${
                      filter === f
                        ? "bg-primary-deep text-white border-primary-deep shadow-sm"
                        : "bg-white text-text border-border hover:border-primary hover:text-primary"
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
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
                <div className="text-sm font-bold text-danger mb-1">Could not load employers</div>
                <div className="text-xs text-muted">{error}</div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border-spacing-y-2.5">
                  <thead>
                    <tr>
                      <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-5 py-2">Employer</th>
                      <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-5 py-2">Type</th>
                      <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-5 py-2">Region</th>
                      <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-5 py-2">Contact</th>
                      <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-5 py-2">Status</th>
                      <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-5 py-2">Registered</th>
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
                          <Link href={`/dashboard/employers/${emp.id}`} className="no-underline group">
                            <span className="font-mono text-xs font-bold text-primary">{emp.reference}</span>
                            <div className="text-sm font-bold text-text group-hover:text-primary transition-colors">
                              {emp.name}
                            </div>
                            {emp.email && (
                              <div className="text-[11px] text-faint mt-0.5 truncate max-w-[260px]">{emp.email}</div>
                            )}
                          </Link>
                        </td>
                        <td className="px-5 py-4 border-t border-border">
                          <span
                            className={`inline-flex items-center text-[11px] font-extrabold px-2.5 py-1 rounded-full ${
                              emp.type === "COMPANY"
                                ? "bg-[#EEF1FC] text-primary"
                                : "bg-orange-bg text-orange"
                            }`}
                          >
                            {emp.type === "COMPANY" ? "Company" : "Individual"}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-sm text-muted border-t border-border">
                          {emp.region_name ?? "—"}
                        </td>
                        <td className="px-5 py-4 border-t border-border">
                          <div className="text-sm text-text font-medium">
                            {emp.contact_name ?? "—"}
                          </div>
                          {emp.contact_position && (
                            <div className="text-[11px] text-faint">{emp.contact_position}</div>
                          )}
                        </td>
                        <td className="px-5 py-4 border-t border-border">
                          {emp.status === "registered" ? (
                            <Badge variant={"active" as any}>Registered</Badge>
                          ) : (
                            <Badge variant={"pending" as any}>Pending</Badge>
                          )}
                        </td>
                        <td className="px-5 py-4 text-sm text-faint border-t border-border">
                          {emp.status === "registered" ? formatDate(emp.submitted_at) : "—"}
                        </td>
                        <td className="px-5 py-4 border-t border-border">
                          <Link href={`/dashboard/employers/${emp.id}`} className="no-underline">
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
                          No employers found.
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