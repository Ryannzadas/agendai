<p align="center">
  <img src=".github/readme/banner.webp" alt="Agendaí: a caderneta do barbeiro virou um link" width="100%">
</p>

<p align="center">
  <a href="https://agendai-br.vercel.app"><img src="https://img.shields.io/badge/abrir_o_agendaí-ff5a1f?style=for-the-badge&logoColor=white" alt="Abrir o Agendaí"></a>
  <a href="https://agendai-br.vercel.app/demo"><img src="https://img.shields.io/badge/ver_a_demonstração-17120f?style=for-the-badge" alt="Ver a demonstração"></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js_16-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 16">
  <img src="https://img.shields.io/badge/React_19-149eca?style=flat-square&logo=react&logoColor=white" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-3178c6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Supabase-3ecf8e?style=flat-square&logo=supabase&logoColor=white" alt="Supabase">
  <img src="https://img.shields.io/badge/Tailwind_4-06b6d4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4">
  <img src="https://img.shields.io/badge/Motion-ff0055?style=flat-square" alt="Motion">
  <img src="https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white" alt="Vercel">
</p>

---

## Folha de rosto

Todo barbeiro tem (ou já teve) uma caderneta: o dia no topo da página, um horário por linha, nome do cliente e o serviço, risco em cima de quem desmarcou. O **Agendaí** é essa caderneta num link.

O dono cria a página do estabelecimento, convida a equipe e manda o link no Instagram e no WhatsApp. O cliente escolhe o profissional, o serviço, o dia e o horário sozinho, sem criar conta. Na hora em que ele confirma, o WhatsApp abre com o comprovante pronto, endereçado a quem vai atender, e o celular do profissional apita.

<p align="center">
  <img src=".github/readme/inicio-computador.webp" alt="Página inicial do Agendaí no computador" width="100%">
</p>

---

## Como o cliente marca, folha por folha

<table>
  <tr>
    <td width="42%"><img src=".github/readme/passo-1-pagina.webp" alt="Página do estabelecimento com a equipe" width="100%"></td>
    <td>
      <h3>Folha 1 · A página do estabelecimento</h3>
      <p>Cada estabelecimento tem um link próprio, como <code>agendai-br.vercel.app/barbearia-do-ze</code>, com capa, logo e a cor dele. A primeira coisa é escolher com quem cortar, ou tocar em <b>Qualquer um</b> e deixar o sistema escolher quem está mais livre no dia.</p>
    </td>
  </tr>
  <tr>
    <td>
      <h3>Folha 2 · O serviço</h3>
      <p>Aparecem só os serviços que aquele profissional faz, com foto, duração e preço. A duração é o que decide os horários livres: um corte de 30 minutos não ocupa o mesmo espaço que um corte com barba de 1 hora.</p>
    </td>
    <td width="42%"><img src=".github/readme/passo-2-servico.webp" alt="Lista de serviços com foto, duração e preço" width="100%"></td>
  </tr>
  <tr>
    <td width="42%"><img src=".github/readme/passo-3-horario.webp" alt="Dias em mini-folhinhas e horários livres" width="100%"></td>
    <td>
      <h3>Folha 3 · O dia e a hora</h3>
      <p>Os dias vêm em mini-folhinhas (arraste com o dedo ou com o mouse) e os horários livres em botões. O cálculo respeita a jornada de cada profissional, o almoço, as folgas, quem já marcou e a antecedência mínima, sempre no fuso de São Paulo.</p>
    </td>
  </tr>
  <tr>
    <td>
      <h3>Folha 4 · Nome e WhatsApp</h3>
      <p>Só isso: nome e telefone, sem cadastro. O telefone aceita qualquer jeito de digitar (com ou sem DDD entre parênteses, com +55, com espaços). O resumo fica preso no pé da tela até o <b>Confirmar</b>.</p>
    </td>
    <td width="42%"><img src=".github/readme/passo-4-dados.webp" alt="Formulário com nome e WhatsApp" width="100%"></td>
  </tr>
  <tr>
    <td width="42%"><img src=".github/readme/passo-5-comprovante.webp" alt="Comprovante em forma de folha de folhinha" width="100%"></td>
    <td>
      <h3>Folha 5 · O comprovante</h3>
      <p>A folha "cai" da folhinha com o dia grande, e a hora gira no lugar. O WhatsApp abre sozinho com o comprovante para o profissional. O cliente guarda o link secreto do comprovante: é por ele que se cancela, e abrir o link (até a prévia do WhatsApp abrindo) nunca cancela nada sozinho.</p>
    </td>
  </tr>
</table>

---

## Do lado do balcão

O painel tem dois papéis. O **dono** cuida do estabelecimento, dos serviços e da equipe e vê a agenda de todo mundo. O **profissional** entra pelo convite do dono e vê só a própria agenda, os próprios horários e folgas.

<p align="center">
  <img src=".github/readme/painel-agenda-computador.webp" alt="Agenda do dia no painel, com a hora grande à esquerda" width="100%">
</p>

<table>
  <tr>
    <td width="50%"><img src=".github/readme/painel-horarios-computador.webp" alt="Horários de trabalho da semana" width="100%"></td>
    <td width="50%"><img src=".github/readme/painel-servicos-computador.webp" alt="Cadastro de serviços" width="100%"></td>
  </tr>
  <tr>
    <td align="center"><sub>Horários de trabalho, com almoço e cópia da segunda para os outros dias</sub></td>
    <td align="center"><sub>Serviços com foto, preço, duração e quem faz</sub></td>
  </tr>
</table>

<p align="center">
  <img src=".github/readme/painel-agenda-celular.webp" alt="Agenda no celular, tema escuro" width="300">
  <br><sub>No celular, o painel vira app (dá para instalar) e avisa a cada horário novo ou cancelado.</sub>
</p>

---

## Índice da caderneta

| Função | Como funciona |
|---|---|
| Página por estabelecimento | Link próprio, capa, logo, cor e prévia bonita quando o link é colado no WhatsApp ou no Instagram |
| Vários profissionais | Cada um com login, jornada, folgas e foto; o dono convida por link (vale 7 dias, uma pessoa) |
| Horários livres | Calculados pela duração do serviço, jornada, almoço, folgas e agendamentos; passo de 15, 30 ou 60 min |
| Sem horário duplicado | O próprio banco recusa dois clientes no mesmo horário com o mesmo profissional, mesmo no mesmo segundo |
| Comprovante no WhatsApp | Link `wa.me` com a mensagem pronta para o profissional escolhido, com o aviso do estabelecimento |
| Cancelamento | Pelo link secreto do comprovante (cliente) ou pelo painel (profissional e dono); o horário volta a ficar livre |
| Aviso no celular | Painel instalável (PWA) com Web Push a cada horário novo ou cancelado |
| Agenda | Dia e semana, filtro por profissional, botões de WhatsApp e ligar para o cliente |
| Demonstração | Barbearia Exemplo em `/demo`, apagada todo dia por um agendamento da Vercel |
| Painel da plataforma | `/admin` com backup em JSON, registro de ações e tentativas de entrar no painel |

---

## Costura e encadernação

<details>
<summary><b>Árvore de pastas</b></summary>

```
agendai/
├── src/
│   ├── app/
│   │   ├── [slug]/            página pública do estabelecimento e prévia do link
│   │   ├── c/[token]/         comprovante e cancelamento
│   │   ├── painel/            painel do dono e do profissional
│   │   ├── admin/             painel da plataforma
│   │   ├── api/               agendar, cancelar, horários, avisos, cron e admin
│   │   └── convite/[token]/   aceitar convite da equipe
│   ├── components/            folhinha, faixa de dias, logo, selo e componentes base
│   ├── lib/                   horários livres, telefone, WhatsApp, segurança e regras do painel
│   └── proxy.ts               sessão do login e Content-Security-Policy com nonce
├── supabase/migrations/       tabelas, permissões (RLS) e regras do banco
├── scripts/                   migrações, demonstração e capturas deste README
├── tests/                     testes unitários, de banco e ponta a ponta (Playwright)
└── public/                    ícones do app, service worker e fotos da demonstração
```
</details>

- **Next.js 16** (App Router) com **React 19** e **Tailwind 4**; animações com **Motion**.
- **Supabase**: Postgres, login (Google e link por e-mail) e armazenamento de imagens.
- **Regras no banco**: restrição de exclusão contra horário duplicado e RLS em todas as tabelas.
- **Testes**: 80 unitários (Vitest), 100+ contra o banco e testes ponta a ponta no Chrome.

### Cadeado da caderneta

- Login conferido no servidor; cada profissional só enxerga a própria agenda e o dono só o próprio estabelecimento.
- Limite de envios por IP, por telefone e por conta; modo trava com `SOMENTE_LEITURA=1`.
- Content-Security-Policy com nonce, `X-Frame-Options`, `nosniff`, `Referrer-Policy` e `Permissions-Policy`.
- Registro das ações de admin, aviso de quem tentou abrir o `/admin` e backup para baixar.

---

## Abrir sua própria caderneta

1. Clone e instale:
   ```bash
   git clone https://github.com/Ryannzadas/agendai.git
   cd agendai
   npm install
   ```
2. Crie um projeto no [Supabase](https://supabase.com) e copie `.env.example` para `.env.local`, preenchendo as variáveis (veja abaixo).
3. Aplique as migrações e monte a demonstração:
   ```bash
   npm run db:migrar
   npm run db:demo
   ```
4. Rode:
   ```bash
   npm run dev
   ```
5. Abra `http://localhost:3000` e `http://localhost:3000/demo`.

<details>
<summary><b>Variáveis de ambiente</b></summary>

| Variável | Para quê |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Endereço do projeto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Chave pública (publishable) do Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | Chave secreta do Supabase, só no servidor |
| `SUPABASE_DB_URL_TEST` | Conexão do banco de **desenvolvimento** (migrações e testes) |
| `ADMIN_EMAILS` | E-mails com acesso ao `/admin`, separados por vírgula |
| `SOMENTE_LEITURA` | `1` deixa o site só para consulta |
| `VAPID_PUBLIC_KEY`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | Avisos no celular (`npx web-push generate-vapid-keys`) |
| `CRON_SECRET` | Segredo do agendamento diário da Vercel |
| `SITE_URL` | Endereço público do site |
</details>

<details>
<summary><b>Testes</b></summary>

```bash
npm test            # unitários
npm run test:db     # contra o banco de desenvolvimento
npx playwright test # ponta a ponta no Chrome (sobe o servidor sozinho)
```
</details>

---

<p align="center">
  <a href="https://hydra-labs-studio.vercel.app">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="public/hydra-labs-selo-escuro.svg">
      <img src="public/hydra-labs-selo-claro.svg" alt="Desenvolvido por Hydra Labs" width="196" height="28">
    </picture>
  </a>
</p>
