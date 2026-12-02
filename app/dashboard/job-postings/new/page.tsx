"use client";

import { useEffect, useState, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, CardHeader, CardBody, Badge, Button, Input } from "@/components/ui";
import { api, ApiError } from "@/lib/api";

// ---------- Types ----------
interface Country {
  id: string;
  name: string;
  iso_code_2?: string;
}

interface EmployerOption {
  id: string;
  name: string;
  reference: string;
  type: "COMPANY" | "INDIVIDUAL";
}

interface CreateJobResponse {
  id: string;
  job_reference: string;
  title: string;
  company_name: string;
  status: string;
  message: string;
}

// ---------- Page ----------
export default function NewJobPostingPage() {
  const router = useRouter();

  const [countries, setCountries] = useState<Country[]>([]);
  const [employers, setEmployers] = useState<EmployerOption[]>([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Form state
  const [employerMode, setEmployerMode] = useState<"existing" | "manual">("existing");
  const [employerId, setEmployerId] = useState("");
  const [manualCompanyName, setManualCompanyName] = useState("");

  const [title, setTitle] = useState("");
  const [countryId, setCountryId] = useState("");
  const [regionName, setRegionName] = useState("");
  const [employmentType, setEmploymentType] = useState("full_time");
  const [totalVacancies, setTotalVacancies] = useState("1");
  const [deadline, setDeadline] = useState("");
  const [requirements, setRequirements] = useState("");
  const [description, setDescription] = useState("");

  // ---------- Load config ----------
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [c, emps] = await Promise.all([
          api.get<Country[]>("/api/v1/config/countries"),
          api.get<EmployerOption[]>("/api/v1/admin/employers?status=registered"),
        ]);
        if (!mounted) return;
        setCountries(c);
        setEmployers(emps);

        if (c.length > 0) setCountryId(c[0].id);
        if (emps.length > 0) setEmployerId(emps[0].id);
      } catch (err) {
        if (!mounted) return;
        setLoadError(err instanceof ApiError ? err.message : "Failed to load form data.");
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  // ---------- Submit ----------
  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setSubmitError(null);

    // Local validation
    if (title.trim().length < 3) {
      setSubmitError("Job title must be at least 3 characters.");
      return;
    }
    if (description.trim().length < 10) {
      setSubmitError("Job description must be at least 10 characters.");
      return;
    }
    if (!countryId) {
      setSubmitError("Please select a country.");
      return;
    }
    if (!regionName.trim() || regionName.trim().length < 2) {
      setSubmitError("Region is required (min 2 characters).");
      return;
    }
    const vacancies = parseInt(totalVacancies, 10);
    if (isNaN(vacancies) || vacancies < 1) {
      setSubmitError("Vacancies must be at least 1.");
      return;
    }
    if (!deadline) {
      setSubmitError("Application deadline is required.");
      return;
    }
    if (new Date(deadline) <= new Date()) {
      setSubmitError("Deadline must be in the future.");
      return;
    }
    if (employerMode === "existing" && !employerId) {
      setSubmitError("Please select an employer.");
      return;
    }
    if (employerMode === "manual" && !manualCompanyName.trim()) {
      setSubmitError("Please enter a company name.");
      return;
    }

    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        title: title.trim(),
        description: description.trim(),
        requirements_description: requirements.trim() || null,
        country_id: countryId,
        region_name: regionName.trim(),
        location: regionName.trim(),
        total_vacancies: vacancies,
        application_deadline: deadline,
        employment_type: employmentType,
      };

      if (employerMode === "existing") {
        payload.employer_id = employerId;
      } else {
        payload.company_name = manualCompanyName.trim();
      }

      const result = await api.post<CreateJobResponse>("/api/v1/admin/jobs", payload);

      // Redirect to the job detail page
      router.replace(`/dashboard/job-postings/${result.id}`);
    } catch (err) {
      setSubmitError(err instanceof ApiError ? err.message : "Failed to create job.");
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="px-6 md:px-8 pt-7 pb-10">
        <div className="h-6 w-48 bg-[#EEF0F5] rounded mb-3 animate-pulse" />
        <div className="h-9 w-72 bg-[#EEF0F5] rounded mb-6 animate-pulse" />
        <div className="h-96 bg-[#EEF0F5] rounded-xl animate-pulse" />
      </div>
    );
  }

  if (loadError) {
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
            Could not load form data
          </div>
          <div className="text-xs text-danger">{loadError}</div>
        </Card>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="px-6 md:px-8 pt-7 pb-5">
        <div className="flex items-center gap-2 mb-1 text-xs text-faint font-mono">
          <Link
            href="/dashboard/job-postings"
            className="hover:text-primary transition-colors"
          >
            Job Postings
          </Link>
          <span>/</span>
          <span className="text-text">New</span>
        </div>
        <div className="flex items-end justify-between flex-wrap gap-4">
          <div>
            <h1 className="text-[25px]">Create Job Posting</h1>
            <p className="text-sm text-muted mt-1">
              Fill in the details below. Job will be queued for review before publishing.
            </p>
          </div>
        </div>
      </div>

      <div className="px-6 md:px-8 pb-10">
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6">
            {/* LEFT — form */}
            <div className="flex flex-col gap-6">
              {/* Employer selection */}
              <Card>
                <CardHeader>
                  <h3 className="text-[15px]">Employer</h3>
                  <Badge variant="teal">Internal</Badge>
                </CardHeader>
                <CardBody>
                  {/* Mode toggle */}
                  <div className="flex gap-2 mb-4">
                    <button
                      type="button"
                      onClick={() => setEmployerMode("existing")}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                        employerMode === "existing"
                          ? "bg-primary-deep text-white border-primary-deep"
                          : "bg-white text-text border-border hover:border-primary hover:text-primary"
                      }`}
                    >
                      Select registered employer
                    </button>
                    <button
                      type="button"
                      onClick={() => setEmployerMode("manual")}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                        employerMode === "manual"
                          ? "bg-primary-deep text-white border-primary-deep"
                          : "bg-white text-text border-border hover:border-primary hover:text-primary"
                      }`}
                    >
                      Enter company name manually
                    </button>
                  </div>

                  {employerMode === "existing" ? (
                    <div>
                      <label className="block text-xs font-bold text-text mb-1.5">
                        Employer
                      </label>
                      <select
                        value={employerId}
                        onChange={(e) => setEmployerId(e.target.value)}
                        className="w-full px-3.5 py-3 rounded-[10px] border border-border bg-white font-sans text-sm text-text outline-none focus:border-primary focus:shadow-[0_0_0_4px_rgba(34,52,143,0.10)]"
                      >
                        {employers.length === 0 ? (
                          <option value="">No registered employers found</option>
                        ) : (
                          employers.map((e) => (
                            <option key={e.id} value={e.id}>
                              {e.name} ({e.reference}) — {e.type}
                            </option>
                          ))
                        )}
                      </select>
                    </div>
                  ) : (
                    <Input
                      label="Company Name"
                      placeholder="e.g. Freelance Haulage Co."
                      value={manualCompanyName}
                      onChange={(e) => setManualCompanyName(e.target.value)}
                    />
                  )}
                </CardBody>
              </Card>

              {/* Job details */}
              <Card>
                <CardHeader>
                  <h3 className="text-[15px]">Job Details</h3>
                  <Badge variant="recruit">Public</Badge>
                </CardHeader>
                <CardBody>
                  <Input
                    label="Job Title"
                    placeholder="e.g. Fuel Tanker Guard"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="mt-5">
                      <label className="block text-xs font-bold text-text mb-1.5">
                        Country
                      </label>
                      <select
                        value={countryId}
                        onChange={(e) => setCountryId(e.target.value)}
                        className="w-full px-3.5 py-3 rounded-[10px] border border-border bg-white font-sans text-sm text-text outline-none focus:border-primary focus:shadow-[0_0_0_4px_rgba(34,52,143,0.10)]"
                      >
                        {countries.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <Input
                      label="Region"
                      placeholder="e.g. Dar es Salaam"
                      value={regionName}
                      onChange={(e) => setRegionName(e.target.value)}
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="mt-5">
                      <label className="block text-xs font-bold text-text mb-1.5">
                        Employment Type
                      </label>
                      <select
                        value={employmentType}
                        onChange={(e) => setEmploymentType(e.target.value)}
                        className="w-full px-3.5 py-3 rounded-[10px] border border-border bg-white font-sans text-sm text-text outline-none focus:border-primary focus:shadow-[0_0_0_4px_rgba(34,52,143,0.10)]"
                      >
                        <option value="full_time">Full Time</option>
                        <option value="part_time">Part Time</option>
                      </select>
                    </div>
                    <Input
                      label="Number of Positions"
                      placeholder="e.g. 5"
                      type="number"
                      value={totalVacancies}
                      onChange={(e) => setTotalVacancies(e.target.value)}
                      required
                    />
                    <Input
                      label="Application Deadline"
                      type="date"
                      value={deadline}
                      onChange={(e) => setDeadline(e.target.value)}
                      required
                    />
                  </div>
                </CardBody>
              </Card>

              {/* Description & requirements */}
              <Card>
                <CardHeader>
                  <h3 className="text-[15px]">Description & Requirements</h3>
                  <Badge variant="recruit">Public</Badge>
                </CardHeader>
                <CardBody>
                  <div className="mt-2">
                    <label className="block text-xs font-bold text-text mb-1.5">
                      Job Requirements (optional)
                    </label>
                    <textarea
                      value={requirements}
                      onChange={(e) => setRequirements(e.target.value)}
                      rows={4}
                      placeholder="List key requirements…"
                      className="w-full px-3.5 py-3 rounded-[10px] border border-border bg-white font-sans text-sm text-text outline-none transition-all duration-150 resize-none focus:border-primary focus:shadow-[0_0_0_4px_rgba(34,52,143,0.10)]"
                    />
                  </div>
                  <div className="mt-5">
                    <label className="block text-xs font-bold text-text mb-1.5">
                      Job Description
                    </label>
                    <textarea
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      rows={5}
                      placeholder="Describe the role, responsibilities, and benefits (min 10 characters)…"
                      className="w-full px-3.5 py-3 rounded-[10px] border border-border bg-white font-sans text-sm text-text outline-none transition-all duration-150 resize-none focus:border-primary focus:shadow-[0_0_0_4px_rgba(34,52,143,0.10)]"
                      required
                    />
                  </div>
                </CardBody>
              </Card>
            </div>

            {/* RIGHT — sticky submit */}
            <div className="flex flex-col gap-6">
              <Card className="lg:sticky lg:top-20">
                <CardHeader>
                  <h3 className="text-[15px]">Publish</h3>
                </CardHeader>
                <CardBody>
                  <p className="text-xs text-muted mb-4 leading-relaxed">
                    When you submit, the job is created with status{" "}
                    <span className="font-bold text-text">review</span>. It must be
                    approved before it goes live for guards.
                  </p>

                  {submitError && (
                    <div className="mb-4 px-3.5 py-2.5 rounded-[10px] bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                      {submitError}
                    </div>
                  )}

                  <Button
                    block
                    variant="orange"
                    type="submit"
                    disabled={submitting}
                  >
                    {submitting ? "Creating…" : "Create Job"}
                  </Button>

                  <Link
                    href="/dashboard/job-postings"
                    className="block mt-2 no-underline"
                  >
                    <Button block variant="ghost" type="button" disabled={submitting}>
                      Cancel
                    </Button>
                  </Link>
                </CardBody>
              </Card>

              <Card className="p-4 bg-[#FFF8F3] border-orange-bg">
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-lg bg-orange-bg text-orange flex items-center justify-center shrink-0">
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <circle cx="12" cy="12" r="10" />
                      <path d="M12 16v-4M12 8h.01" />
                    </svg>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-text">Review workflow</div>
                    <p className="text-[11px] text-muted mt-1 leading-relaxed">
                      After creating, the job appears in the "Pending Review" tab.
                      Approve it from there to publish.
                    </p>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}