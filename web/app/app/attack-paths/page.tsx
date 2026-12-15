import type { Metadata } from "next";
import AttackPathClient from "@/components/soc/AttackPathClient";

export const metadata: Metadata = {
  title: "Attack Path Explorer — AFA",
  description: "Replay any synthetic run as a MITRE-tagged kill chain, step by step.",
};

export default function AttackPathsPage() {
  return <AttackPathClient />;
}
