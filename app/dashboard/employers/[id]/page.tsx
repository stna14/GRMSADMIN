"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Card, CardHeader, CardBody, Badge, Button } from "@/components/ui";
import { DonutChart, DonutSlice } from "@/components/ui/donut-chart";
import { api, ApiError } from "@/lib/api";

// ---------- Palette ----------
const COLORS = {
  orange: "#F2790F",
  navy: "#22348F",
  faint: "#9AA2BC",
};

// ---------- Config ----------
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "";

// ---------- Helpers ----------
function buildFileUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith("http")) return path;
  const base = (API_URL ?? "").replace(/\/+$/, "");
  const clean = path.replace(/^\/+/, "");
  return `${base}/${clean}`;
}

function formatDate(iso: string | null): string {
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

function formatShortDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function accountStatusLabel(status: string | null | undefined): string {
  if (!status) return "—";
  switch (status.toUpperCase()) {
    case "ACTIVE": return "Active";
    case "INACTIVE": return "Inactive";
    case "SUSPENDED": return "Suspended";
    case "DELETED": return "Deleted";
    default: return status;
  }
}

function accountStatusVariant(status: string | null | undefined): string {
  if (!status) return "draft";
  switch (status.toUpperCase()) {
    case "ACTIVE": return "active";
    case "INACTIVE": return "pending";
    case "SUSPENDED": return "rejected";
    case "DELETED": return "rejected";
    default: return "draft";
  }
}

function verificationStatusLabel(status: string | null | undefined): string {
  if (!status) return "Not verified";
  switch (status.toUpperCase()) {
    case "VERIFIED": return "Verified";
    case "PENDING": return "Pending";
    default: return status;
  }
}

// ---------- Types ----------
interface EmployerJobItem {
  id: string;
  reference: string;
  title: string;
  category_name: string | null;
  position_name: string | null;
  location: string | null;
  region_name: string | null;
  country_name: string | null;
  total_vacancies: number;
  filled_positions: number;
  remaining_vacancies: number;
  application_deadline: string | null;
  status: "draft" | "review" | "published";
  published_at: string | null;
  created_at: string | null;
}

interface JobStats {
  total: number;
  draft: number;
  review: number;
  published: number;
}

interface EmployerDetail {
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
  website: string | null;
  physical_address: string | null;
  business_license_document_id: string | null;
  nida_number: string | null;
  terms_accepted: boolean;
  privacy_accepted: boolean;
  created_at: string | null;
  jobs: EmployerJobItem[];
  job_stats: JobStats;
  user_id: string | null;
  account_status: string | null;
}

interface VerificationDoc {
  id: string | null;
  document_type: string;
  required: boolean;
  status: "pending" | "approved" | "rejected" | "not_uploaded";
  rejection_reason: string | null;
  reviewed_at: string | null;
}

interface VerificationSummary {
  user_id: string;
  role: string;
  overall_status: "pending" | "action_required" | "fully_verified";
  is_fully_verified: boolean;
  documents: VerificationDoc[];
}

// ---------- Sub-components ----------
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

function ConsentRow({ label, accepted }: { label: string; accepted: boolean }) {
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-border last:border-b-0">
      <span className="text-sm text-muted">{label}</span>
      {accepted ? (
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-success">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
            <path d="M20 6 9 17l-5-5" />
          </svg>
          Accepted
        </span>
      ) : (
        <span className="text-xs font-extrabold text-faint">Not accepted</span>
      )}
    </div>
  );
}

function JobStatusBadge({ status }: { status: string }) {
  if (status === "published") return <Badge variant={"active" as any}>Published</Badge>;
  if (status === "review") return <Badge variant={"pending" as any}>Pending Review</Badge>;
  return <Badge variant={"draft" as any}>Draft</Badge>;
}

// ---------- Page ----------
export default function EmployerDetailPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";

  const [employer, setEmployer] = useState<EmployerDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionStatus, setActionStatus] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Verification state
  const [verification, setVerification] = useState<VerificationSummary | null>(null);
  const [verificationBusy, setVerificationBusy] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<VerificationDoc | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const [empData, verifData] = await Promise.all([
        api.get<EmployerDetail>(`/api/v1/admin/employers/${id}`),
        api.get<VerificationSummary>(`/api/v1/admin/employers/${id}/verification`),
      ]);
      setEmployer(empData);
      setVerification(verifData);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load employer.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleStatusChange(newStatus: string) {
    if (!employer?.user_id) return;
    if (actionStatus) return;

    const label = accountStatusLabel(newStatus);
    const confirmMsg =
      newStatus === "DELETED"
        ? `Permanently delete this account?\n\nThis will anonymize the email and the user will not be able to log in. This cannot be undone.`
        : `Change account status to ${label}?`;

    if (!confirm(confirmMsg)) return;

    setActionStatus(newStatus);
    setNotice(null);
    try {
      await api.patch(`/api/v1/admin/users/${employer.user_id}/status`, {
        status: newStatus,
      });
      setNotice(`Account status updated to ${label}.`);
      await load();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : "Failed to update status.");
    } finally {
      setActionStatus(null);
    }
  }

  // Verification handlers
  async function handleVerifyAction(
    doc: VerificationDoc,
    action: "approve" | "reject",
    reason?: string
  ) {
    if (!doc.id) return;
    if (verificationBusy) return;
    setVerificationBusy(doc.id);
    try {
      const body = action === "reject" ? { reason } : {};
      await api.patch(`/api/v1/admin/verification/${doc.id}/${action}`, body);
      await load();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : "Failed");
    } finally {
      setVerificationBusy(null);
    }
  }

  async function handleApproveAll() {
    if (!employer) return;
    if (!confirm("Approve all pending documents for this employer?")) return;
    setVerificationBusy("all");
    try {
      await api.patch(`/api/v1/admin/employers/${employer.id}/verification/approve-all`);
      await load();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : "Failed");
    } finally {
      setVerificationBusy(null);
    }
  }

  function openReject(doc: VerificationDoc) {
    setRejectTarget(doc);
    setRejectReason("");
  }

  function submitReject() {
    if (!rejectTarget) return;
    if (!rejectReason.trim()) {
      alert("Reason is required");
      return;
    }
    const t = rejectTarget;
    setRejectTarget(null);
    handleVerifyAction(t, "reject", rejectReason.trim());
  }

  // Value or file URL for a verification doc
  function docValueOrUrl(doc: VerificationDoc): { text?: string; fileUrl?: string | null } {
    if (!employer) return {};
    switch (doc.document_type) {
      case "business_license":
        return { fileUrl: buildFileUrl(employer.business_license_document_id) };
      case "nida_number":
        return { text: employer.nida_number ?? undefined };
      default:
        return {};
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

  if (error || !employer) {
    return (
      <div className="px-6 md:px-8 pt-7 pb-10">
        <Link href="/dashboard/employers" className="text-xs text-primary font-bold no-underline">
          ← Back to Employers
        </Link>
        <Card className="mt-6 p-6 border-red-200 bg-[#FCEAE9]">
          <div className="text-sm font-extrabold text-danger mb-1">Could not load employer</div>
          <div className="text-xs text-danger">{error ?? "Employer not found"}</div>
        </Card>
      </div>
    );
  }

  const isCompany = employer.type === "COMPANY";
  const licenseUrl = buildFileUrl(employer.business_license_document_id);
  const isVerified = (employer.verification_status ?? "").toUpperCase() === "VERIFIED";

  const jobSlices: DonutSlice[] = [
    { label: "Published", value: employer.job_stats.published, color: COLORS.navy },
    { label: "Pending Review", value: employer.job_stats.review, color: COLORS.orange },
    { label: "Draft", value: employer.job_stats.draft, color: COLORS.faint },
  ].filter((s) => s.value > 0);

  const statusUpper = employer.account_status?.toUpperCase() ?? "";
  const isActive = statusUpper === "ACTIVE";
  const isBlocked = statusUpper === "SUSPENDED" || statusUpper === "INACTIVE";
  const isDeleted = statusUpper === "DELETED";

  return (
    <div>
      {/* Header */}
      <div className="px-6 md:px-8 pt-7 pb-5">
        <div className="flex items-center gap-2 text-xs text-faint font-mono mb-1">
          <Link href="/dashboard/employers" className="hover:text-primary transition-colors">
            Employers
          </Link>
          <span>/</span>
          <span className="text-text">{employer.reference}</span>
        </div>
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-[25px]">{employer.name}</h1>
            <span
              className={`inline-flex items-center text-[11px] font-extrabold px-3 py-1.5 rounded-full uppercase tracking-wide ${
                isCompany ? "bg-[#EEF1FC] text-primary" : "bg-orange-bg text-orange"
              }`}
            >
              {isCompany ? "Company" : "Individual"}
            </span>
            {employer.status === "registered" ? (
              <Badge variant={"active" as any}>Registered</Badge>
            ) : (
              <Badge variant={"pending" as any}>Pending</Badge>
            )}
            {/* NEW: Verified badge */}
            {isVerified && (
              <Badge variant={"active" as any}>Verified</Badge>
            )}
            {employer.account_status && (
              <Badge variant={accountStatusVariant(employer.account_status) as any}>
                {accountStatusLabel(employer.account_status)}
              </Badge>
            )}
          </div>
        </div>
      </div>

      <div className="px-6 md:px-8 pb-10">
        {notice && (
          <div className="mb-4 px-4 py-3 rounded-[10px] bg-success-bg border border-success text-success text-xs font-bold">
            {notice}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6">
          {/* LEFT COLUMN */}
          <div className="flex flex-col gap-6">
            <Card>
              <CardHeader>
                <h3 className="text-[15px]">
                  {isCompany ? "Company Information" : "Personal Information"}
                </h3>
              </CardHeader>
              <CardBody>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
                  {isCompany ? (
                    <>
                      <Field label="Company name" value={employer.name} />
                      <Field label="Contact person" value={employer.contact_name} />
                      <Field label="Position" value={employer.contact_position} />
                    </>
                  ) : (
                    <>
                      <Field label="Full name" value={employer.name} />
                      <Field label="NIDA number" value={employer.nida_number} />
                    </>
                  )}
                  <Field label="Email" value={employer.email} />
                  <Field label="Phone" value={employer.phone} />
                  <Field label="Country" value={employer.country_name} />
                  <Field label="Region" value={employer.region_name} />
                  <Field label="Physical address" value={employer.physical_address} />
                  <Field label="Website" value={employer.website} />
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardHeader>
                <h3 className="text-[15px]">Jobs Posted</h3>
              </CardHeader>
              <CardBody>
                {employer.job_stats.total > 0 ? (
                  <>
                    <div className="pb-5 mb-5 border-b border-border">
                      <DonutChart
                        title={`Overview — ${employer.job_stats.total} job${employer.job_stats.total === 1 ? "" : "s"} total`}
                        slices={jobSlices}
                        size={140}
                        thickness={18}
                      />
                    </div>

                    <div className="overflow-x-auto -mx-5">
                      <table className="w-full border-collapse">
                        <thead>
                          <tr>
                            <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-5 py-2">Job</th>
                            <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-3 py-2">Category</th>
                            <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-3 py-2">Location</th>
                            <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-3 py-2">Vacancies</th>
                            <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-3 py-2">Deadline</th>
                            <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-3 py-2">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {employer.jobs.map((job) => (
                            <tr key={job.id} className="border-t border-border">
                              <td className="px-5 py-3.5">
                                <Link
                                  href={`/dashboard/job-postings/${job.id}`}
                                  className="no-underline group"
                                >
                                  <span className="font-mono text-[11px] font-bold text-primary">
                                    {job.reference}
                                  </span>
                                  <div className="text-[13px] font-bold text-text mt-0.5 group-hover:text-primary transition-colors">
                                    {job.title}
                                  </div>
                                </Link>
                              </td>
                              <td className="px-3 py-3.5 text-xs text-muted">{job.category_name ?? "—"}</td>
                              <td className="px-3 py-3.5 text-xs text-muted">
                                {job.region_name ?? job.location ?? "—"}
                              </td>
                              <td className="px-3 py-3.5 text-xs text-text font-bold">
                                {job.remaining_vacancies}
                                <span className="text-faint font-medium"> / {job.total_vacancies}</span>
                              </td>
                              <td className="px-3 py-3.5 text-xs text-muted">
                                {formatShortDate(job.application_deadline)}
                              </td>
                              <td className="px-3 py-3.5">
                                <JobStatusBadge status={job.status} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-10">
                    <div className="text-xs text-faint">This employer hasn't posted any jobs yet.</div>
                  </div>
                )}
              </CardBody>
            </Card>
          </div>

          {/* RIGHT COLUMN */}
          <div className="flex flex-col gap-6">
            {/* VERIFICATION CARD */}
            <Card>
              <CardHeader>
                <h3 className="text-[15px]">Verification</h3>
                {verification && (
                  <Badge
                    variant={
                      (verification.overall_status === "fully_verified"
                        ? "active"
                        : verification.overall_status === "action_required"
                        ? "rejected"
                        : "pending") as any
                    }
                  >
                    {verification.overall_status === "fully_verified"
                      ? "Fully Verified"
                      : verification.overall_status === "action_required"
                      ? "Action Required"
                      : "Pending"}
                  </Badge>
                )}
              </CardHeader>
              <CardBody>
                {!verification ? (
                  <p className="text-xs text-faint">Loading…</p>
                ) : (
                  <>
                    <div className="flex flex-col gap-2 mb-4">
                      {verification.documents.map((doc) => {
                        const isBusy = verificationBusy === doc.id;
                        const label = doc.document_type.replace(/_/g, " ");
                        const { text, fileUrl } = docValueOrUrl(doc);
                        return (
                          <div
                            key={doc.document_type}
                            className="border border-border rounded-lg p-3"
                          >
                            <div className="flex items-center justify-between mb-2">
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-bold capitalize">
                                  {label}
                                  {doc.required && (
                                    <span className="text-danger ml-1">*</span>
                                  )}
                                </div>
                                {text && (
                                  <div className="text-[11px] text-text mt-0.5 break-all">
                                    {text}
                                  </div>
                                )}
                                {fileUrl && doc.status !== "not_uploaded" && (
                                  <a
                                    href={fileUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-[11px] text-primary font-bold underline mt-0.5 inline-block"
                                  >
                                    View file
                                  </a>
                                )}
                                <div className="text-[10px] text-faint mt-0.5">
                                  {doc.status === "not_uploaded"
                                    ? "Not uploaded"
                                    : doc.status.toUpperCase()}
                                </div>
                              </div>
                              {doc.status !== "not_uploaded" && (
                                <Badge
                                  variant={
                                    (doc.status === "approved"
                                      ? "active"
                                      : doc.status === "rejected"
                                      ? "rejected"
                                      : "pending") as any
                                  }
                                >
                                  {doc.status}
                                </Badge>
                              )}
                            </div>
                            {doc.rejection_reason && (
                              <div className="text-[11px] text-danger bg-[#FCEAE9] rounded p-2 mb-2">
                                Reason: {doc.rejection_reason}
                              </div>
                            )}
                            {doc.status !== "not_uploaded" && (
                              <div className="flex gap-2">
                                {doc.status !== "approved" && (
                                  <Button
                                    size="sm"
                                    variant="teal"
                                    disabled={isBusy}
                                    onClick={() => handleVerifyAction(doc, "approve")}
                                  >
                                    Approve
                                  </Button>
                                )}
                                {doc.status !== "rejected" && (
                                  <Button
                                    size="sm"
                                    variant="dangerGhost"
                                    disabled={isBusy}
                                    onClick={() => openReject(doc)}
                                  >
                                    Reject
                                  </Button>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {verification.documents.some((d) => d.status === "pending") && (
                      <Button
                        block
                        variant="primary"
                        disabled={verificationBusy === "all"}
                        onClick={handleApproveAll}
                      >
                        {verificationBusy === "all"
                          ? "Approving…"
                          : "Approve All Pending"}
                      </Button>
                    )}
                  </>
                )}
              </CardBody>
            </Card>

            {/* ACCOUNT CONTROLS */}
            <Card>
              <CardHeader>
                <h3 className="text-[15px]">Account Controls</h3>
                {employer.account_status && (
                  <Badge variant={accountStatusVariant(employer.account_status) as any}>
                    {accountStatusLabel(employer.account_status)}
                  </Badge>
                )}
              </CardHeader>
              <CardBody>
                {!employer.user_id ? (
                  <p className="text-xs text-faint">
                    No user account is linked to this employer profile.
                  </p>
                ) : isDeleted ? (
                  <div className="text-xs text-muted">
                    This account has been <span className="font-bold text-danger">deleted</span>.
                    The email and phone have been anonymized. No further actions are available.
                  </div>
                ) : (
                  <>
                    <p className="text-xs text-muted mb-4 leading-relaxed">
                      {isActive
                        ? "This account is currently active. You can suspend, deactivate, or delete it below."
                        : "This account is currently blocked from logging in. You can reactivate it or delete it permanently."}
                    </p>
                    <div className="flex flex-col gap-2">
                      {isActive && (
                        <>
                          <Button
                            block
                            variant="ghost"
                            disabled={actionStatus !== null}
                            onClick={() => handleStatusChange("SUSPENDED")}
                          >
                            {actionStatus === "SUSPENDED" ? "Suspending…" : "Suspend Account"}
                          </Button>
                          <Button
                            block
                            variant="ghost"
                            disabled={actionStatus !== null}
                            onClick={() => handleStatusChange("INACTIVE")}
                          >
                            {actionStatus === "INACTIVE" ? "Deactivating…" : "Deactivate Account"}
                          </Button>
                        </>
                      )}
                      {isBlocked && (
                        <Button
                          block
                          variant="teal"
                          disabled={actionStatus !== null}
                          onClick={() => handleStatusChange("ACTIVE")}
                        >
                          {actionStatus === "ACTIVE" ? "Reactivating…" : "Reactivate Account"}
                        </Button>
                      )}
                      <Button
                        block
                        variant="dangerGhost"
                        disabled={actionStatus !== null}
                        onClick={() => handleStatusChange("DELETED")}
                      >
                        {actionStatus === "DELETED" ? "Deleting…" : "Delete Account"}
                      </Button>
                    </div>
                  </>
                )}
              </CardBody>
            </Card>

            {/* Profile Status */}
            <Card>
              <CardHeader>
                <h3 className="text-[15px]">Profile Status</h3>
              </CardHeader>
              <CardBody>
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between py-2 border-b border-border">
                    <span className="text-sm text-muted">Reference</span>
                    <span className="text-sm font-mono font-bold">{employer.reference}</span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-border">
                    <span className="text-sm text-muted">Profile</span>
                    <span className="text-sm font-bold">
                      {employer.status === "registered" ? "Registered" : "Pending"}
                    </span>
                  </div>
                  {/* NEW: Verification row */}
                  <div className="flex items-center justify-between py-2 border-b border-border">
                    <span className="text-sm text-muted">Verification</span>
                    <span
                      className={`text-sm font-bold ${
                        isVerified ? "text-success" : ""
                      }`}
                    >
                      {verificationStatusLabel(employer.verification_status)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-border">
                    <span className="text-sm text-muted">Created</span>
                    <span className="text-sm font-bold">{formatDate(employer.created_at)}</span>
                  </div>
                  <div className="flex items-center justify-between py-2">
                    <span className="text-sm text-muted">Submitted</span>
                    <span className="text-sm font-bold">
                      {employer.submitted_at ? formatDate(employer.submitted_at) : "—"}
                    </span>
                  </div>
                </div>
              </CardBody>
            </Card>

            {/* Consent */}
            <Card>
              <CardHeader>
                <h3 className="text-[15px]">Consent</h3>
              </CardHeader>
              <CardBody>
                <ConsentRow label="Terms & Conditions" accepted={employer.terms_accepted} />
                <ConsentRow label="Privacy Policy" accepted={employer.privacy_accepted} />
              </CardBody>
            </Card>
          </div>
        </div>
      </div>

      {/* REJECT MODAL */}
      {rejectTarget && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-5 w-full max-w-md">
            <h3 className="text-[15px] font-bold mb-1">
              Reject {rejectTarget.document_type.replace(/_/g, " ")}
            </h3>
            <p className="text-xs text-muted mb-3">
              Please provide a reason. The user will see this and can re-upload.
            </p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={3}
              placeholder="e.g. Image is blurry, please upload a clearer copy."
              className="w-full px-3 py-2 rounded-lg border border-border text-sm outline-none focus:border-primary resize-none"
            />
            <div className="flex gap-2 mt-4 justify-end">
              <Button variant="ghost" onClick={() => setRejectTarget(null)}>
                Cancel
              </Button>
              <Button variant="dangerGhost" onClick={submitReject}>
                Reject Document
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}