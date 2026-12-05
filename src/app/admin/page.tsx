import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { Logo } from "@/components/marca/Logo";
import { Aviso } from "@/components/ui";
import { conferirAdmin, resumoAdmin } from "@/lib/admin";
import { avisarTentativaAdmin } from "@/lib/push";
import { usuarioAtual } from "@/lib/sessao";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { BotaoEstabelecimento } from "./BotaoEstabelecimento";

export const metadata = { title: "Admin · Agendaí", robots: { index: false } };

const quando = (iso: string) => new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" }).format(new Date(iso));

export default async function Admin() {
  const db = criarClienteAdmin();
  const ip = ((await headers()).get("x-forwarded-for") ?? "anon").split(",")[0].trim();
  const u = await usuarioAtual();
  if (!(await conferirAdmin(db, u, ip))) {
    after(() => avisarTentativaAdmin({ uid: u?.id ?? null, email: u?.email ?? null, ip }));
    notFound();
  }
  const r = await resumoAdmin(db);

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-4 py-8">
      <div className="flex items-center justify-between">
        <Logo className="text-2xl" />
        {/* <a> de propósito: <Link> pré-carregaria a rota e geraria backups sem ninguém clicar. */}
        <a href="/api/admin?backup=1" download className="rounded-full bg-tinta px-5 py-2.5 text-sm font-extrabold text-fundo">
          Baixar backup
        </a>
      </div>

      {r.travado && <Aviso tipo="erro">Modo trava LIGADO (SOMENTE_LEITURA): ninguém consegue marcar, cancelar ou editar. Tire a variável na Vercel para voltar ao normal.</Aviso>}

      <section className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-linha bg-cartao p-4">
          <b className="block text-3xl tabular-nums">{r.numeros.estabelecimentos}</b>
          <span className="text-sm text-suave">estabelecimentos</span>
        </div>
        <div className="rounded-2xl border border-linha bg-cartao p-4">
          <b className="block text-3xl tabular-nums">{r.numeros.agendamentosSemana}</b>
          <span className="text-sm text-suave">agendamentos nos últimos 7 dias</span>
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-xl font-extrabold">Estabelecimentos</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <tbody>
              {r.estabelecimentos.map((e) => (
                <tr key={e.id} className="border-t border-linha">
                  <td className="py-2 pr-3 font-bold">
                    <a href={`/${e.slug}`} target="_blank" className="underline">
                      {e.nome}
                    </a>
                    {e.demo && <span className="ml-2 text-xs text-suave">demo</span>}
                  </td>
                  <td className="py-2 pr-3 text-suave tabular-nums">{quando(e.criado_em)}</td>
                  <td className="py-2 text-right">
                    <BotaoEstabelecimento id={e.id} ativo={e.ativo} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-xl font-extrabold">Tentativas de entrar no painel</h2>
        {r.tentativas.length === 0 ? (
          <p className="text-sm text-suave">Nenhuma.</p>
        ) : (
          <ul className="flex flex-col text-sm">
            {r.tentativas.map((t, i) => (
              <li key={i} className="flex gap-3 border-t border-linha py-1.5">
                <span className="w-32 shrink-0 text-suave tabular-nums">{quando(t.criado_em)}</span>
                <span className="min-w-0 flex-1 truncate">{t.email ?? "sem login"}</span>
                <span className="text-suave tabular-nums">{t.ip}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-xl font-extrabold">Registro de ações</h2>
        {r.registro.length === 0 ? (
          <p className="text-sm text-suave">Nenhuma.</p>
        ) : (
          <ul className="flex flex-col text-sm">
            {r.registro.map((a, i) => (
              <li key={i} className="flex gap-3 border-t border-linha py-1.5">
                <span className="w-32 shrink-0 text-suave tabular-nums">{quando(a.criado_em)}</span>
                <span className="flex-1 font-bold">{a.acao}</span>
                <span className="truncate text-suave">{a.quem}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
