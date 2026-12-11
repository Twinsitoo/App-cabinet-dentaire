import { cn } from "@/lib/utils";

export function ToothMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <defs>
        <linearGradient id="tm" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2dd4bf" />
          <stop offset="1" stopColor="#0d9488" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill="#0b1f2a" />
      <path
        d="M11.2 7.5c-2.9 0-4.7 2.3-4.7 5.3 0 2.2.8 3.6 1.4 5 .6 1.5.8 3.3 1.2 5.2.3 1.6.9 2.5 1.9 2.5 1.4 0 1.7-1.6 2.1-3.4.3-1.4.7-2.9 2.9-2.9s2.6 1.5 2.9 2.9c.4 1.8.7 3.4 2.1 3.4 1 0 1.6-.9 1.9-2.5.4-1.9.6-3.7 1.2-5.2.6-1.4 1.4-2.8 1.4-5 0-3-1.8-5.3-4.7-5.3-1.9 0-3 .9-4.8.9s-2.9-.9-4.8-.9Z"
        fill="url(#tm)"
      />
      <circle cx="24.5" cy="7.5" r="2.6" fill="#f97316" stroke="#0b1f2a" strokeWidth="1.2" />
    </svg>
  );
}

export function Logo({ className, light, sub = "Dentaire" }: { className?: string; light?: boolean; sub?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <ToothMark className="size-8" />
      <span className="leading-none">
        <span className={cn("block text-[17px] font-extrabold tracking-tight", light ? "text-white" : "text-ink")}>
          Twin<span className="text-twin">IA</span>
        </span>
        <span className={cn("mt-0.5 block text-[10px] font-semibold uppercase tracking-[0.18em]", light ? "text-teal-300" : "text-brand")}>{sub}</span>
      </span>
    </span>
  );
}
