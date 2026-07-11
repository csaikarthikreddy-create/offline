import { getUser } from "@/lib/session";
import { remintUsernameIfNeeded } from "@/lib/services";
import NavBar from "./NavBar";

/** One slim bar everywhere: the way home on the left, you on the right. */
export default async function Nav() {
  let user = await getUser();
  if (user) user = (await remintUsernameIfNeeded(user.id)) ?? user;
  return <NavBar name={user?.name ?? null} />;
}
