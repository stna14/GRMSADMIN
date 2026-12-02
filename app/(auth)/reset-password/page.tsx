"use client";

import { useState } from "react";
import Link from "next/link";
import { Button, Input } from "@/components/ui";

export default function ResetPasswordPage() {
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");

  return (
    <div className="panel max-w-[440px] w-full p-9">
      <div className="font-mono text-[11px] text-muted tracking-[0.1em] uppercase font-bold">
        Account Recovery
      </div>
      <h2 className="text-[22px] mt-1.5">Set a new password</h2>
      <p className="text-muted text-sm mt-2">
        Reset link verified for <b className="text-text">d.kimaro@drms-agency.com</b>
      </p>
      <div className="mt-5">
        <Input
          label="New password"
          type="password"
          placeholder="••••••••••"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
        />
        <Input
          label="Confirm password"
          type="password"
          placeholder="••••••••••"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
        />
      </div>
      <Link href="/dashboard" className="no-underline">
        <Button block className="mt-6">
          Reset Password →
        </Button>
      </Link>
    </div>
  );
}
