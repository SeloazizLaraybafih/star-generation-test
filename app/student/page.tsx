import { Card, CardTitle } from "@/components/ui/Card";

export default function StudentOverview() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold text-navy">Student overview</h1>
      <Card>
        <CardTitle>Welcome back 👋</CardTitle>
        <p className="mt-1 text-sm text-muted">
          You&apos;re signed in as a student. Your classes, invoices, schedule
          and hours remaining will appear here.
        </p>
      </Card>
    </div>
  );
}
