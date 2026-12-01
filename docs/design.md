# Agendaí — direção visual

Data: 01/12/2026. Pesquisa feita com capturas de tela em transitions.dev, pro.reactbits.dev e 21st.dev.

## Ideia

**A folhinha de parede.** Aquela folhinha de destacar, de barbearia e padaria, com o dia enorme no meio. O comprovante do Agendaí é uma folha dessa folhinha, com o dia, a hora e o profissional, e serrilhado em cima, como se tivesse sido arrancada. Combina com o logo (o balão com argolas de calendário) e é do mundo de quem usa: barbeiro, manicure, salão.

## De onde veio cada elemento

| Elemento | Onde aparece | Veio de |
|---|---|---|
| Folha de folhinha com dia gigante e serrilhado | Comprovante e tela de confirmação | 21st.dev, "Tear-Off Calendar" (Emirhan Albayrak) |
| Dígitos que giram num tambor com leve quique | Hora escolhida no resumo do agendamento | transitions.dev, "Number pop-in" |
| Cartão que cresce suave a cada passo | Fluxo de agendamento (profissional → serviço → horário → dados) | transitions.dev, "Card resize" |
| Chips em pílula com o ativo preenchido | Escolha do dia e filtros do painel | transitions.dev (filtros da biblioteca) |
| Fundo de pontos em meio-tom que somem nas bordas | Topo da página inicial do Agendaí | pro.reactbits.dev (fundo do topo) |

Já usados em outros projetos e **evitados aqui**: esfera de partículas e botões mono (Hydra Labs), anel HUD (Hydra Labs), janela de app (Hydra Labs), manchas de cor e barra de ícones (Dex Lab), título em cascata e textos entre chaves (Dex Lab), grade de cards grandes e contadores em caixinha (Dex Lab), cards em arco (Dex Lab). Sem marquee.

## Cores

- Fundo `#ffffff` (escuro: `#121010`)
- Tinta `#17120f` (escuro: `#f6f1ee`)
- Principal tangerina `#ff5a1f`; na página de cada estabelecimento, a cor dele substitui a principal
- Apoio pêssego `#ffe9df` (escuro: `#2a1a12`) em superfícies selecionadas
- Linhas `#ece6e2` (escuro: `#2a2523`)

## Tipografia

Plus Jakarta Sans: 800 para títulos e o dia da folhinha, 500/700 no texto. Números de hora e preço com `tabular-nums`.

## Movimento (Motion)

- Confirmação: a folha "cai" da folhinha (sobe 8px, gira 2°, assenta) e os dígitos da hora entram pelo tambor. Uma vez só.
- Passos do fluxo: altura do cartão anima entre passos (Card resize); conteúdo entra com fade curto (150 ms).
- Botões: leve afundada ao tocar (scale 0.97).
- Tudo desligado com `prefers-reduced-motion`.

## Layout

Celular primeiro. Página pública: capa curta (30% da tela) com logo e nome, depois o fluxo num cartão só. Painel: no computador, coluna de navegação à esquerda e agenda do dia em linhas com hora grande pendurada; no celular, abas embaixo.
