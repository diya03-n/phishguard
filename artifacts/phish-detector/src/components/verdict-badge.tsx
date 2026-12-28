import { ShieldCheck, AlertTriangle, ShieldAlert } from "lucide-react";
import type { ScanResultVerdict } from "@workspace/api-client-react";

export function VerdictBadge({ verdict, className = "" }: { verdict: ScanResultVerdict | string; className?: string }) {
  if (verdict === "safe") {
    return (
      <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-success/10 text-success border border-success/20 font-medium tracking-wide uppercase ${className}`}>
        <ShieldCheck className="w-4 h-4" />
        <span>SAFE</span>
      </div>
    );
  }
  
  if (verdict === "suspicious") {
    return (
      <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-warning/10 text-warning border border-warning/20 font-medium tracking-wide uppercase ${className}`}>
        <AlertTriangle className="w-4 h-4" />
        <span>SUSPICIOUS</span>
      </div>
    );
  }
  
  if (verdict === "phishing") {
    return (
      <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm bg-destructive/10 text-destructive border border-destructive/20 font-medium tracking-wide uppercase ${className}`}>
        <ShieldAlert className="w-4 h-4" />
        <span>PHISHING</span>
      </div>
    );
  }

  return null;
}
