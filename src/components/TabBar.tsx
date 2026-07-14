import { getUser } from "@/lib/session";
import { liveNow } from "@/lib/services";
import TabBarClient from "./TabBarClient";

/** Bottom tabs, members only — thumb-zone nav on phones. Cold visitors
 *  keep the top-bar links; desktop keeps the top bar (tabs hide on lg). */
export default async function TabBar() {
  const user = await getUser();
  if (!user) return null;
  const live = await liveNow(user.id).catch(() => []);
  return <TabBarClient name={user.name} liveCount={live.length} />;
}
