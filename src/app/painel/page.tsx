import { exigirUsuario } from "@/lib/sessao";

export default async function Painel() {
  const usuario = await exigirUsuario("/painel");
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-10">
      <p>Olá, {usuario.email}</p>
      <form action="/auth/sair" method="post">
        <button className="mt-4 underline">Sair</button>
      </form>
    </main>
  );
}
