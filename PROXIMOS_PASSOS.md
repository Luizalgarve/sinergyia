# Ferramenta de Criativos: próximos passos

## Onde paramos em 06/12/2026

A especificação está escrita e a base de conhecimento tem o método e o nicho de idiomas prontos. A primeira grade manual da Awake foi gerada e avaliada: os fura-filas reprovaram no "teste da bolha", que virou regra (M-C1-03a), e o novo fura-fila C (nomes) está pronto para avaliação. **Decidido: começar a ferramenta agora (etapa 1)**, enquanto você pesquisa referências de outros nichos. O nicho de odontologia e estética foi escrito em 06/12/2026 (conformidade com fonte oficial; perfis e ângulos ficam para a anamnese da clínica).

### Arquivos desta pasta

| Arquivo | O que tem |
|---|---|
| `ESPECIFICACAO_MVP.md` | Especificação completa do MVP: modos de operação, módulos e telas, conformidade, guia Turbinar, arquitetura, modelo de dados, etapas e questões em aberto |
| `base-conhecimento/README.md` | Como a base é organizada (método → nicho → mapa) e convenção dos códigos de regra |
| `base-conhecimento/metodo.md` | Regras gerais: diagnóstico, grade C1–C3, formatos, diversidade, oferta, marca, canais, provas, métricas, Turbinar, conformidade |
| `base-conhecimento/nichos/escola-idiomas.md` | Nicho de idiomas: perfis, objeções, ângulos saturados, formatos gastos, oportunidades, cuidados |
| `base-conhecimento/nichos/odonto-estetica.md` | Nicho da clínica (dentista, biomédico, esteticista): regras de publicidade de cada conselho com fonte, limites de atuação, regra mais restritiva e efeito em C1/C2/C3 |
| `base-conhecimento/mapas/awake.md` | Mapa de teste da Awake English, com os itens [PENDENTE] |
| `testes/grade-01-awake.md` | Primeira grade manual da Awake (06/12/2026): 3 fura-filas + 4 posts C2/C3, calendário e guia Turbinar, para avaliação |
| `referencias/` | Referências de anúncios de qualquer nicho: `README.md` (como guardar e onde procurar), `_modelo.md` (ficha) e `arquivos/` (gravações de tela e prints) |
| `testes/grade-01B-awake.md` | Novos fura-filas depois do teste da bolha: C (nomes) com roteiro completo e fontes conferidas; D (mitos de palavras) e E (currículo) a desenvolver |

### Decisões já tomadas

- A ferramenta é a terceira peça do ecossistema (7converte = CRM, Jul-ia = cobranças), mas **é vendida separada também**, por assinatura. O preço será definido depois da validação, a partir do custo de IA registrado por geração.
- **Duas entradas:** colar o link de referência **+ anexar gravação de tela ou print** (a ferramenta não baixa nada das plataformas), ou fazer a anamnese sem link.
- **Público do MVP:** o empresário de serviço local. O gestor de tráfego fica para a fase 2. A estrutura de dados (conta → negócios) já suporta os dois.
- **Foco do MVP:** modo **Orgânico + Turbinar** (o empresário impulsiona pelo botão do Instagram), além do modo só orgânico e do modo Gerenciador (grade de 9).
- **Nichos do MVP:** escola de idiomas (Awake) e odontologia/estética (clínica piloto, a confirmar).
- **Um nicho por vez (06/12/2026):** validar primeiro com a Awake (grade manual → ajuste da base) e só depois escrever o nicho da clínica. Motivos: você controla o teste e o resultado da Awake, cada erro fica fácil de localizar, e a clínica traz a camada extra de conformidade. Regra para não "viciar" a ferramenta: **nada específico da Awake entra no `metodo.md` nem no código**; o que é específico fica no nicho ou no mapa.
- **Clínica com três profissões (06/12/2026):** dentista, biomédico e esteticista no **mesmo negócio**, vendendo serviços e pacotes. Consequências já registradas na especificação (seções 6 e 9): conformidade **por serviço**, conforme quem o executa; pacote ou criativo institucional segue **a regra mais restritiva**; nenhum criativo atribui um procedimento a quem não tem habilitação para ele; nova tabela `servicos`.
- **Ferramenta primeiro, criativos em paralelo (06/12/2026):** a construção começa já (etapas 1 e 2 não dependem da qualidade dos criativos), enquanto você pesquisa anúncios que viralizam **em qualquer nicho**. Desse material sai a **ideia central**, que é adaptada ao negócio (regras M-REF no `metodo.md`). O gerador (etapa 3) já nasce aceitando **referências em texto** (link + ficha); a análise automática do vídeo fica para a etapa 5.
- **Stack igual à do 7converte:** React + Vite + TypeScript + Tailwind (painel), Node + Express no Render (API e vídeo), Supabase (banco com RLS, login, arquivos). **Projeto Supabase separado do CRM.**
- **IA:** app web com IA embutida no MVP. Conector MCP (o cliente usa a própria IA) na fase 2.
- **Modelo do gerador (06/12/2026): Claude Opus 5.5** (`claude-opus-5-5`), da Anthropic: US$ 4 por milhão de tokens de entrada, US$ 20 de saída e US$ 0,20 na leitura do cache. Escolhido por ser o mais recente da linha Opus, com o melhor preço dela. A checagem de conformidade é feita **em código** (sem segunda chamada de IA), o que barateia e deixa a regra auditável. Se o modelo recusar um pedido, a própria API refaz no modelo de reserva. O serviço de transcrição fica para a etapa 5.
- **Subdomínio:** dá para usar um subdomínio do 7converte sem afetar o CRM nem o pedido de Tech Provider, desde que os sistemas sejam separados. A questão é de marca; o nome e o domínio ainda não foram definidos.
- A base usa a nomenclatura do curso Andromeda (C1/C2/C3) e do Método Áureo. Material de origem: `C:\Users\getit\MeusProjetos\MKT Awake\Adromeda`.
- **Visual do painel (07/12/2026):** o painel parte do **protótipo clicável aprovado** (https://claude.ai/artifact/1fA1Qp4G17w9Uwy9UgvSNo), feito a partir do brainstorm em `Awake/design.txt`. O que ficou definido:
  - **Nome escrito na plataforma: Sinergy-IA.** Logo com dois círculos que se cruzam (a parte em comum preenchida) e o nome em Poppins, com o gradiente da marca.
  - **Identidade do 7converte** (`7Converte/site/styles.css`): fundo escuro `#0a0b0d` com quadriculado de 48 px e brilhos verde e azul nos cantos; fonte Inter; destaques no gradiente **verde → azul** (`#2dfc8f → #10f0c8 → #19b8ff`), não em verde chapado; o verde puro fica só para "completo".
  - **Menu lateral** com as funções: Negócio, Referências, Criativos, Biblioteca, Resultados.
  - **Anamnese como mapa mental:** o negócio no centro e os blocos como nós, com progresso e "X obrigatórias faltando". Ao clicar, o bloco se abre em nós de perguntas; cada pergunta abre e fecha, com ajuda, campo, "Salvar e próxima" e "Fechar". Resposta vaga aparece em laranja, com a pergunta de acompanhamento da IA.
  - **Barra da direita, em outro tom:** porcentagem geral, quanto falta para gerar criativos (conta só as obrigatórias), o mapa se formando ao vivo (*Em uma frase*, *Para quem é*, *Seu diferencial*), o progresso por bloco e "Publicar mapa", que só acende com as obrigatórias completas.
  - **Criativos como funil clicável:** Topo · C1, Meio · C2, Fundo · C3, com frases simples ("Ainda não sabe que tem o problema", "Sabe do problema e compara soluções", "Pronto para comprar"). Cada parte abre formatos do nível, perguntas do nível, "como fazer" e links de referência. O funil **não obriga a escolher um nível** (a grade continua com 3 de cada) e mostra a sugestão do diagnóstico.
  - No celular, o mapa vira lista vertical (a fazer no código).

---

## Pendências do usuário

### A. Mapa da Awake (bloqueia a primeira grade)

Respostas vão para `base-conhecimento/mapas/awake.md`. **Obrigatórias** = sem elas a grade sai fraca ou arriscada.

Atualizado em 06/12/2026 com `Awake/Preços2026.txt` e o site. O mapa (versão 2.1) traz propostas marcadas **[VALIDAR]**.

**Respondido:** preços 2026 (adultos, kids, VIP), horários 2027 (intensivo 07h e 18h, 2x às 18h e sábado), Instagram, VIP (presencial ou online), turmas de 10 a 11 vagas (número só no fechamento), aula experimental fora dos criativos (carta na manga no WhatsApp), preço sem "de/por" (vale só o valor com desconto).

**Ainda falta (obrigatório)**

1. ~~Isenção da inscrição~~ Não há isenção nem desconto. Turma nova prevista para a 2ª semana de fevereiro de 2027. **Falta:** fechar a data (Carnaval cai em 08–09/02: 11/02 ou 15/02?).
2. ~~Horário das 07h~~ Respondido: continua em 2027.
3. ~~Autorização de imagem~~ Respondido: o contrato tem a cláusula. Ex-alunos: conferir um a um.
4. **2 ou 3 casos reais:** tempo de curso, frequência e o que fazem hoje em inglês. Os depoimentos do site (RM, CF, BN) podem ser a base. Duração estimada por livro já calculada no mapa, com premissas confirmadas. Bloco "Perfil do dono" fica para depois (decisão de 06/12/2026).

**Validar propostas do mapa**

5. As duas frases-síntese (quem trava / iniciante) e a narrativa.
6. "Desde 2012" no lugar de "14 anos".
7. Kids fora da grade até haver horário para 2027.
8. ~~Não usar "de/por"~~ Decidido: vale só o valor com desconto.
8a. **Mecanismo único** (07/12/2026): "inglês adormecido + ativação medida" (mapa, seção 1, item 6). Confirmar se a aula é centrada no treino de puxar a frase na hora e com que frequência o aluno faz o FluencyScore e vê o resultado.

**Ainda falta (complementar)**

9. Turma em grupo online existe, ou o online é só o VIP?
10. Cores e fontes da marca; 2 ou 3 detalhes da aula que encantam.
11. ~~Qual Instagram impulsiona os anúncios; verba mensal~~ Respondido em 06/12/2026: @awakeyourenglishnow; cerca de R$ 1.000 por mês (ciclo de 14 dias, 12 a 13 turbinadas por mês).
11a. **Nivelamento** (06/12/2026): as turmas são de iniciantes; só nivela quem já estudou além do ensino regular. "Grupos montados pelo nivelamento" saiu do mapa. Validar as propostas no lugar: chamada por perfil (diagnóstico de 60 segundos ou WhatsApp para iniciantes; nivelamento para quem já estudou) e o diferencial "turma de iniciantes: todo mundo começando junto". Decidir também se parte da verba vai para o Gerenciador.
11b. **[IDEIA, a desenvolver] Nivelamento diferenciado no formato "Game Time"** (06/12/2026). Inspiração: a seção "Game Time" dos livros Kids da Awake (jogos que exigem inglês; ver `MKT Awake/Revisoes/Revisao_Kids_A1.md` e `A2.md`). A ideia é transformar o nivelamento (ou a chamada para quem está começando) numa experiência de jogo, em vez de prova. Falta definir: para quem (iniciantes, quem já estudou ou os dois), formato (online, presencial, no WhatsApp), o que mede e como o resultado aparece (ligação com o FluencyScore?). Se sair, pode virar a chamada para ação dos criativos e um diferencial que nenhum concorrente local tem.
12. Outro perfil que a escola não quer atender.

### B. Clínica piloto (para o nicho de odonto e estética, depois da Awake)

13. ~~Quais profissionais atuam~~ Respondido: dentista, biomédico e esteticista no mesmo negócio.
14. **Lista de serviços e pacotes**, com quem executa cada um (ex.: "harmonização: dentista ou biomédico?"). Isso define qual regra vale para cada criativo.
15. Confirmar a clínica como piloto.
16. **Achado que muda a oferta da clínica:** para dentista e biomédico, o anúncio **não pode** ter preço, forma de pagamento, desconto, "grátis" nem pacote promocional (CFO e CFBM). Num criativo da clínica ou de pacote com dentista ou biomédico, vale a regra mais restritiva. Só serviço exclusivo de esteticista pode mostrar preço.
17. **Biomédico:** a Res. CFBM 304/2019 limita o biomédico esteta às substâncias **dispensadas de prescrição médica**. Confirmar com o responsável técnico quais procedimentos a clínica anuncia com biomédico (toxina, preenchedores, bioestimuladores).
18. **Imagens de pacientes:** "antes e depois" do biomédico exige legendas fixas e TCLE; o do dentista, só do profissional que executou, com TCLE e sem imagem do procedimento em andamento. A clínica tem TCLE de imagem?
19. [VERIFICAR] Nova redação do art. 44, XIV, do Código de Ética Odontológica (Res. CFO-271/2025): o site do CFO não abriu. Até lá, desconto é tratado como proibido para dentista.
20. [VERIFICAR] Res. CFO-198/2019 (harmonização orofacial) e as regras atuais sobre injetáveis por biomédicos, antes de anunciar esses serviços.
21. [VERIFICAR] Vigência da RDC 96/2008 da Anvisa (proíbe anunciar ao público medicamento de venda sob prescrição; base para não citar marca de toxina).

### C. Projeto

22. ~~Nome do produto~~ **Sinergyia** (definido em 06/12/2026); dentro da plataforma, escrito **Sinergy-IA** (07/12/2026). Domínio ainda em aberto.
22a. ~~Cores da barra de progresso~~ Decidido em 07/12/2026: **as sugeridas**. Azul enquanto preenche, verde em 100% e laranja só para aviso (obrigatória faltando ou resposta vaga). Sem vermelho por porcentagem.
22b. ~~Formatos por nível no funil~~ Decidido em 07/12/2026: **seguem o `metodo.md`**. C1: fura-fila, dor e sintoma, quebra de padrão; C2: hard sell (M-C2-01), demonstrativo, comparativo; C3: prova (M-C3-01), quebra de objeção (M-C3-02), urgência (M-C3-03). O funil avisa que prova e quebra de objeção também servem no meio, para quem já conhece o negócio e ainda não decidiu (tabela de consciência do método). O protótipo foi corrigido: a primeira versão tinha hard sell no C3 e prova e objeção no C2.
23. **Máquina nova:** instalar Docker Desktop e Supabase CLI (passo a passo no `README.md`). O projeto Supabase na nuvem fica para o uso real.

---

## Próximos passos (em ordem)

Reorganizado em 06/12/2026: a ferramenta começa agora, em paralelo com a sua pesquisa de referências.

**Trilha da ferramenta (Claude)**

1. **Etapa 1 (núcleo): código pronto em 06/12/2026, falta rodar com o Supabase local.**
   - Feito: estrutura `web/` + `server/` no padrão do 7converte; migração do núcleo (`supabase/migrations/20261206120000_nucleo.sql`: perfis, contas, membros, negócios, RLS, `criar_conta()`); API (`/health`, `/eu`); painel (entrar, criar acesso, recuperar senha, cadastro do negócio, tela inicial); `npm run testar-rls` (**37 de 37 passando**, sem Docker); `npm run testar-isolamento` (escrito, **ainda não rodado**).
   - Falta, **na máquina nova**: instalar Docker Desktop + Supabase CLI, seguir o `README.md` ("Rodar na máquina"), rodar `npm run testar-isolamento` e testar o painel no navegador.
   - Decidido: desenvolvimento e testes no **Supabase local** (o plano gratuito já tem 2 projetos ativos: 7-converte-teste e JULIA). O projeto na nuvem será criado na organização paga (≈ US$ 10/mês) só quando a Awake for usar de verdade.
2. **Etapa 2 (anamnese e mapa): código pronto em 06/12/2026, falta rodar com o Supabase local.**
   - Feito: migrações `20261207120000_anamnese_mapa.sql` (blocos, perguntas versionadas, respostas, serviços, mapas, `salvar_resposta()`, `publicar_mapa()`) e `20261207120100_anamnese_perguntas_iniciais.sql` (10 blocos e 47 perguntas; o bloco "Perfil do dono" está desativado); telas da anamnese por blocos (salvamento automático, progresso por bloco, serviços com quem executa no nicho de saúde), do mapa (publicar versão, ver versões, lista de lacunas) e o editor de perguntas do superadmin. `npm run testar-rls`: **83 de 83**.
   - Falta, na máquina nova: rodar `npm run importar-awake -- <email> <senha>` (preenche a anamnese da Awake a partir de `testes/anamnese-awake.json` e publica o mapa), abrir o painel e conferir. No teste sem Docker, as 32 respostas do arquivo são aceitas e o mapa sai sem lacuna obrigatória.
   - Fica para a etapa 3 (com a IA): perguntas de acompanhamento quando a resposta é vaga e o alerta de oferta frágil.
3. **Etapa 0 do nicho da clínica: escrita em 06/12/2026** (`base-conhecimento/nichos/odonto-estetica.md`). Regras de publicidade do CFO (Código de Ética e Res. 196/2019), do CFBM (Código de Ética 330/2020 e Res. 304/2019) e da Lei 13.643/2018 (esteticista), lidas no texto oficial, com artigo e fonte em cada regra, a tabela da regra mais restritiva para a clínica e o efeito em C1, C2 e C3. Faltam os itens [VERIFICAR] da lista B (19 a 21). Perfis, objeções e ângulos saturados da clínica ficam para a anamnese dela.
4. **Etapa 3 (gerador): código pronto em 06/12/2026, falta rodar com o Supabase local e a chave da IA.**
   - Feito:
     - migração `20261208120000_gerador.sql`: referências, gerações, criativos e uso de IA; `iniciar_geracao()` confere acesso, exige mapa publicado, aceita só referências do próprio negócio, permite uma geração por vez e no máximo 20 por dia;
     - gerador no servidor (`server/src/gerador/`): prompt em camadas (instruções, método e nicho no cache; mapa, histórico, referências e pedido por geração), resposta estruturada no formato do cartão, checagem automática em código (composição da grade, diversidade, ângulos repetidos, teste da bolha, promessas cansadas do mapa, regras gerais e regras do CFO e do CFBM por serviço) e registro de custo por chamada;
     - painel: telas de Referências e do Gerador (tipo, perfis, referências, pedido; cartões com roteiro, legenda, lacunas, fontes a conferir, teste da bolha, checagem e situação ideia → aprovado → produzido → no ar → encerrado).
   - Testes: `testar-rls` **121 de 121**; `testar-gerador` (sem IA, custo zero) **47 de 47**.
   - Custo estimado por geração: cerca de 12 mil tokens de entrada e 12 a 20 mil de saída, ou seja, **US$ 0,30 a 0,50 por grade de 9** (a medir nas primeiras gerações reais: cada chamada fica registrada em `uso_ia`).
   - Falta, na máquina nova: criar a chave na Claude Console (console.anthropic.com), pôr em `server/.env` (`ANTHROPIC_API_KEY`), importar a Awake, gerar a primeira grade real e comparar com a grade manual (`testes/grade-01B-awake.md`).
   - Ficou para depois: tabela `ciclos` e anti-repetição pela classificação "ótimo" (etapa 4, com resultados); tabela `base_regras` editável pelo superadmin (por enquanto as regras ficam nos arquivos de `base-conhecimento/`, versionados no Git); perguntas de acompanhamento da anamnese.
5. **Novo visual do painel (definido em 07/12/2026):** refazer as telas de `web/` a partir do protótipo aprovado (ver "Visual do painel" nas decisões): tokens do 7converte no Tailwind, logo Sinergy-IA, menu lateral, anamnese em mapa mental com a barra da direita, funil na tela do gerador e versão em lista para o celular. Usa os dados que já existem (blocos, perguntas, respostas, mapa), sem mudar o banco. Pode ser feito antes ou junto do primeiro teste real no Supabase local. Sem pendências: cores da barra (22a) e formatos por nível (22b) decididos. A lista de formatos do funil vem do `metodo.md`, não de uma lista própria do painel.
6. **Etapas 4 a 6:** biblioteca e resultados; análise automática de vídeo das referências; piloto da clínica.

**Trilha de pesquisa e criativos (você)**

- Juntar referências **de qualquer nicho** em `referencias/` (modelo em `referencias/_modelo.md`). Elas viram os dados de teste do gerador na etapa 3.
- Avaliar o fura-fila C (`testes/grade-01B-awake.md`); depois desenvolvemos o D (mitos de palavras) e o E (currículo).
- Pendências do mapa da Awake que ainda faltam (seção A acima), sem pressa: entram na anamnese da etapa 2.
