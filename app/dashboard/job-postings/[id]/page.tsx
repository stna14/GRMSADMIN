"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Card, CardHeader, CardBody, Badge, Button, Avatar } from "@/components/ui";
import { DonutChart, DonutSlice } from "@/components/ui/donut-chart";
import { api, ApiError } from "@/lib/api";

// ---------- Palette ----------
const COLORS = {
  navy: "#22348F",
  orange: "#F2790F",
  success: "#17A567",
  danger: "#DE4A45",
  teal: "#0EA394",
  faint: "#9AA2BC",
};

// ---------- Types ----------
interface Applicant {
  id: string;
  reference: string;
  status: string;
  applied_at: string | null;
  employee_id: string | null;
  employee_reference: string | null;
  employee_name: string;
  employee_email: string | null;
}

interface ApplicantStats {
  total: number;
  submitted: number;
  under_review: number;
  accepted: number;
  rejected: number;
  withdrawn: number;
}

interface JobDetail {
  id: string;
  job_reference: string;
  title: string;
  company_name: string;
  employer_id: string | null;
  employer_reference: string | null;
  description: string;
  requirements_description: string | null;
  driver_category_name: string | null;
  driver_position_name: string | null;
  country_name: string | null;
  region_name: string | null;
  location: string;
  total_vacancies: number;
  filled_positions: number;
  remaining_vacancies: number;
  application_deadline: string | null;
  employment_type: string;
  status: string;
  published_at: string | null;
  created_at: string | null;
  updated_at: string | null;
  applicants: Applicant[];
  applicant_stats: ApplicantStats;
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

function statusVariant(status: string): string {
  switch (status) {
    case "published":
      return "active";
    case "review":
      return "pending";
    case "accepted":
      return "active";
    case "under_review":
      return "pending";
    case "rejected":
      return "rejected";
    case "draft":
    case "submitted":
    case "withdrawn":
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

function Field({ label, value }: { label: string; value: string | null | undefined }) {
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

function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

// ---------- Page ----------
export default function JobPostingDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = typeof params.id === "string" ? params.id : "";

  const [job, setJob] = useState<JobDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [action, setAction] = useState<null | "approve" | "reject">(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function load() {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.get<JobDetail>(`/api/v1/admin/jobs/${id}`);
      setJob(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load job.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function handleAction(kind: "approve" | "reject") {
    if (!job) return;
    if (action) return;
    setAction(kind);
    setActionError(null);
    try {
      await api.patch(`/api/v1/admin/jobs/${job.id}/${kind}`);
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

  if (error || !job) {
    return (
      <div className="px-6 md:px-8 pt-7 pb-10">
        <Link
          href="/dashboard/job-postings"
          className="text-xs text-primary font-bold no-underline"
        >
          ← Back to Job Postings
        </Link>
        <Card className="mt-6 p-6 border-red-200 bg-[#FCEAE9]">
          <div className="text-sm font-extrabold text-danger mb-1">
            Could not load job
          </div>
          <div className="text-xs text-danger">{error ?? "Job not found"}</div>
        </Card>
      </div>
    );
  }

  const applicantSlices: DonutSlice[] = [
    { label: "Submitted", value: job.applicant_stats.submitted, color: COLORS.faint },
    { label: "Under Review", value: job.applicant_stats.under_review, color: COLORS.orange },
    { label: "Accepted", value: job.applicant_stats.accepted, color: COLORS.success },
    { label: "Rejected", value: job.applicant_stats.rejected, color: COLORS.danger },
    { label: "Withdrawn", value: job.applicant_stats.withdrawn, color: COLORS.teal },
  ].filter((s) => s.value > 0);

  return (
    <div>
      {/* Header */}
      <div className="px-6 md:px-8 pt-7 pb-5">
        <div className="flex items-center gap-2 text-xs text-faint font-mono mb-1">
          <Link
            href="/dashboard/job-postings"
            className="hover:text-primary transition-colors"
          >
            Job Postings
          </Link>
          <span>/</span>
          <span className="text-text">{job.job_reference}</span>
        </div>
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-[25px]">{job.title}</h1>
            <Badge variant={statusVariant(job.status) as any}>
              {statusLabel(job.status)}
            </Badge>
          </div>
          <span className="font-mono text-xs text-faint">{job.job_reference}</span>
        </div>
      </div>

      <div className="px-6 md:px-8 pb-10">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6">
          {/* LEFT */}
          <div className="flex flex-col gap-6">
            {/* Job info */}
            <Card>
              <CardHeader>
                <h3 className="text-[15px]">Job Information</h3>
              </CardHeader>
              <CardBody>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
                  <Field label="Title" value={job.title} />
                  <Field label="Company" value={job.company_name} />
                  <Field label="Category" value={job.driver_category_name} />
                  <Field label="Position" value={job.driver_position_name} />
                  <Field label="Country" value={job.country_name} />
                  <Field label="Region" value={job.region_name} />
                  <Field label="Location" value={job.location} />
                  <Field
                    label="Employment Type"
                    value={
                      job.employment_type === "full_time"
                        ? "Full Time"
                        : "Part Time"
                    }
                  />
                  <Field
                    label="Vacancies"
                    value={`${job.remaining_vacancies} remaining of ${job.total_vacancies} total`}
                  />
                  <Field
                    label="Application Deadline"
                    value={formatDate(job.application_deadline)}
                  />
                  {job.published_at && (
                    <Field
                      label="Published At"
                      value={formatDateTime(job.published_at)}
                    />
                  )}
                  <Field
                    label="Created At"
                    value={formatDateTime(job.created_at)}
                  />
                </div>
              </CardBody>
            </Card>

            {/* Description */}
            {job.description && (
              <Card>
                <CardHeader>
                  <h3 className="text-[15px]">Job Description</h3>
                </CardHeader>
                <CardBody>
                  <p className="text-sm text-muted leading-relaxed whitespace-pre-line">
                    {job.description}
                  </p>
                </CardBody>
              </Card>
            )}

            {/* Requirements */}
            {job.requirements_description && (
              <Card>
                <CardHeader>
                  <h3 className="text-[15px]">Requirements</h3>
                </CardHeader>
                <CardBody>
                  <p className="text-sm text-muted leading-relaxed whitespace-pre-line">
                    {job.requirements_description}
                  </p>
                </CardBody>
              </Card>
            )}

            {/* Applicants */}
            <Card>
              <CardHeader>
                <h3 className="text-[15px]">Applicants</h3>
                <Badge variant="draft">{job.applicant_stats.total} total</Badge>
              </CardHeader>
              <CardBody>
                {job.applicant_stats.total === 0 ? (
                  <div className="text-center py-10 text-xs text-faint">
                    No applications yet.
                  </div>
                ) : (
                  <>
                    {applicantSlices.length > 0 && (
                      <div className="pb-5 mb-5 border-b border-border">
                        <DonutChart
                          title={`Applicant Status`}
                          slices={applicantSlices}
                          size={130}
                          thickness={16}
                        />
                      </div>
                    )}

                    <div className="space-y-1">
                      {job.applicants.map((a) => (
                        <div
                          key={a.id}
                          className="flex items-center gap-3 py-3 border-b border-border last:border-b-0"
                        >
                          <Avatar size="sm">{initials(a.employee_name)}</Avatar>
                          <div className="flex-1 min-w-0">
                            <div className="text-sm font-bold truncate">
                              {a.employee_name}
                            </div>
                            <div className="text-[11px] text-faint truncate">
                              {a.employee_reference ?? "—"}
                              {a.employee_email && ` · ${a.employee_email}`}
                            </div>
                          </div>
                          <div className="text-[11px] text-faint shrink-0">
                            {formatDate(a.applied_at)}
                          </div>
                          <Badge variant={statusVariant(a.status) as any}>
                            {statusLabel(a.status)}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </CardBody>
            </Card>
          </div>

          {/* RIGHT — Decision */}
          <div className="flex flex-col gap-6">
            <Card>
              <CardHeader>
                <h3 className="text-[15px]">Review Decision</h3>
              </CardHeader>
              <CardBody>
                {job.status === "published" && (
                  <div className="mb-4 px-3.5 py-2.5 rounded-[10px] bg-success-bg border border-success text-success text-xs font-bold">
                    This job is published and visible to guards.
                  </div>
                )}
                {job.status === "draft" && (
                  <div className="mb-4 px-3.5 py-2.5 rounded-[10px] bg-[#EEF0F5] border border-border text-muted text-xs font-bold">
                    This job is a draft. It is not visible to guards.
                  </div>
                )}
                {job.status === "review" && (
                  <div className="mb-4 px-3.5 py-2.5 rounded-[10px] bg-orange-bg border border-orange text-orange text-xs font-bold">
                    Awaiting review. Approve to publish, or reject to send back to draft.
                  </div>
                )}

                {actionError && (
                  <div className="mb-4 px-3.5 py-2.5 rounded-[10px] bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                    {actionError}
                  </div>
                )}

                {job.status === "review" && (
                  <>
                    <Button
                      block
                      variant="teal"
                      onClick={() => handleAction("approve")}
                      disabled={action !== null}
                    >
                      {action === "approve" ? "Approving…" : "Approve & Publish"}
                    </Button>
                    <div className="mt-2">
                      <Button
                        block
                        variant="dangerGhost"
                        onClick={() => handleAction("reject")}
                        disabled={action !== null}
                      >
                        {action === "reject" ? "Rejecting…" : "Reject (send to draft)"}
                      </Button>
                    </div>
                  </>
                )}

                {job.status === "published" && (
                  <Button
                    block
                    variant="ghost"
                    onClick={() => handleAction("reject")}
                    disabled={action !== null}
                  >
                    {action === "reject" ? "Unpublishing…" : "Unpublish (send to draft)"}
                  </Button>
                )}

                {job.status === "draft" && (
                  <Button
                    block
                    variant="teal"
                    onClick={() => handleAction("approve")}
                    disabled={action !== null}
                  >
                    {action === "approve" ? "Publishing…" : "Publish"}
                  </Button>
                )}
              </CardBody>
            </Card>

            {/* Employer link */}
            {job.employer_reference && job.employer_id && (
              <Card>
                <CardHeader>
                  <h3 className="text-[15px]">Linked Employer</h3>
                </CardHeader>
                <CardBody>
                  <Link
                    href={`/dashboard/employers/${job.employer_id}`}
                    className="no-underline"
                  >
                    <div className="flex items-center gap-3 p-3 rounded-[10px] bg-bg hover:bg-[#E7ECFB] transition-colors cursor-pointer">
                      <div className="w-9 h-9 rounded-lg bg-[#E7ECFB] text-primary flex items-center justify-center shrink-0">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                          <path d="M12 2 3 7v5c0 5 4 8.5 9 10 5-1.5 9-5 9-10V7l-9-5z" />
                        </svg>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-bold truncate">
                          {job.company_name}
                        </div>
                        <div className="text-[11px] text-faint font-mono">
                          {job.employer_reference}
                        </div>
                      </div>
                    </div>
                  </Link>
                </CardBody>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}