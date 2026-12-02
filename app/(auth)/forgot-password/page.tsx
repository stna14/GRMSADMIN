"use client";

import { useState } from "react";
import Link from "next/link";
import { Button, Input } from "@/components/ui";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");

  return (
    <div className="panel max-w-[440px] w-full p-9">
      <div className="font-mono text-[11px] text-muted tracking-[0.1em] uppercase font-bold">
        Account Recovery
      </div>
      <h2 className="text-[22px] mt-1.5">Forgot your password?</h2>
      <p className="text-muted text-sm mt-2">
        Enter your registered email and we&apos;ll send reset instructions.
      </p>
      <div className="mt-5">
        <Input
          label="Email address"
          type="email"
          placeholder="you@grms-agency.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>
      <Link href="/reset-password" className="no-underline">
        <Button block className="mt-6">
          Send Reset Instructions →
        </Button>
      </Link>
      <p className="text-center text-sm text-muted mt-5">
        Remembered it?{" "}
        <Link href="/login" className="text-primary font-bold no-underline">
          Back to Sign in
        </Link>
      </p>
    </div>
  );
}
