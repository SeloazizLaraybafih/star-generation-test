import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";

// Temporary home page: a quick visual check that the brand theme and
// shared components are wired up. This will be replaced by the login
// flow in a later phase.
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-6 py-16">
      <header className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-card bg-navy text-xl font-bold text-gold">
          ★
        </div>
        <div>
          <h1 className="text-2xl font-bold text-navy">Star Generation</h1>
          <p className="text-sm text-muted">Group Class Enrollment &amp; Billing</p>
        </div>
      </header>

      <Card className="flex flex-col gap-5">
        <div>
          <CardTitle>Design system check</CardTitle>
          <p className="mt-1 text-sm text-muted">
            Confirming the brand theme, fonts and shared components are wired up.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button variant="primary">Primary</Button>
          <Button variant="gold">Accent</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="destructive">Destructive</Button>
        </div>

        <div className="flex flex-wrap gap-2">
          <Badge variant="success">Paid</Badge>
          <Badge variant="success">Approved</Badge>
          <Badge variant="warning">Pending</Badge>
          <Badge variant="neutral">Draft</Badge>
          <Badge variant="destructive">Unpaid</Badge>
        </div>
      </Card>
    </main>
  );
}
