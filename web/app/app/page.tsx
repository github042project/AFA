import type { Metadata } from "next";
import DashboardClient from "@/components/soc/DashboardClient";

export const metadata: Metadata = {
  title: "SOC Command Center — AFA",
  description: "Simulation metrics, trends and findings computed from real AFA runs.",
};

export default function AppDashboardPage() {
  return <DashboardClient />;
}
