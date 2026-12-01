import Link from "next/link";
import { Logo } from "@/components/marca/Logo";

export const metadata = { title: "Privacidade · Agendaí" };

const ITENS: [string, string][] = [
  ["O que guardamos de quem marca um horário", "Nome, telefone (WhatsApp), o serviço, o profissional e o dia e hora. Nada além disso."],
  ["Quem vê o seu telefone", "Só o estabelecimento onde você marcou: o profissional que vai te atender e o dono. Nenhum outro estabelecimento e nenhum visitante da página vê."],
  ["O que guardamos de quem usa o painel", "E-mail de login, nome de exibição, foto e WhatsApp que você cadastrar, horários de trabalho e folgas."],
  ["Para que usamos", "Só para fazer a agenda funcionar: mostrar horários livres, enviar o comprovante e avisar a equipe. Não vendemos dados e não mostramos anúncios."],
  ["Cancelar e apagar", "Quem marcou cancela pelo link do comprovante. Para apagar seus dados, peça ao estabelecimento ou pelo contato da Hydra Labs."],
  ["Segurança", "Os dados ficam num banco com acesso restrito por estabelecimento e por pessoa, e o link do comprovante é secreto."],
];

export default function Privacidade() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-10">
      <Link href="/">
        <Logo className="text-2xl" />
      </Link>
      <h1 className="text-4xl font-extrabold tracking-tight">Privacidade</h1>
      <dl className="flex flex-col gap-6">
        {ITENS.map(([t, d]) => (
          <div key={t}>
            <dt className="text-lg font-extrabold">{t}</dt>
            <dd className="text-suave">{d}</dd>
          </div>
        ))}
      </dl>
    </main>
  );
}
