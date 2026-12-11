import { logoutAction } from "@/lib/actions/auth";
import { requireUser } from "@/lib/session";
import { getHomeSummary } from "@/lib/stats";

export const metadata = { title: "Profil" };

export default async function Profile() {
  const user = await requireUser();
  const s = getHomeSummary(user.id);
  return (
    <div className="space-y-5">
      <h1 className="font-title text-4xl">Profil</h1>
      <div className="card p-5 text-center">
        <div className="font-title mx-auto grid h-20 w-20 place-items-center rounded-full border-2 border-toxic-dim bg-surface-2 text-4xl text-toxic">{user.username.slice(0, 1).toUpperCase()}</div>
        <p className="font-title mt-3 text-3xl">{user.username}</p>
        <p className="text-sm text-muted">{s.games} parties · record manche {s.best ?? "–"}</p>
      </div>
      <p className="text-sm text-muted">Les autres joueurs te retrouvent grâce à ton pseudo pour t'ajouter à leurs parties.</p>
      <form action={logoutAction}><button className="btn-ghost w-full">Se déconnecter</button></form>
    </div>
  );
}
