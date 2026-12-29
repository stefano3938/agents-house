import { getServerSession } from "@/lib/auth";
import { ensureHouseForUser } from "@/lib/house-db";
import type { UserSession } from "@/types/house";

export async function getAuthenticatedContext(): Promise<{
  user: UserSession & { id: string };
  house: Awaited<ReturnType<typeof ensureHouseForUser>>;
} | null> {
  const sess = await getServerSession();
  if (!sess?.user?.id) return null;

  const u = sess.user as typeof sess.user & {
    organization?: string | null;
    role?: string | null;
  };

  const userSession: UserSession & { id: string } = {
    id: u.id,
    name: u.name || "Usuário",
    email: u.email,
    organization: u.organization || "Minha Equipe",
    role: u.role || "Coordenador",
    loggedInAt: sess.session?.createdAt
      ? new Date(sess.session.createdAt).toISOString()
      : new Date().toISOString(),
    mode: "cloud",
  };

  const house = await ensureHouseForUser({
    userId: userSession.id,
    userName: userSession.name,
    organization: userSession.organization,
  });

  return { user: userSession, house };
}
