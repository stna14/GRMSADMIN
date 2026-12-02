"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Card, CardHeader, CardBody, Badge, Button, Avatar } from "@/components/ui";
import { api, ApiError } from "@/lib/api";

// ---------- Types ----------
interface ApplicationDetail {
  id: string;
  reference: string;
  status: string;
  applied_at: string | null;
  reviewed_at: string | null;

  // Employee
  employee_id: string | null;
  employee_reference: string | null;
  employee_name: string;
  employee_email: string | null;
  employee_phone: string | null;
  employee_gender: string | null;
  employee_region: string | null;

  // Job
  job_id: string;
  job_title: string;
  company_name: string;
  job_location: string | null;
  job_reference: string | null;
  job_region_name: string | null;
  job_deadline: string | null;
  employer_id: string | null;

  // Notes
  review_notes: string | null;
}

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

function formatDateTime(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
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

function Field({
  label,
  value,
}: {
  label: string;
  value: string | null | undefined;
}) {
  if (!value) return null;
  return (
    <div>
      <div className="text-[11px] text-faint font-bold uppercase tracking-wider mb-1">
        {label}
      </div>
      <div className="text-sm font-bold text-text break-words">{value}</div>
    </div>
  );
}

// ---------- Page ----------
export default function ApplicationDetailPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";

  const [app, setApp] = useState<ApplicationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [action, setAction] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notes, setNotes] = useState("");

  async function load() {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.get<ApplicationDetail>(
        `/api/v1/admin/applications/${id}`
      );
      setApp(data);
      setNotes(data.review_notes ?? "");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load application.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function changeStatus(newStatus: string) {
    if (!app) return;
    if (action) return;
    setAction(newStatus);
    setActionError(null);
    try {
      await api.patch(`/api/v1/admin/applications/${app.id}/status`, {
        status: newStatus,
        notes: notes.trim() || null,
      });
      await load();
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : "Action failed.");
    } finally {
      setAction(null);
    }
  }

  if (loading) {
    return (
      <div className="px-6 md:px-8 pt-7 pb-10">
        <div className="h-6 w-48 bg-[#EEF0F5] rounded mb-3 animate-pulse" />
        <div className="h-9 w-72 bg-[#EEF0F5] rounded mb-6 animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6">
          <div className="h-80 bg-[#EEF0F5] rounded-xl animate-pulse" />
          <div className="h-80 bg-[#EEF0F5] rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !app) {
    return (
      <div className="px-6 md:px-8 pt-7 pb-10">
        <Link
          href="/dashboard/applications"
          className="text-xs text-primary font-bold no-underline"
        >
          ← Back to Applications
        </Link>
        <Card className="mt-6 p-6 border-red-200 bg-[#FCEAE9]">
          <div className="text-sm font-extrabold text-danger mb-1">
            Could not load application
          </div>
          <div className="text-xs text-danger">{error ?? "Application not found"}</div>
        </Card>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="px-6 md:px-8 pt-7 pb-5">
        <div className="flex items-center gap-2 text-xs text-faint font-mono mb-1">
          <Link
            href="/dashboard/applications"
            className="hover:text-primary transition-colors"
          >
            Applications
          </Link>
          <span>/</span>
          <span className="text-text">{app.reference}</span>
        </div>
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-[25px]">{app.employee_name}</h1>
            <Badge variant={statusVariant(app.status) as any}>
              {statusLabel(app.status)}
            </Badge>
          </div>
          <span className="font-mono text-xs text-faint">{app.reference}</span>
        </div>
        <p className="text-sm text-muted mt-2">
          Applying for <span className="font-bold text-text">{app.job_title}</span>{" "}
          at <span className="font-bold text-text">{app.company_name}</span>
        </p>
      </div>

      <div className="px-6 md:px-8 pb-10">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6">
          {/* LEFT */}
          <div className="flex flex-col gap-6">
            {/* Candidate */}
            <Card>
              <CardHeader>
                <h3 className="text-[15px]">Candidate</h3>
              </CardHeader>
              <CardBody>
                <div className="flex items-center gap-4 mb-6">
                  <Avatar size="lg">{initials(app.employee_name)}</Avatar>
                  <div className="min-w-0">
                    <div className="text-lg font-bold">{app.employee_name}</div>
                    {app.employee_reference && (
                      <div className="font-mono text-xs text-faint mt-0.5">
                        {app.employee_reference}
                      </div>
                    )}
                    {app.employee_email && (
                      <div className="text-sm text-muted mt-0.5 truncate">
                        {app.employee_email}
                      </div>
                    )}
                  </div>
                  {app.employee_id && (
                    <Link
                      href={`/dashboard/employees/${app.employee_id}`}
                      className="ml-auto no-underline"
                    >
                      <Button size="sm" variant="ghost">
                        View Profile
                      </Button>
                    </Link>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
                  <Field label="Phone" value={app.employee_phone} />
                  <Field label="Gender" value={app.employee_gender} />
                  <Field label="Region" value={app.employee_region} />
                </div>
              </CardBody>
            </Card>

            {/* Job */}
            <Card>
              <CardHeader>
                <h3 className="text-[15px]">Job Applied For</h3>
              </CardHeader>
              <CardBody>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
                  <Field label="Job Title" value={app.job_title} />
                  <Field label="Company" value={app.company_name} />
                  <Field label="Job Reference" value={app.job_reference} />
                  <Field label="Region" value={app.job_region_name} />
                  <Field label="Deadline" value={app.job_deadline ? formatDate(app.job_deadline) : null} />
                </div>
                <div className="mt-4">
                  <Link
                    href={`/dashboard/job-postings/${app.job_id}`}
                    className="no-underline"
                  >
                    <Button size="sm" variant="ghost">
                      View Job Posting
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M5 12h14M13 6l6 6-6 6" />
                      </svg>
                    </Button>
                  </Link>
                </div>
              </CardBody>
            </Card>

            {/* Review notes */}
            <Card>
              <CardHeader>
                <h3 className="text-[15px]">Review Notes</h3>
              </CardHeader>
              <CardBody>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={4}
                  placeholder="Add notes about this candidate or the decision..."
                  className="w-full px-3.5 py-3 rounded-[10px] border border-border bg-white font-sans text-sm text-text outline-none transition-all duration-150 resize-none focus:border-primary focus:shadow-[0_0_0_4px_rgba(34,52,143,0.10)]"
                />
                <p className="text-[11px] text-faint mt-2">
                  Notes are saved when you change the status below.
                </p>
              </CardBody>
            </Card>
          </div>

          {/* RIGHT */}
          <div className="flex flex-col gap-6">
            {/* Status timeline */}
            <Card>
              <CardHeader>
                <h3 className="text-[15px]">Timeline</h3>
              </CardHeader>
              <CardBody>
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between py-2 border-b border-border">
                    <span className="text-sm text-muted">Applied</span>
                    <span className="text-sm font-bold">
                      {formatDateTime(app.applied_at)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-sm text-muted">Last Reviewed</span>
                    <span className="text-sm font-bold">
                      {app.reviewed_at ? formatDateTime(app.reviewed_at) : "—"}
                    </span>
                  </div>
                </div>
              </CardBody>
            </Card>

            {/* Actions */}
            <Card>
              <CardHeader>
                <h3 className="text-[15px]">Update Status</h3>
              </CardHeader>
              <CardBody>
                {actionError && (
                  <div className="mb-4 px-3.5 py-2.5 rounded-[10px] bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                    {actionError}
                  </div>
                )}

                {/* Primary actions based on current status */}
                {app.status === "submitted" && (
                  <div className="space-y-2">
                    <Button
                      block
                      variant="teal"
                      onClick={() => changeStatus("under_review")}
                      disabled={action !== null}
                    >
                      {action === "under_review"
                        ? "Updating…"
                        : "Start Review"}
                    </Button>
                    <Button
                      block
                      variant="dangerGhost"
                      onClick={() => changeStatus("rejected")}
                      disabled={action !== null}
                    >
                      {action === "rejected" ? "Rejecting…" : "Reject"}
                    </Button>
                  </div>
                )}

                {app.status === "under_review" && (
                  <div className="space-y-2">
                    <Button
                      block
                      variant="teal"
                      onClick={() => changeStatus("accepted")}
                      disabled={action !== null}
                    >
                      {action === "accepted" ? "Accepting…" : "Accept Candidate"}
                    </Button>
                    <Button
                      block
                      variant="dangerGhost"
                      onClick={() => changeStatus("rejected")}
                      disabled={action !== null}
                    >
                      {action === "rejected" ? "Rejecting…" : "Reject"}
                    </Button>
                  </div>
                )}

                {app.status === "accepted" && (
                  <div className="space-y-2">
                    <Button
                      block
                      variant="ghost"
                      onClick={() => changeStatus("under_review")}
                      disabled={action !== null}
                    >
                      {action === "under_review"
                        ? "Restoring…"
                        : "Restore to Under Review"}
                    </Button>
                    <Button
                      block
                      variant="dangerGhost"
                      onClick={() => changeStatus("rejected")}
                      disabled={action !== null}
                    >
                      {action === "rejected" ? "Rejecting…" : "Reject"}
                    </Button>
                  </div>
                )}

                {(app.status === "rejected" || app.status === "withdrawn") && (
                  <div className="space-y-2">
                    <div className="mb-3 px-3.5 py-2.5 rounded-[10px] bg-orange-bg border border-orange text-orange text-xs font-bold">
                      This application is {app.status}. You can restore it to bring
                      it back into review.
                    </div>
                    <Button
                      block
                      variant="teal"
                      onClick={() => changeStatus("under_review")}
                      disabled={action !== null}
                    >
                      {action === "under_review"
                        ? "Restoring…"
                        : "Restore to Under Review"}
                    </Button>
                    <Button
                      block
                      variant="ghost"
                      onClick={() => changeStatus("submitted")}
                      disabled={action !== null}
                    >
                      {action === "submitted"
                        ? "Restoring…"
                        : "Restore as New"}
                    </Button>
                  </div>
                )}
              </CardBody>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}