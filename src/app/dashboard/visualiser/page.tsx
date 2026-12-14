import { VisualiserFrame } from "@/components/admin/visualiser-frame";
import { requireUser } from "@/lib/auth";
import { planOf } from "@/lib/plans";

export const metadata = { title: "Visualiser" };

// Artist logins use their label's plan: a roster artist on a paid label gets the full visualiser.
export default async function DashboardVisualiserPage() {
  const user = await requireUser("artist");
  const plan = planOf(user.organization.plan);
  return <VisualiserFrame planName={plan.name} unlimited={plan.visualiser} />;
}
