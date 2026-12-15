import type { Metadata } from "next";
import AuditClient from "@/components/soc/AuditClient";

export const metadata: Metadata = {
  title: "Audit & Investigation — AFA",
  description: "Search, filter and export the append-only record of every simulation.",
};

export default function AuditPage() {
  return <AuditClient />;
}
