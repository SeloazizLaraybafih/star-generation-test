import { requireRole } from "@/lib/auth";
import { DashboardShell } from "@/components/DashboardShell";

export default async function TutorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await requireRole("tutor");
  return (
    <DashboardShell
      role="tutor"
      name={profile.full_name}
      nav={[
        { href: "/tutor", label: "Overview" },
        { href: "/tutor/schedule", label: "Schedule" },
        { href: "/tutor/logbooks", label: "Logbooks" },
        { href: "/tutor/earnings", label: "Earnings" },
      ]}
    >
      {children}
    </DashboardShell>
  );
}
