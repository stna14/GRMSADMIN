"use client";

import { useState } from "react";
import Link from "next/link";
import { Card, CardHeader, CardBody, Badge, Button, Avatar, Input, Tabs, Table, TableRow, TableCell } from "@/components/ui";

const JOB = {
  id: "JOB-1042",
  title: "Fuel Tanker Guard",
  employer: "Northline Logistics Ltd",
  location: "Mombasa, Kenya",
  posted: "2026-08-20",
  deadline: "2026-09-05",
  driversRequired: 12,
  vacancies: 5,
};

const TABS = [
  { id: "all", label: "All Applications" },
  { id: "new", label: "New" },
  { id: "shortlisted", label: "Shortlisted" },
  { id: "selected", label: "Selected" },
  { id: "rejected", label: "Rejected" },
];

const APPLICATIONS = [
  { id: "APP-3391", name: "Salim Kondo", status: "shortlisted", date: "2026-08-27" },
  { id: "APP-3402", name: "Juma Mwakalinga", status: "selected", date: "2026-08-26" },
  { id: "APP-3298", name: "Amina Omar", status: "new", date: "2026-08-26" },
  { id: "APP-3410", name: "David Kimani", status: "new", date: "2026-08-25" },
  { id: "APP-3387", name: "Grace Wanjiku", status: "new", date: "2026-08-25" },
  { id: "APP-3375", name: "Hassan Ali", status: "rejected", date: "2026-08-24" },
  { id: "APP-3361", name: "Lucy Mwangi", status: "shortlisted", date: "2026-08-24" },
  { id: "APP-3349", name: "Peter Otieno", status: "selected", date: "2026-08-23" },
];

const STATUS_MAP: Record<string, { label: string; variant: "pending" | "active" | "recruit" | "rejected" | "teal" | "draft" | "success" | "danger" }> = {
  new: { label: "New", variant: "draft" },
  shortlisted: { label: "Shortlisted", variant: "teal" },
  selected: { label: "Selected", variant: "success" },
  rejected: { label: "Rejected", variant: "rejected" },
};

function Icon({ id, className }: { id: string; className?: string }) {
  const icons: Record<string, React.ReactNode> = {
    "ic-search": (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="M21 21l-4.3-4.3" />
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
  };
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      {icons[id]}
    </svg>
  );
}

export default function ApplicationsByJobPage({ params }: { params: { jobId: string } }) {
  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (selected.size === filtered.length && filtered.length > 0) {
      setSelected(new Set());
    } else {
      setSelected(new Set(filtered.map((a) => a.id)));
    }
  };

  const filtered = APPLICATIONS.filter((app) => {
    const matchesSearch =
      app.name.toLowerCase().includes(search.toLowerCase()) ||
      app.id.toLowerCase().includes(search.toLowerCase());
    const matchesTab = activeTab === "all" || app.status === activeTab;
    return matchesSearch && matchesTab;
  });

  return (
    <div>
      <div className="px-6 md:px-8 pt-7 pb-5">
        <div className="flex items-center gap-2 text-faint text-xs font-mono">
          <Link href="/dashboard/applications" className="hover:text-primary">Applications</Link>
          <span>/</span>
          <Link href="/dashboard/job-postings" className="hover:text-primary">Jobs</Link>
          <span>/</span>
          <span className="text-text">{params.jobId}</span>
        </div>
        <div className="flex items-start justify-between flex-wrap gap-4 mt-3">
          <div>
            <h1 className="text-[25px]">{JOB.title}</h1>
            <p className="text-muted text-sm mt-1">{JOB.employer} · {JOB.location}</p>
          </div>
          <Badge variant="recruit">{JOB.driversRequired} guards needed</Badge>
        </div>
      </div>

      <div className="px-6 md:px-8 pb-8 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#E7ECFB] flex items-center justify-center text-primary">
                <Icon id="ic-job" className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[11px] text-faint font-bold uppercase tracking-wide">Vacancies</div>
                <div className="text-xl font-extrabold font-display">{JOB.vacancies}</div>
              </div>
            </div>
          </Card>
          <Card className="p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-teal-bg flex items-center justify-center text-teal">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </div>
              <div>
                <div className="text-[11px] text-faint font-bold uppercase tracking-wide">Applications</div>
                <div className="text-xl font-extrabold font-display">{APPLICATIONS.length}</div>
              </div>
            </div>
          </Card>
          <Card className="p-5">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-orange-bg flex items-center justify-center text-orange">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v5l3 3" />
                </svg>
              </div>
              <div>
                <div className="text-[11px] text-faint font-bold uppercase tracking-wide">Deadline</div>
                <div className="text-xl font-extrabold font-display">{JOB.deadline}</div>
              </div>
            </div>
          </Card>
        </div>

        <Card>
          <CardHeader className="flex-col sm:flex-row items-start sm:items-center gap-4">
            <Tabs tabs={TABS} activeId={activeTab} onChange={setActiveTab} />
            <div className="relative w-full sm:max-w-xs sm:ml-auto">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-faint">
                <Icon id="ic-search" className="w-4 h-4" />
              </span>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search applicants..."
                className="w-full pl-10 pr-3.5 py-2.5 rounded-[10px] border border-border bg-white text-sm outline-none focus:border-primary focus:shadow-[0_0_0_4px_rgba(34,52,143,0.10)] transition-all"
              />
            </div>
          </CardHeader>
          <CardBody className="p-0">
            {selected.size > 0 && (
              <div className="px-5 py-3 bg-bg border-b border-border flex items-center gap-3 flex-wrap">
                <span className="text-xs font-bold">{selected.size} selected</span>
                <div className="flex gap-2 ml-auto">
                  <Button size="sm" variant="teal">Shortlist Selected</Button>
                  <Button size="sm" variant="primary">Select for Meeting</Button>
                  <Button size="sm" variant="dangerGhost">Reject Selected</Button>
                  <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>Clear</Button>
                </div>
              </div>
            )}
            <Table headers={["", "ID", "Candidate", "Status", "Applied", ""]}>
              {filtered.map((app) => (
                <TableRow key={app.id}>
                  <TableCell>
                    <input
                      type="checkbox"
                      checked={selected.has(app.id)}
                      onChange={() => toggleSelect(app.id)}
                      className="w-4 h-4 rounded border-border accent-primary cursor-pointer"
                    />
                  </TableCell>
                  <TableCell>
                    <Link href={`/dashboard/applications/${app.id}`} className="text-primary font-bold hover:underline font-mono text-xs">
                      {app.id}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Avatar size="sm">{app.name.split(" ").map(n => n[0]).join("")}</Avatar>
                      <span className="font-semibold text-sm">{app.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={STATUS_MAP[app.status].variant}>{STATUS_MAP[app.status].label}</Badge>
                  </TableCell>
                  <TableCell className="text-faint text-xs">{app.date}</TableCell>
                  <TableCell>
                    <Link href={`/dashboard/applications/${app.id}`}>
                      <Button size="sm" variant="ghost">View</Button>
                    </Link>
                  </TableCell>
                </TableRow>
              ))}
              {filtered.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-faint py-10">
                    No applications found.
                  </TableCell>
                </TableRow>
              )}
            </Table>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
