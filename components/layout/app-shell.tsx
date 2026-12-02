"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: "ic-dash", href: "/dashboard" },
  { id: "employers", label: "Employers", icon: "ic-building", href: "/dashboard/employers" },
  { id: "employees", label: "Guards", icon: "ic-users", href: "/dashboard/employees" },
  {
    id: "jobpostings",
    label: "Job Postings",
    icon: "ic-job",
    href: "/dashboard/job-postings",
  },
  {
    id: "applications",
    label: "Applications",
    icon: "ic-doc",
    href: "/dashboard/applications",
  },
  {
    id: "notifications",
    label: "Notifications",
    icon: "ic-bell",
    href: "/dashboard/notifications",
  },
];

function Icon({ id, className }: { id: string; className?: string }) {
  const icons: Record<string, React.ReactNode> = {
    "ic-dash": (
      <path d="M3 3h7v7H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z" />
    ),
    "ic-job": (
      <>
        <rect x="2" y="7" width="14" height="11" rx="1.5" />
        <path d="M16 11h3l3 3v3h-6z" />
        <circle cx="7" cy="19" r="1.6" />
        <circle cx="17.5" cy="19" r="1.6" />
      </>
    ),
    "ic-bell": (
      <>
        <path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.7 21a2 2 0 0 1-3.4 0" />
      </>
    ),
    "ic-building": <path d="M12 2 3 7v5c0 5 4 8.5 9 10 5-1.5 9-5 9-10V7l-9-5z" />,
    "ic-plus": <path d="M12 5v14M5 12h14" />,
    "ic-search": (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="M21 21l-4.3-4.3" />
      </>
    ),
    "ic-users": (
      <>
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </>
    ),
    "ic-doc": (
      <>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <path d="M14 2v6h6" />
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

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [qcOpen, setQcOpen] = useState(false);

  const isActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    return pathname.startsWith(href);
  };

  return (
    <div className="grid grid-cols-[78px_1fr] md:grid-cols-[246px_1fr] lg:grid-cols-[246px_1fr] h-screen overflow-hidden">
      <aside className="bg-primary-deep text-white p-4 flex flex-col h-full overflow-y-auto">
        <div className="flex items-center gap-3 px-2 pb-6">
          <svg width="26" height="26" viewBox="0 0 30 30" fill="none">
            <rect x="1" y="1" width="28" height="28" rx="8" fill="#3B54C4" />
            <path
              d="M8 20 L14 9 L17 15 L22 9"
              stroke="#F2790F"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <div className="word font-display text-base font-extrabold">
            GRMS
            <small className="block font-mono text-orange text-[9px] tracking-[0.12em] font-semibold">
              ADMIN PORTAL
            </small>
          </div>
        </div>
        <nav className="nav-group flex flex-col gap-1">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.id}
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-[10px] text-sm font-semibold cursor-pointer transition-colors ${
                isActive(item.href)
                  ? "bg-primary text-white shadow-[0_4px_14px_-4px_rgba(0,0,0,0.3)]"
                  : "text-[#B7BEE4] hover:bg-white/6 hover:text-white"
              }`}
            >
              <span className={`shrink-0 ${isActive(item.href) ? "opacity-100" : "opacity-85"}`}>
                <Icon id={item.icon} className="w-[18px] h-[18px]" />
              </span>
              <span className="nav-label hidden md:inline">{item.label}</span>
            </Link>
          ))}
        </nav>
        <div className="mt-auto pt-4 border-t border-white/10 flex items-center gap-3 px-2">
          <div className="w-8 h-8 rounded-[10px] bg-orange text-white flex items-center justify-center font-bold text-xs font-display shrink-0">
            DK
          </div>
          <div className="hidden md:block">
            <div className="text-xs font-bold">Daniel Kimaro</div>
            <div className="text-[10px] text-[#8892C4]">Recruitment Officer</div>
          </div>
        </div>
      </aside>
      <main className="flex flex-col h-full overflow-hidden">
        <header className="flex items-center justify-between px-6 py-3 bg-white border-b border-border shrink-0 gap-4">
          <div className="flex items-center gap-3 bg-bg border border-border rounded-[10px] px-3 py-2 min-w-[200px] flex-1 max-w-[380px]">
            <Icon id="ic-search" className="w-4 h-4 text-faint shrink-0" />
            <input
              placeholder="Search employers, guards, applications, jobs..."
              className="bg-transparent border-none outline-none text-sm flex-1 font-sans"
            />
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <button
                onClick={() => setQcOpen(!qcOpen)}
                className="w-9 h-9 rounded-[10px] bg-bg border border-border flex items-center justify-center cursor-pointer shrink-0"
              >
                <Icon id="ic-plus" className="w-4 h-4 text-primary" />
              </button>
              {qcOpen && (
                <div className="absolute right-0 top-11 bg-white border border-border rounded-xl shadow-[0_16px_40px_-14px_rgba(19,26,51,0.22)] w-60 p-2 z-50">
                  <QuickAction href="/dashboard/job-postings/new" icon="ic-job" label="Create job posting" />
                  <QuickAction href="/dashboard/employees" icon="ic-users" label="Add guard manually" />
                  <QuickAction href="/dashboard/employers" icon="ic-building" label="Add employer manually" />
                </div>
              )}
            </div>
            <Link
              href="/dashboard/notifications"
              className="w-9 h-9 rounded-[10px] bg-bg border border-border flex items-center justify-center cursor-pointer shrink-0 relative"
            >
              <Icon id="ic-bell" className="w-4 h-4 text-primary" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-orange rounded-full border border-white" />
            </Link>
            <div className="flex items-center gap-2 px-2 py-1 rounded-full border border-border">
              <div className="w-7 h-7 rounded-full bg-orange text-white flex items-center justify-center font-bold text-[11px] font-display">
                DK
              </div>
              <span className="text-xs font-bold hidden sm:inline">Daniel K.</span>
            </div>
          </div>
        </header>
        <div className="flex-1 overflow-y-auto">{children}</div>
      </main>
    </div>
  );
}

function QuickAction({ href, icon, label }: { href: string; icon: string; label: string }) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-bg cursor-pointer text-sm font-semibold"
    >
      <span className="w-8 h-8 rounded-[10px] bg-white border border-border flex items-center justify-center shrink-0">
        <Icon id={icon} className="w-4 h-4 text-primary" />
      </span>
      <div>
        <div className="text-sm font-bold leading-tight">{label}</div>
      </div>
    </Link>
  );
}