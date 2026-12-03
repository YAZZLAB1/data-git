import { requireUser } from "@/server/auth/session";
import { withUser } from "@/server/db";
import { getDebtOverview } from "@/server/services/debt";
import { DebtView } from "@/components/debt/debt-view";
import { todayInZone } from "@/lib/period";

export const metadata = { title: "Debt" };

export default async function DebtPage() {
  const user = await requireUser();
  const today = todayInZone(user.timezone);
  const data = await withUser(user.id, (tx) => getDebtOverview(tx, user.id, user.baseCurrency, today));
  return <DebtView data={data} />;
}
