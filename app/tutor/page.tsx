import { Card, CardTitle } from "@/components/ui/Card";

export default function TutorOverview() {
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold text-navy">Tutor overview</h1>
      <Card>
        <CardTitle>Welcome back 👋</CardTitle>
        <p className="mt-1 text-sm text-muted">
          You&apos;re signed in as a tutor. Your schedule, logbooks and earnings
          will appear here.
        </p>
      </Card>
    </div>
  );
}
