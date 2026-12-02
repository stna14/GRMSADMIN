"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Card, CardHeader, CardBody, Badge, Button, Avatar } from "@/components/ui";
import { DonutChart, DonutSlice } from "@/components/ui/donut-chart";
import { api, ApiError } from "@/lib/api";

// ---------- Palette ----------
const COLORS = {
  navy: "#22348F",
  orange: "#F2790F",
  teal: "#0EA394",
  success: "#17A567",
  danger: "#DE4A45",
  faint: "#9AA2BC",
};

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "";

function buildFileUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith("http")) return path;
  const base = (API_URL ?? "").replace(/\/+$/, "");
  const clean = path.replace(/^\/+/, "");
  return `${base}/${clean}`;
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

// ---------- Types ----------
interface EmployeeDocument {
  id: string;
  document_type_code: string;
  file_name: string | null;
  file_path: string;
  verified_status: string | null;
  uploaded_at: string | null;
}

interface EmployeeApplication {
  id: string;
  reference: string;
  job_id: string;
  job_title: string;
  company_name: string;
  status: string;
  applied_at: string | null;
  reviewed_at: string | null;
}

interface ApplicationStats {
  total: number;
  submitted: number;
  under_review: number;
  accepted: number;
  rejected: number;
  withdrawn: number;
}

interface EmployeePermit {
  has_permit: boolean;
  permit_number: string | null;
  permit_image: string | null;
}

interface EmployeeDetail {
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
  date_of_birth: string | null;
  physical_address: string | null;
  profile_photo_document_id: string | null;
  nida_number: string | null;
  nida_front_image: string | null;
  nida_back_image: string | null;
  permit?: EmployeePermit | null;
  verification_status: string | null;
  payment_status: string | null;
  documents: EmployeeDocument[];
  applications: EmployeeApplication[];
  application_stats: ApplicationStats;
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

function statusBadgeVariant(status: string): string {
  switch (status) {
    case "approved":
    case "accepted":
    case "verified":
      return "active";
    case "submitted":
    case "under_review":
    case "pending":
      return "pending";
    case "corrections_required":
      return "teal";
    case "rejected":
      return "rejected";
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

function docLabel(code: string): string {
  switch (code) {
    case "nida_number": return "NIDA Number";
    case "permit_number": return "Permit Number";
    case "permit_image": return "Permit Image";
    case "cv": return "CV / Resume";
    case "academic_certificate": return "Academic Certificate";
    case "trade_certificate": return "Trade Certificate";
    default: return code.replace(/_/g, " ");
  }
}

// ---------- Page ----------
export default function EmployeeDetailPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";

  const [employee, setEmployee] = useState<EmployeeDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionStatus, setActionStatus] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [verification, setVerification] = useState<VerificationSummary | null>(null);
  const [verificationBusy, setVerificationBusy] = useState<string | null>(null);

  // Reject modal supports a single doc OR "all"
  const [rejectTarget, setRejectTarget] = useState<VerificationDoc | "all" | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const [empData, verifData] = await Promise.all([
        api.get<EmployeeDetail>(`/api/v1/admin/employees/${id}`),
        api.get<VerificationSummary>(`/api/v1/admin/employees/${id}/verification`),
      ]);
      setEmployee(empData);
      setVerification(verifData);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to load guard.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleStatusChange(newStatus: string) {
    if (!employee?.user_id) return;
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
      await api.patch(`/api/v1/admin/users/${employee.user_id}/status`, {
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

  async function approveOne(doc: VerificationDoc) {
    if (!doc.id || verificationBusy) return;
    setVerificationBusy(doc.id);
    try {
      await api.patch(`/api/v1/admin/verification/${doc.id}/approve`, {});
      await load();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : "Failed to approve");
    } finally {
      setVerificationBusy(null);
    }
  }

  async function rejectOne(doc: VerificationDoc, reason: string) {
    if (!doc.id) return;
    try {
      await api.patch(`/api/v1/admin/verification/${doc.id}/reject`, { reason });
      await load();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : "Failed to reject");
    }
  }

  async function handleApproveAll() {
    if (!employee) return;
    if (!confirm("Approve all pending documents for this guard?")) return;
    setVerificationBusy("all");
    try {
      await api.patch(`/api/v1/admin/employees/${employee.id}/verification/approve-all`);
      await load();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : "Failed");
    } finally {
      setVerificationBusy(null);
    }
  }

  async function handleRejectAll(reason: string) {
    if (!employee) return;
    setVerificationBusy("all");
    try {
      await api.patch(`/api/v1/admin/employees/${employee.id}/verification/reject-all`, { reason });
      await load();
    } catch (err) {
      alert(err instanceof ApiError ? err.message : "Failed");
    } finally {
      setVerificationBusy(null);
    }
  }

  function openRejectSingle(doc: VerificationDoc) {
    setRejectTarget(doc);
    setRejectReason("");
  }

  function openRejectAll() {
    setRejectTarget("all");
    setRejectReason("");
  }

  async function submitReject() {
    if (!rejectTarget) return;
    if (!rejectReason.trim()) {
      alert("Reason is required");
      return;
    }
    const t = rejectTarget;
    const r = rejectReason.trim();
    setRejectTarget(null);
    if (t === "all") {
      await handleRejectAll(r);
    } else {
      setVerificationBusy(t.id);
      await rejectOne(t, r);
      setVerificationBusy(null);
    }
  }

  // ---- Map: doc_type -> file url OR text value ----
  function docValueOrUrl(doc: VerificationDoc): { text?: string; fileUrl?: string } {
    if (!employee) return {};
    switch (doc.document_type) {
      case "nida_number":
        return { text: employee.nida_number ?? undefined };
      case "permit_number":
        return { text: employee.permit?.permit_number ?? undefined };
      case "permit_image":
        return { fileUrl: buildFileUrl(employee.permit?.permit_image) ?? undefined };
      case "cv": {
        const d = employee.documents.find((x) => x.document_type_code === "cv");
        return { fileUrl: d ? buildFileUrl(d.file_path) ?? undefined : undefined };
      }
      case "academic_certificate": {
        const d = employee.documents.find((x) => x.document_type_code === "academic_certificate");
        return { fileUrl: d ? buildFileUrl(d.file_path) ?? undefined : undefined };
      }
      case "trade_certificate": {
        const d = employee.documents.find((x) => x.document_type_code === "trade_certificate");
        return { fileUrl: d ? buildFileUrl(d.file_path) ?? undefined : undefined };
      }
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

  if (error || !employee) {
    return (
      <div className="px-6 md:px-8 pt-7 pb-10">
        <Link href="/dashboard/employees" className="text-xs text-primary font-bold no-underline">
          ← Back to Guards
        </Link>
        <Card className="mt-6 p-6 border-red-200 bg-[#FCEAE9]">
          <div className="text-sm font-extrabold text-danger mb-1">Could not load guard</div>
          <div className="text-xs text-danger">{error ?? "Guard not found"}</div>
        </Card>
      </div>
    );
  }

  const profilePhotoUrl = buildFileUrl(employee.profile_photo_document_id);
  const permitImageUrl = buildFileUrl(employee.permit?.permit_image);
  const permitValue =
    employee.permit?.has_permit === true
      ? employee.permit.permit_number
        ? `Yes — ${employee.permit.permit_number}`
        : "Yes (no number)"
      : employee.permit?.has_permit === false
      ? "No"
      : null;

  const applicationSlices: DonutSlice[] = [
    { label: "Submitted", value: employee.application_stats.submitted, color: COLORS.faint },
    { label: "Under Review", value: employee.application_stats.under_review, color: COLORS.orange },
    { label: "Accepted", value: employee.application_stats.accepted, color: COLORS.success },
    { label: "Rejected", value: employee.application_stats.rejected, color: COLORS.danger },
    { label: "Withdrawn", value: employee.application_stats.withdrawn, color: COLORS.teal },
  ].filter((s) => s.value > 0);

  const statusUpper = employee.account_status?.toUpperCase() ?? "";
  const isActive = statusUpper === "ACTIVE";
  const isBlocked = statusUpper === "SUSPENDED" || statusUpper === "INACTIVE";
  const isDeleted = statusUpper === "DELETED";

  const pendingCount = verification?.documents.filter((d) => d.status === "pending").length ?? 0;

  return (
    <div>
      <div className="px-6 md:px-8 pt-7 pb-5">
        <div className="flex items-center gap-2 text-xs text-faint font-mono mb-1">
          <Link href="/dashboard/employees" className="hover:text-primary transition-colors">
            Guards
          </Link>
          <span>/</span>
          <span className="text-text">{employee.reference}</span>
        </div>
        <div className="flex items-center gap-4 flex-wrap">
          {profilePhotoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profilePhotoUrl}
              alt={employee.name}
              className="w-14 h-14 rounded-full object-cover border border-border"
            />
          ) : (
            <Avatar size="lg">{initials(employee.name)}</Avatar>
          )}
          <div>
            <h1 className="text-[25px]">{employee.name}</h1>
            <div className="flex items-center gap-2 mt-1 flex-wrap">
              <Badge variant={statusBadgeVariant(employee.status) as any}>
                {statusLabel(employee.status)}
              </Badge>
              {employee.account_status && (
                <Badge variant={accountStatusVariant(employee.account_status) as any}>
                  {accountStatusLabel(employee.account_status)}
                </Badge>
              )}
              <span className="font-mono text-[11px] text-faint">{employee.reference}</span>
            </div>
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
          {/* LEFT */}
          <div className="flex flex-col gap-6">
            <Card>
              <CardHeader>
                <h3 className="text-[15px]">Personal Information</h3>
              </CardHeader>
              <CardBody>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
                  <Field label="Full name" value={employee.name} />
                  <Field label="Gender" value={employee.gender} />
                  <Field label="Date of birth" value={employee.date_of_birth ? formatShortDate(employee.date_of_birth) : null} />
                  <Field label="Email" value={employee.email} />
                  <Field label="Phone" value={employee.phone} />
                  <Field label="Country" value={employee.country_name} />
                  <Field label="Region" value={employee.region_name} />
                  <Field label="Physical address" value={employee.physical_address} />
                  <Field label="Permit" value={permitValue} />
                  <div>
                    <div className="text-[11px] text-faint font-bold uppercase tracking-wider mb-1">
                      Permit Image
                    </div>
                    {permitImageUrl ? (
                      <a
                        href={permitImageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-sm font-bold text-primary underline"
                      >
                        View permit image
                      </a>
                    ) : (
                      <div className="text-sm font-bold text-text">—</div>
                    )}
                  </div>
                </div>
              </CardBody>
            </Card>

            {/* ================= MERGED VERIFICATION + DOCUMENTS ================= */}
            <Card>
              <CardHeader>
                <h3 className="text-[15px]">Verification & Documents</h3>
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
                    {/* Bulk actions */}
                    {pendingCount > 0 && (
                      <div className="flex gap-2 mb-4 pb-4 border-b border-border">
                        <Button
                          variant="teal"
                          disabled={verificationBusy === "all"}
                          onClick={handleApproveAll}
                        >
                          {verificationBusy === "all" ? "Working…" : "Approve All"}
                        </Button>
                        <Button
                          variant="dangerGhost"
                          disabled={verificationBusy === "all"}
                          onClick={openRejectAll}
                        >
                          Reject All
                        </Button>
                        <span className="text-xs text-muted self-center">
                          {pendingCount} pending
                        </span>
                      </div>
                    )}

                    {/* Per-document rows */}
                    <div className="flex flex-col gap-2">
                      {verification.documents.map((doc) => {
                        const isBusy = verificationBusy === doc.id;
                        const { text, fileUrl } = docValueOrUrl(doc);
                        const uploaded = doc.status !== "not_uploaded";
                        return (
                          <div
                            key={doc.document_type}
                            className="border border-border rounded-lg p-3"
                          >
                            <div className="flex items-start justify-between gap-2 mb-2">
                              <div className="min-w-0 flex-1">
                                <div className="text-[12.5px] font-bold text-text">
                                  {docLabel(doc.document_type)}
                                  {doc.required && (
                                    <span className="text-danger ml-1">*</span>
                                  )}
                                </div>
                                {text && (
                                  <div className="text-xs text-muted mt-0.5 font-mono">
                                    {text}
                                  </div>
                                )}
                                {!uploaded && (
                                  <div className="text-[11px] text-faint mt-0.5">
                                    Not uploaded
                                  </div>
                                )}
                              </div>
                              {uploaded && (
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

                            {/* Action row */}
                            <div className="flex items-center gap-2 flex-wrap">
                              {fileUrl && (
                                <a
                                  href={fileUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="no-underline"
                                >
                                  <Button size="sm" variant="ghost">
                                    View
                                  </Button>
                                </a>
                              )}
                              {uploaded && doc.status !== "approved" && (
                                <Button
                                  size="sm"
                                  variant="teal"
                                  disabled={isBusy}
                                  onClick={() => approveOne(doc)}
                                >
                                  {isBusy ? "…" : "Approve"}
                                </Button>
                              )}
                              {uploaded && doc.status !== "rejected" && (
                                <Button
                                  size="sm"
                                  variant="dangerGhost"
                                  disabled={isBusy}
                                  onClick={() => openRejectSingle(doc)}
                                >
                                  Reject
                                </Button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
              </CardBody>
            </Card>

            {/* Job Applications */}
            <Card>
              <CardHeader>
                <h3 className="text-[15px]">Job Applications</h3>
              </CardHeader>
              <CardBody>
                {employee.application_stats.total === 0 ? (
                  <div className="text-center py-10 text-xs text-faint">
                    This guard hasn't applied to any jobs yet.
                  </div>
                ) : (
                  <>
                    {applicationSlices.length > 0 && (
                      <div className="pb-5 mb-5 border-b border-border">
                        <DonutChart
                          title={`Overview — ${employee.application_stats.total} application${employee.application_stats.total === 1 ? "" : "s"} total`}
                          slices={applicationSlices}
                          size={140}
                          thickness={18}
                        />
                      </div>
                    )}

                    <div className="overflow-x-auto -mx-5">
                      <table className="w-full border-collapse">
                        <thead>
                          <tr>
                            <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-5 py-2">Job</th>
                            <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-3 py-2">Company</th>
                            <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-3 py-2">Applied</th>
                            <th className="text-left font-mono text-[10px] tracking-[0.06em] uppercase text-faint font-bold px-3 py-2">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {employee.applications.map((app) => (
                            <tr key={app.id} className="border-t border-border">
                              <td className="px-5 py-3.5">
                                <Link href={`/dashboard/applications/${app.id}`} className="no-underline group">
                                  <span className="font-mono text-[11px] font-bold text-primary">
                                    {app.reference}
                                  </span>
                                  <div className="text-[13px] font-bold text-text mt-0.5 group-hover:text-primary transition-colors">
                                    {app.job_title}
                                  </div>
                                </Link>
                              </td>
                              <td className="px-3 py-3.5 text-xs text-muted">{app.company_name}</td>
                              <td className="px-3 py-3.5 text-xs text-muted">
                                {formatShortDate(app.applied_at)}
                              </td>
                              <td className="px-3 py-3.5">
                                <Badge variant={statusBadgeVariant(app.status) as any}>
                                  {statusLabel(app.status)}
                                </Badge>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </CardBody>
            </Card>
          </div>

          {/* RIGHT COLUMN */}
          <div className="flex flex-col gap-6">
            <Card>
              <CardHeader>
                <h3 className="text-[15px]">Account Controls</h3>
                {employee.account_status && (
                  <Badge variant={accountStatusVariant(employee.account_status) as any}>
                    {accountStatusLabel(employee.account_status)}
                  </Badge>
                )}
              </CardHeader>
              <CardBody>
                {!employee.user_id ? (
                  <p className="text-xs text-faint">
                    No user account is linked to this guard profile.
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

            <Card>
              <CardHeader>
                <h3 className="text-[15px]">Profile Status</h3>
              </CardHeader>
              <CardBody>
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between py-2 border-b border-border">
                    <span className="text-sm text-muted">Reference</span>
                    <span className="text-sm font-mono font-bold">{employee.reference}</span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-border">
                    <span className="text-sm text-muted">Status</span>
                    <span className="text-sm font-bold">{statusLabel(employee.status)}</span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-border">
                    <span className="text-sm text-muted">Completion</span>
                    <span className="text-sm font-bold">{Math.round(employee.completion_percent)}%</span>
                  </div>
                  {employee.verification_status && (
                    <div className="flex items-center justify-between py-2 border-b border-border">
                      <span className="text-sm text-muted">Verification</span>
                      <span className="text-sm font-bold capitalize">{employee.verification_status}</span>
                    </div>
                  )}
                  {employee.payment_status && (
                    <div className="flex items-center justify-between py-2 border-b border-border">
                      <span className="text-sm text-muted">Payment</span>
                      <span className="text-sm font-bold capitalize">{employee.payment_status}</span>
                    </div>
                  )}
                  <div className="flex items-center justify-between py-2">
                    <span className="text-sm text-muted">Registered</span>
                    <span className="text-sm font-bold">{formatDate(employee.created_at)}</span>
                  </div>
                </div>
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
              {rejectTarget === "all"
                ? "Reject all pending documents"
                : `Reject ${docLabel(rejectTarget.document_type)}`}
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
                Confirm Reject
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}