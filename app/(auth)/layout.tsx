import { ReactNode } from "react";

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 min-h-screen">
      <div className="hidden md:flex flex-col justify-between bg-gradient-to-br from-primary-deep to-primary p-12 text-white relative overflow-hidden">
        <div className="flex items-center gap-3">
          <svg width="26" height="26" viewBox="0 0 30 30" fill="none">
            <rect x="1" y="1" width="28" height="28" rx="8" fill="white" fillOpacity="0.12" />
            <path
              d="M8 20 L14 9 L17 15 L22 9"
              stroke="#F2790F"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <div className="font-display font-extrabold text-base">
            GRMS
            <small className="block font-mono text-orange text-[9px] tracking-[0.12em] font-semibold">
              ADMIN PORTAL
            </small>
          </div>
        </div>
        <div className="mt-16">
          <h2 className="text-3xl leading-tight max-w-[380px] text-white">
            The control center between employers and guards.
          </h2>
          <p className="text-[#C6CEEE] text-sm mt-4 max-w-[380px] leading-relaxed">
            Review employer requests, screen and verify guards, publish jobs, and manage every
            recruitment checkpoint from a single workspace.
          </p>
          <div className="bg-white/7 border border-white/14 rounded-xl p-5 mt-8">
            <div className="flex gap-3 items-start py-2">
              <div className="w-[22px] h-[22px] rounded-md bg-orange text-white flex items-center justify-center font-mono text-[10px] font-bold shrink-0">
                1
              </div>
              <div className="text-xs text-[#DCE1F5] leading-relaxed">
                Approve employer requests & publish jobs
              </div>
            </div>
            <div className="flex gap-3 items-start py-2">
              <div className="w-[22px] h-[22px] rounded-md bg-orange text-white flex items-center justify-center font-mono text-[10px] font-bold shrink-0">
                2
              </div>
              <div className="text-xs text-[#DCE1F5] leading-relaxed">
                Screen, verify and interview applicants
              </div>
            </div>
            <div className="flex gap-3 items-start py-2">
              <div className="w-[22px] h-[22px] rounded-md bg-orange text-white flex items-center justify-center font-mono text-[10px] font-bold shrink-0">
                3
              </div>
              <div className="text-xs text-[#DCE1F5] leading-relaxed">
                Confirm meetings and assign guards
              </div>
            </div>
          </div>
        </div>
        <div className="font-mono text-[10px] text-[#8892C4]">
          © 2026 GRMS ADMIN PORTAL — RECRUITMENT AGENCY ACCESS
        </div>
      </div>
      <div className="flex items-center justify-center p-8 bg-bg">
        <div className="w-full max-w-[430px]">{children}</div>
      </div>
    </div>
  );
}
