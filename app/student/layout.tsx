import { requireRole } from "@/lib/auth";
import { DashboardShell } from "@/components/DashboardShell";

export default async function StudentLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await requireRole("student");
  return (
    <DashboardShell
      role="student"
      name={profile.full_name}
      nav={[
        { href: "/student", label: "Overview" },
        { href: "/student/classes", label: "My Classes" },
        { href: "/student/invoices", label: "Invoices" },
      ]}
    >
      {children}
    </DashboardShell>
  );
}
