# Clima da página no Agendaí — design

Data: 02/12/2026 · Parte 1 do "gerador de clima". O desenho completo (com o site para devs, que vem depois) está em `D:\desenvolvimento\gerador-clima\docs\superpowers\specs\2026-12-02-gerador-clima-design.md`.

## Intenção e o porquê

O dono do estabelecimento (leigo) descreve o clima do lugar em palavras ("barbearia clássica", "salão moderno e rosa") e a página de agendamento dele passa a usar cores e fontes que combinam, sem ver código nenhum. Hoje ele só escolhe uma cor.

O João decidiu (02/12/2026) fazer **primeiro dentro do Agendaí**; o site para devs e designers vem depois e reaproveita o mesmo cérebro.

Rascunho aprovado (mostra a ideia): https://claude.ai/artifact/YXexYTjbN9erzbzrxEAV5J

## Objetivos

- Em **Estabelecimento**, uma seção "Clima da sua página": campo + sugestões de toque + miniatura da página de agendamento com o clima aplicado; botões **Outra opção**, **Mais claro / Mais escuro**, **Aplicar** e **Voltar ao padrão**.
- Entender qualquer descrição em português (misto: lista pronta primeiro, IA se não achar, resposta da IA em cache).
- Texto sempre legível: contraste conferido e corrigido por código.
- Página pública, comprovante e prévia do link usam o tema; o painel continua no visual do Agendaí.

## Fora do escopo

- Mostrar códigos de cor ou nomes de fonte ao dono; editar cor por cor (o leigo só vê a miniatura).
- O site para devs (parte 2), contas/galeria, paleta a partir de foto.

## Anti-objetivos

- Página do cliente ilegível ou lenta por causa do tema.
- A IA fora do ar (ou o limite grátis acabar) impedir o dono de escolher um clima: a lista pronta continua funcionando.
- Uma descrição maliciosa virar instrução para a IA ou HTML na página.

## Abordagem

Misto (escolhido pelo João entre "só IA", "só lista" e "misto"):

1. **Lista pronta** (~40 climas escritos à mão, foco em negócios de serviço: barbearia clássica, barbearia moderna, salão de beleza, manicure, estética, sobrancelha, maquiagem, tatuagem, piercing, personal, academia, pilates, yoga, spa, massagem, pet shop, clínica, odontologia, psicologia, nutrição, fotografia, estúdio de música, aulas particulares, além de climas gerais: vintage, moderno, minimalista, luxo, rústico, praia, natureza, neon, infantil, rosa, preto e dourado etc.), busca por palavras-chave sem acento.
2. **IA** (Groq, `openai/gpt-oss-120b`, plano grátis; chave nova só do Agendaí em `GROQ_API_KEY`) quando a lista não acha. Resposta em JSON validado com zod; fontes só da lista fechada.
3. **Cache** da resposta da IA numa tabela `clima_cache` (texto normalizado → clima), 30 dias.
4. **Corretor de contraste** em código puro: texto/fundo ≥ 4.5:1; texto sobre `principal` e `destaque` escolhido automaticamente; "Mais escuro" deriva um modo escuro com as mesmas garantias.

## A IA não escreve texto (pedido do João)

A IA só devolve **5 cores (#rrggbb) e 2 fontes da lista fechada**. Qualquer outro campo é descartado; resposta fora do formato → clima da lista. O nome do tema é o texto do próprio dono (ou o rótulo da lista), nunca algo escrito pela IA. Nada da IA aparece como texto para o dono ou para o cliente, e o tema só vai para a página quando o dono aperta **Aplicar**.

## Dados

- `estabelecimentos.tema jsonb` (null = padrão do Agendaí): `{ nome, cores: { fundo, texto, principal, apoio, destaque }, fontes: { titulo, texto } }`, validado com zod no servidor; `cor` atual passa a ser preenchida com `tema.cores.principal` ao aplicar (compatibilidade com o que já usa `cor`).
- `clima_cache(chave text primary key, clima jsonb, criado_em)` só para o servidor (RLS sem políticas).

## Página pública

- Tokens do tema nas variáveis CSS da página (`--fundo`, `--tinta`, `--cartao`, `--linha`, `--cor-principal`, `--apoio`…), derivadas das 5 cores.
- As 2 fontes carregadas do Google Fonts só quando o estabelecimento tem tema; a CSP passa a liberar `https://fonts.googleapis.com` (estilos) e `https://fonts.gstatic.com` (fontes).
- Folhinha do comprovante e imagem da prévia do link usam a cor principal e o fundo do tema.

## Segurança

- Ação de gerar exige ser dono do estabelecimento; limite de 30 gerações por hora por dono e teto global de 500 chamadas de IA por dia (lista e cache não contam).
- Entrada 1–120 caracteres; descrição enviada à IA só como dado, com instrução fixa; saída validada e exibida só como texto.
- `SOMENTE_LEITURA=1` desliga a IA e a aplicação de tema.
- Chave da Groq só em variável de ambiente (Vercel e `.env.local`).

## Deixado para quem construir

- Os climas da lista e os pares de fontes (bom gosto, conferidos no navegador, com acentos).
- O prompt da IA.
- O visual exato da seção no painel (seguindo a direção visual do Agendaí).
