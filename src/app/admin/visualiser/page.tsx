import { VisualiserFrame } from "@/components/admin/visualiser-frame";
import { requireUser } from "@/lib/auth";
import { planOf } from "@/lib/plans";

export const metadata = { title: "Visualiser" };

export default async function AdminVisualiserPage() {
  const user = await requireUser("label");
  const plan = planOf(user.organization.plan);
  return <VisualiserFrame planName={plan.name} unlimited={plan.visualiser} billingHref="/admin/settings/billing" />;
}
