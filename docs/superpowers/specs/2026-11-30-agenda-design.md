# Agenda online para estabelecimentos — design

Data: 30/11/2026 · Nome do projeto: **Agendaí** (`agendai`), escolhido pelo João

## Intenção e o porquê

Plataforma grátis e aberta de agendamento para estabelecimentos de serviço (barbearia, salão, manicure, personal, tatuador). Qualquer pessoa cadastra o estabelecimento, convida a equipe e ganha um link próprio (`site/barbearia-do-ze`) para colocar no Instagram e no WhatsApp. O cliente abre o link, escolhe profissional, serviço, dia e horário, informa nome e telefone e confirma; o WhatsApp abre sozinho com o comprovante pronto, endereçado ao profissional escolhido.

O João quer o projeto para o **portfólio** (mostrar um sistema de verdade: contas, equipes, regras de horário, segurança) e para **poder vender um dia**. Não vai cobrar dos usuários agora.

Referência real: o site de agendamento do barbeiro dele (minhaagenda.digital/traozbarbearia). Fluxo de lá: escolhe o profissional pela foto → escolhe o serviço (foto, nome, preço) → dia e horário → nome e telefone → abre o WhatsApp com a mensagem pronta e o link de cancelar. O nosso segue esse fluxo e melhora os pontos abaixo.

## Objetivos

- Página pública do estabelecimento, pensada primeiro para celular, com o visual dele (logo, capa, cor).
- Vários profissionais por estabelecimento, cada um com login, horários e agenda próprios.
- Horários livres calculados sozinhos a partir da duração do serviço, da jornada do profissional, das folgas e dos agendamentos já feitos.
- **Impossível marcar dois clientes no mesmo horário com o mesmo profissional**, garantido pelo banco.
- Comprovante no site e no WhatsApp (link `wa.me`, sem API paga), com link secreto de cancelamento.
- Modo demonstração: um estabelecimento fictício já preenchido para qualquer um testar.
- Prévia bonita do link quando colado no WhatsApp/Instagram.

## Fora do escopo (agora)

- Pagamento, sinal por Pix, planos pagos. O código deve permitir colocar depois sem refazer (ex.: um campo `plano` no estabelecimento), mas nada disso é construído.
- Envio automático de WhatsApp/SMS (exige API paga da Meta). Lembretes automáticos para o cliente também ficam de fora (o aviso para o profissional é por notificação no celular, ver abaixo).
- Conta para o cliente, avaliações, fidelidade, sincronizar com Google Agenda, app nativo, outros idiomas.

## Anti-objetivos (falhou mesmo se "funcionar")

- Dois agendamentos sobrepostos para o mesmo profissional.
- Um estabelecimento ou profissional vendo dados (telefone, agenda) de outro.
- Um bot de prévia de link (WhatsApp, Instagram) cancelando um agendamento só por abrir o link.
- Cara de template genérico, ou o dono precisar de tutorial para configurar.
- Página do cliente lenta no celular.

## Restrições

- Selo "Desenvolvido por Hydra Labs" no rodapé (SVG copiado de `D:\desenvolvimento\hydra-labs\public\selo\`), discreto.
- Design: antes de desenhar as telas, pesquisar 2 ou 3 sites da lista em `D:\desenvolvimento\sites.md`, dizer de onde veio cada elemento e não repetir o que já foi usado no Dex Lab e na Hydra Labs (ver CLAUDE.md). Sem faixas de marquee/carrossel infinito.
- Segurança desde o começo, conforme a seção "Segurança em todo projeto" do CLAUDE.md global.
- Planos grátis: Vercel Hobby e Supabase Free. Atenção: o Supabase Free **pausa o projeto depois de 1 semana sem uso**; o modo demonstração precisa de um ping agendado (Vercel Cron) para o portfólio não ficar fora do ar.
- Commits só no nome do João, sem co-autoria. README visual com tema próprio antes de publicar.
- Fuso horário: `America/Sao_Paulo` por padrão, guardado por estabelecimento. Horários salvos em `timestamptz`.

## Abordagens consideradas

| | Abordagem | Troca |
|---|---|---|
| **A (escolhida)** | Next.js (App Router) + Supabase (Postgres, Auth, Storage) na Vercel | Banco relacional com regra contra conflito de horário e permissões no próprio banco (RLS); páginas públicas renderizadas no servidor (prévia de link pronta). Custo: tecnologias novas para o João. |
| B | Vite + funções da Vercel + Firebase Auth + Postgres (Neon), igual ao Dex Lab | Mais familiar, mas login e banco separados obrigam a checar permissão à mão em cada rota; prévia de link exige gambiarra. |
| C | Só Firebase (Firestore) | Rápido de começar, mas consultas de horários livres e garantia contra conflito ficam complicadas e frágeis. Descartada. |

O João escolheu a **A** em 30/11/2026.

## O que foi decidido com o João

- Aberto para qualquer pessoa se cadastrar. Grátis.
- Vários profissionais por estabelecimento; **cada profissional tem login próprio** e vê a própria agenda ("eles vão gerindo quem escolheu").
- O comprovante vai para o **WhatsApp do profissional escolhido** (se ele não cadastrou número, vai para o WhatsApp do estabelecimento).
- Ao confirmar, o **WhatsApp abre sozinho** com a mensagem pronta; o comprovante também fica no site.
- Cliente não cria conta: só nome e telefone.
- Formato da mensagem inspirado no exemplo do barbeiro: título, cliente, telefone, dia, horário, profissional, serviço com preço, aviso do estabelecimento, nome do estabelecimento e link de cancelar; negrito com `*...*` e emojis.

## Desenho

### Papéis

- **Dono**: cria o estabelecimento; edita nome, link (slug), logo, capa, cor, endereço, WhatsApp geral, texto do aviso e regras de agenda; cadastra serviços e quem faz cada um; convida e remove profissionais; vê e gerencia a agenda de todos. Pode marcar "também atendo" e virar profissional do próprio estabelecimento. Uma pessoa pode ter mais de um estabelecimento.
- **Profissional**: entra por link de convite; define nome de exibição, foto, WhatsApp, jornada semanal (vários intervalos por dia, para cobrir o almoço) e bloqueios (folga, férias, horário específico); vê só a própria agenda com nome, serviço e telefone do cliente; cancela os próprios agendamentos.
- **Cliente**: sem conta. Marca, vê o comprovante e cancela pelo link secreto.
- **Admin da plataforma (João)**: painel `/admin` restrito aos e-mails da variável `ADMIN_EMAILS`.

### Fluxo do cliente (página pública `/[slug]`)

1. Capa e logo do estabelecimento; cards com foto de cada profissional, mais a opção **"Qualquer profissional"**.
2. Serviços daquele profissional: foto, nome, preço e **duração**.
3. Dia e horário numa tela só: faixa de dias (próximos N dias) e os horários livres em botões.
4. Nome e telefone (validação de celular brasileiro) e confirmar.
5. O servidor grava o agendamento e devolve o comprovante; a página mostra o comprovante e redireciona para o `wa.me` do profissional. Se o redirecionamento for bloqueado, fica o botão "Enviar comprovante no WhatsApp".

Com "Qualquer profissional", a tela de horários mostra a união dos horários livres de quem faz o serviço; ao confirmar, o servidor atribui um profissional livre naquele horário (o com menos agendamentos no dia).

### Cálculo dos horários livres

Para um profissional, serviço e dia: jornada do dia − bloqueios − agendamentos confirmados; os inícios possíveis andam no passo configurado pelo estabelecimento e cabem inteiros na duração do serviço. Regras por estabelecimento, com padrão (calls minhas): passo de 30 min (opções 15/30/60), antecedência mínima de 1 h, marcação até 30 dias à frente. Calculado no servidor.

### Regra contra conflito (no banco)

Tabela de agendamentos com `EXCLUDE USING gist (profissional_id WITH =, tstzrange(inicio, fim) WITH &&) WHERE (status = 'confirmado')` (extensão `btree_gist`). Se dois clientes confirmarem o mesmo horário ao mesmo tempo, o segundo recebe "esse horário acabou de ser ocupado" e volta para a escolha de horário. Bloqueios também são verificados na gravação.

### Comprovante e cancelamento

- Cada agendamento tem um token secreto aleatório; o banco guarda só o hash. Link: `/c/[token]`.
- **GET mostra o comprovante e um botão "Cancelar agendamento"; só o POST do botão cancela.** Assim, a prévia de link do WhatsApp nunca cancela nada.
- O cliente pode cancelar até o horário de início (call minha). Cancelar libera o horário.
- Mensagem do WhatsApp montada no servidor a partir de um modelo fixo, mais o aviso editável do estabelecimento; codificada com `encodeURIComponent`.

### Dados (resumo)

- `estabelecimentos`: slug único, nome, logo, capa, cor, endereço, whatsapp, aviso, fuso, regras de agenda, `plano` (sempre "gratis" por ora), ativo.
- `membros`: estabelecimento, usuário, papel (`dono`/`profissional`), atende (bool), nome de exibição, foto, whatsapp, ativo.
- `convites`: estabelecimento, hash do token, expira em 7 dias, uso único.
- `servicos`: nome, preço em centavos, duração em minutos, foto, ordem, ativo. `servico_profissional` liga serviço a quem faz.
- `jornadas`: membro, dia da semana, início, fim (vários por dia).
- `bloqueios`: membro, início, fim, motivo.
- `agendamentos`: estabelecimento, membro, serviço, **cópia** de nome/preço/duração do serviço na hora da marcação, nome e telefone do cliente, início, fim, status (`confirmado`/`cancelado`), quem cancelou, hash do token, criado em.

### Login e permissões

- Supabase Auth com Google e com link mágico por e-mail. E-mail confirmado é exigido para criar estabelecimento.
- **RLS em todas as tabelas.** Dono lê e escreve tudo do próprio estabelecimento; profissional lê e escreve as próprias jornadas, bloqueios e agendamentos; público só lê os dados de vitrine (estabelecimento ativo, membros que atendem, serviços ativos), nunca agendamentos.
- Criar agendamento, calcular horários e cancelar pelo token passam por rotas do servidor (ou funções do Postgres `security definer`) com validação zod; o público não grava direto em tabela.

### Imagens

Supabase Storage, bucket de leitura pública; envio só por usuário logado e membro do estabelecimento, até 2 MB, só JPEG/PNG/WebP, redimensionadas no envio.

### Segurança (conforme o CLAUDE.md)

- Limite de agendamentos por IP e por telefone (ex.: 5 por hora por IP, 3 futuros por telefone no mesmo estabelecimento); limite também nos envios de imagem e convites.
- Cabeçalhos no `vercel.json` ou `next.config`: CSP só com os domínios usados (Supabase, Google login), X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy. Testar no navegador.
- Plano de emergência: `SOMENTE_LEITURA=1` trava gravações; registro das ações de admin; registro de quem tentou abrir `/admin`; botão de backup (exportação JSON) no `/admin`.
- Chaves só em variável de ambiente; a chave `service_role` do Supabase nunca vai para o navegador.
- Telefone do cliente é dado pessoal: só o estabelecimento vê. Página simples de privacidade.
- `npm audit` antes de publicar.

### Painel (logado)

- Agenda do dia e da semana; dono filtra por profissional, profissional vê só a sua.
- Telas de configuração: estabelecimento, serviços, equipe e convites, minha jornada, meus bloqueios.
- Primeiro acesso guiado em poucos passos (nome e link → serviços → horários), para o dono não precisar de tutorial.

### Notificação no celular (decidido com o João)

O painel é um PWA instalável (manifest, service worker, ícones). Cada membro pode ativar as notificações (Web Push com chaves VAPID em variável de ambiente; inscrições guardadas por membro e por aparelho). Recebem aviso:

- o profissional, a cada agendamento novo e a cada cancelamento feito pelo cliente, com nome do cliente, serviço, dia e horário; tocar na notificação abre o agendamento no painel;
- o dono, os mesmos avisos de todos os profissionais (pode desligar no painel).

O envio é disparado pelo servidor logo depois de gravar ou cancelar, sem atrasar a resposta ao cliente. Inscrição que o navegador recusar (410) é apagada. No iPhone, Web Push só funciona com o painel adicionado à tela de início (iOS 16.4+): o painel mostra esse passo a passo quando detectar iPhone.

### Modo demonstração

Estabelecimento fictício em `/demo` com profissionais, serviços e fotos de exemplo. Agendamentos nele funcionam, mas não abrem o WhatsApp (mostram só o comprovante e um aviso de demonstração) e são apagados todo dia por um Vercel Cron, que também mantém o Supabase acordado.

### Logo (escolhido pelo João)

"Balão-agenda": balão de conversa com as duas argolas de calendário em cima e uma grade de 3×2 horários dentro, um deles destacado. Cor principal tangerina `#ff5a1f`, tinta `#17120f`. Palavra "agendaí" em Plus Jakarta Sans 800, minúscula, com o "í" na cor principal. Rascunho: https://claude.ai/artifact/1X9KeZmfLKwYWCLWnCAveB (proposta 2). Entregar como SVG final (palavra em contorno), ícone do PWA (192 e 512, versão maskable) e favicon.

### Fotos do modo demonstração

Geradas no Google Flow do João (projeto "nov. 30 - 21:25"): 3 retratos de profissionais, fotos de 4 serviços (degradê, barba, social na tesoura, corte + barba) e capa da barbearia. Baixar para `public/demo/` e converter para WebP.

### Prévia do link

`generateMetadata` mais imagem Open Graph gerada por estabelecimento (logo, nome, cor).

## Deixado para quem construir

- Bibliotecas de interface e de animação (preferir Motion, GSAP, anime.js ou React Spring) e o visual em si, depois da pesquisa de design.
- Estrutura de pastas, nomes exatos de tabelas e colunas, se a lógica de agendamento fica em rotas do Next ou em funções do Postgres.
- Onde guardar os contadores de limite (tabela no Postgres ou Upstash Redis).
- Textos de interface, desde que em português simples.
