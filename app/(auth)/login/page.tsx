"use client";

import { useState, FormEvent, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, Input } from "@/components/ui";
import { login, ApiError } from "@/lib/api";

// Inner component — uses useSearchParams(), must be inside <Suspense>
function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;

    setError(null);

    if (!email.trim() || !password) {
      setError("Email and password are required.");
      return;
    }

    setLoading(true);
    try {
      await login(email.trim(), password);
      router.replace(next);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 401) {
          setError("Invalid email or password.");
        } else if (err.status === 403) {
          setError(err.message || "This account cannot access the admin portal.");
        } else if (err.status === 0) {
          setError("Cannot reach the server. Please try again.");
        } else {
          setError(err.message);
        }
      } else {
        setError("Something went wrong. Please try again.");
      }
      setLoading(false);
    }
  }

  return (
    <form className="auth-card" onSubmit={handleSubmit}>
      <div className="font-mono text-[11px] text-muted tracking-[0.1em] uppercase font-bold">
        Agency Staff Access
      </div>
      <h2 className="text-[27px] mt-1.5">Sign in to Admin Portal</h2>
      <p className="text-muted text-sm mt-2 leading-relaxed">
        Authorized recruitment-agency staff only.
      </p>

      <div className="mt-5">
        <Input
          label="Email address"
          type="email"
          placeholder="you@drms-agency.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          disabled={loading}
          required
        />
        <Input
          label="Password"
          type="password"
          placeholder="••••••••••"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          disabled={loading}
          required
        />
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 px-3.5 py-2.5 rounded-[10px] bg-red-50 border border-red-200 text-red-700 text-xs font-medium"
        >
          {error}
        </div>
      )}

      <div className="flex justify-between items-center mt-4 text-xs">
        <label className="flex items-center gap-2 font-medium text-muted cursor-pointer">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="w-auto"
            disabled={loading}
          />
          Remember me
        </label>
        <Link
          href="/forgot-password"
          className="text-primary font-bold no-underline"
        >
          Forgot password?
        </Link>
      </div>

      <Button block className="mt-6" type="submit" disabled={loading}>
        {loading ? "Signing in…" : "Sign in"}
        {!loading && (
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
          >
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        )}
      </Button>

      <p className="text-center text-xs text-muted mt-5">
        Suspended admin accounts cannot log in. Contact your Super Admin for
        access.
      </p>
    </form>
  );
}

// Outer component — wraps the form in a Suspense boundary
export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="auth-card">
          <div className="text-center text-muted text-sm py-10">Loading…</div>
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}