# Ferramenta de Criativos: especificação do MVP

> Versão 1, de 05/12/2026. O nome do produto ainda não foi definido.
> Resultado do brainstorm sobre a terceira peça do ecossistema (7converte = CRM e funil; Jul-ia = cobranças; esta = marketing). A ferramenta também é vendida separadamente.

---

## 1. O que é

Uma ferramenta que **diagnostica o negócio e o mercado antes de escrever** e então entrega criativos (roteiros de vídeo e anúncios estáticos) por nível de consciência (C1, C2, C3). Ela evita os ângulos saturados do nicho e aprende com os resultados.

**Para quem (MVP):** o empresário de serviço local que quer autonomia: ficar no orgânico, ou ele mesmo impulsionar pelo botão "Turbinar" do Instagram, sem depender de agência. O gestor de tráfego entra na fase 2.

**Promessa para o empresário:** previsibilidade, facilidade e autonomia. A cada ciclo ele sabe o que postar, por que postar, quanto investir para impulsionar e como saber se funcionou.

**O diferencial contra "pedir roteiro ao ChatGPT":**
1. **Método:** diagnóstico de consciência e de sofisticação, grade C1 a C3 e oferta, com base em Schwartz, no Andromeda e no Método Áureo.
2. **Memória:** a ferramenta sabe o que já foi usado e não repete ângulos.
3. **Aprendizado:** classifica cada criativo pelos resultados e, com o tempo, por nicho.
4. **Conformidade:** checa as regras do CONAR, do CDC e do conselho profissional do nicho.

---

## 2. Objetivo e critério de sucesso do MVP

Validar com **2 negócios reais durante 6 a 8 semanas**:
- **Awake English** (escola de inglês, Lençóis Paulista/SP).
- **Uma clínica de odontologia e estética** (piloto a confirmar).

A validação deu certo se:
- os criativos gerados forem **aprovados para produção sem reescrita pesada** (meta: pelo menos 6 de cada 9);
- fura-filas impulsionados tiverem **custo por seguidor de até R$ 0,99**, com pelo menos parte desses seguidores mandando mensagem depois;
- houver **mensagens, agendamentos ou matrículas** atribuíveis aos criativos;
- o empresário gastar **menos tempo** do que hoje para decidir o que postar;
- ficar registrado o **custo de IA por grade**, que é a base do preço.

Para a apresentação à clínica, o piloto precisa mostrar: o mapa da clínica, uma grade de criativos já conferida com as regras do conselho, o guia de impulsionamento e uma comparação de custo com a agência.

---

## 3. Modos de operação

Escolhidos na anamnese e alteráveis depois. Mudam o que a ferramenta entrega.

| Modo | Para quem | O que a ferramenta entrega |
|---|---|---|
| **Só orgânico** | Quem não quer investir em anúncio agora | Calendário de posts (fura-filas, prova, objeções) |
| **Orgânico + Turbinar** (foco do MVP) | Empresário autônomo | Posts, mais quais turbinar, quanto investir, quando e como avaliar (guia da seção 7) |
| **Gerenciador de anúncios** | Quem tem gestor ou já domina | Grade de 9 (3 C1, 3 C2, 3 C3) para um conjunto único, mais palavras-chave do Google Search |

---

## 4. Fluxo do usuário

```
Criar conta → Cadastrar negócio → Anamnese (guiada, por blocos) → Mapa do negócio
   → [opcional] Trazer referências (link + gravação de tela/print)
   → Gerar ciclo (grade / fura-filas / pontual)
   → Revisar e aprovar → Produzir → Publicar/Turbinar
   → Lançar resultados → Classificação (ótimo/bom/ruim)
   → Próximo ciclo (sem repetir ângulos; reforça o que funcionou)
```

O ciclo dura de **7 a 14 dias**, conforme a verba. A ferramenta avisa quando está na hora de renovar.

---

## 5. Módulos e telas

### 5.1 Conta e negócios
- Login com e-mail e senha (Supabase Auth, como no 7converte).
- Estrutura **conta → negócios**. No MVP, cada conta tem 1 negócio. O modelo de dados já suporta vários, para o gestor da fase 2.
- Papéis: **superadmin** (você, que vê tudo e edita a base de conhecimento) e **admin do negócio**.

### 5.2 Anamnese → Mapa do negócio
Assistente por blocos, que salva o rascunho a cada etapa e faz perguntas de acompanhamento quando a resposta é vaga. A IA ajuda a extrair as informações; o empresário não precisa saber jargão.

| Bloco | Conteúdo |
|---|---|
| 1. Negócio e marca | As 5 perguntas: quem é você, o que resolve (em 15 segundos), para quem é e para quem não é, por que você, narrativa. Serviço ligado à pessoa ou à entrega |
| 2. Perfis de público | Um registro por perfil: quem decide, quem paga, gatilho de vida, nível de consciência, a métrica que o comprador já acompanha |
| 3. Dores, desejos e objeções | Palavras do próprio cliente, as 5 objeções (preço, tempo, confiança, adequação, necessidade imediata) |
| 4. Restrições de atendimento | Quem o negócio **não** atende (idade, horário, turno, região) |
| 5. Oferta | Dinheiro, escassez real, tornar especial. **Alerta de oferta frágil** |
| 6. Mercado e concorrência | Concorrentes locais e online, promessas que eles fazem (viram a lista de **ângulos saturados**), sofisticação local e online |
| 7. Provas | Depoimentos, vídeos, casos com números, autoridade. Cada item marcado como **real e autorizado** |
| 8. Operação | Modo (seção 3), verba, cidade e raio, canal de conversão (WhatsApp, Direct, formulário), horários, @ do Instagram |
| 9. Regras do nicho | Escolha do nicho, que carrega as regras dele (ex.: CFO para odontologia) |
| 10. Perfil do dono (proposta de 06/12/2026, a validar) | Quem aparece nos vídeos e o quanto se sente à vontade na câmera; tempo por semana para gravar e postar; quem grava e edita (o próprio dono, equipe, terceiro); estilo de comunicação (didático, enérgico, sério, bem-humorado); assuntos que domina e gosta de falar; o que **não** aceita fazer (dançar, trend, expor família, mostrar preço); tempo de resposta no WhatsApp; meta do dono para o negócio (encher turma, subir ticket, ganhar autoridade). Usado para escolher formatos que o dono consegue gravar e manter, e para dosar o volume da grade |

**Perguntas editáveis.** As perguntas da anamnese não ficam presas no código: ficam numa tabela versionada (`anamnese_perguntas`), editada pelo superadmin na tela da base de conhecimento. É possível incluir pergunta, bloco ou pergunta específica de um nicho (ex.: "serviços e quem executa" só para saúde e estética) sem nova versão do sistema. Cada resposta guarda a versão da pergunta.

O **Mapa** é a visão consolidada e editável. Ele tem versões: cada geração registra qual versão do mapa usou.

### 5.3 Referências
- O usuário **cola o link** (Instagram, TikTok, YouTube, Biblioteca de Anúncios) **e anexa a gravação de tela** (vídeo) ou um **print** (estático).
- A ferramenta **não baixa** conteúdo das plataformas. Ela usa só o que o usuário envia.
- Análise: transcrição do áudio, quadros-chave do vídeo e texto da tela. A saída é a estrutura: gancho dos 3 primeiros segundos, ângulo, formato, sequência, chamada para ação, nível C1/C2/C3, e se o ângulo está saturado no nicho.
- O usuário pode pedir: "adaptar esta estrutura para o meu negócio", o que gera de 1 a 3 criativos.
- **Referências de outros nichos** (decidido em 06/12/2026): a referência pode vir de qualquer nicho. A ferramenta extrai a **ideia central** (o mecanismo que fez o conteúdo funcionar: gancho, tensão, formato, emoção) e a adapta ao negócio. É o principal caminho para sair da bolha do nicho (M-C1-03a).
- **Referência em texto** (desde a etapa 3): o usuário cola o link e preenche a ficha (nicho de origem, gancho, formato, ideia central, por que funcionou), sem enviar vídeo. A análise automática do vídeo chega na etapa 5 e preenche a mesma ficha.
- Adapta-se a **ideia**, nunca o texto, a imagem, a música ou a identidade do original (direito autoral; Código do CONAR, que proíbe imitação). Ver M-REF.
- Os arquivos enviados são **apagados depois da análise** (prazo a definir, como nos áudios do nivelamento do FluencyScore). Só a análise fica guardada.

### 5.4 Gerador
O usuário escolhe:
- **Tipo:** ciclo completo (conforme o modo), só fura-filas, ou um pedido pontual ("objeção de preço", "prova").
- **Perfil de público:** um ou vários.
- **Referências** a usar (opcional).

Cada criativo sai como um **cartão** com:
- nível (C1, C2 ou C3) e formato (fura-fila: lista, como fazer, por que ou dueto; dor e sintoma; quebra de padrão; hard sell; demonstrativo; comparativo; prova; objeção; urgência);
- perfil de público e **ângulo**, com o **motivo** da escolha (por que esse nível, qual clichê está sendo evitado);
- **headline de 3 segundos**, **lettering**, roteiro por cena (fala, imagem, texto na tela), ou o layout do estático;
- legenda, com a chamada para ação adequada ao modo (no fura-fila, "me siga" na primeira linha);
- **lacunas de dado real** marcadas, como `[CASO REAL: profissão + tempo + resultado]`. A IA **nunca inventa** prova, número ou depoimento;
- **checagem de conformidade**: alertas do CONAR, do CDC e do conselho do nicho;
- sugestão de produção: quem grava, onde e com que recurso (celular ou estúdio).

**Regras do gerador:**
- Os criativos de um ciclo precisam ter **conceitos diferentes entre si** (diversidade da Andromeda), e não variações de texto.
- Não repetir ângulos usados nos últimos N ciclos, a menos que tenham sido classificados como "ótimo" (nesse caso, propor uma variação de roupagem).
- Evitar a lista de ângulos saturados do mapa.
- Respeitar as restrições de atendimento: não atrair quem o negócio não atende.
- Hipersegmentação visual: mostrar o público que se quer atrair.

### 5.5 Biblioteca e calendário
- Status do criativo: ideia → aprovado → produzido → no ar → encerrado.
- Agrupamento por ciclo, com data de início e aviso de renovação.
- Busca por nível, formato, perfil e classificação.

### 5.6 Resultados
- Lançamento manual por criativo, ou importação de planilha do Gerenciador de Anúncios.
- Campos por modo:
  - **Turbinar:** valor gasto, dias, "começaram a seguir", custo por seguidor (calculado), mensagens recebidas.
  - **Gerenciador:** valor, impressões, CPM, CTR, mensagens, custo por mensagem.
  - **Todos:** agendamentos ou vendas (digitados; vindos do 7converte na fase 2).
- Classificação automática:
  - **fura-fila:** custo por seguidor até R$ 0,80 = ótimo; de R$ 0,80 a R$ 0,99 = bom (trocar o público); acima de R$ 0,99 = ruim (novo criativo);
  - **CTR:** cerca de 0,2% = ruim; 2% ou mais = bom;
  - **CPM:** comparado com o histórico do próprio negócio.
- A classificação alimenta o próximo ciclo.

### 5.7 Base de conhecimento (só superadmin)
- **Regras do método:** consciência e sofisticação, C1 a C3 e seus formatos, oferta, marca, fura-filas, métricas.
- **Regras por nicho:** ângulos saturados conhecidos, formatos gastos, regras do conselho, vocabulário. Começa com **escola de idiomas** e **odontologia e estética**.
- Cada regra tem versão e indica a fonte.

---

## 6. Conformidade (prioridade no nicho de saúde e estética)

- **Antes do piloto da clínica:** levantar nas **fontes oficiais** as regras de publicidade de cada profissional da clínica (**dentista: CFO/CRO; biomédico: CFBM/CRBM; esteticista: lei da profissão, que não tem conselho federal próprio**), além do Código do CONAR e dos arts. 36 a 38 do CDC. Registrar cada regra na base com a fonte e a data.
- **Negócio com várias profissões:** a clínica piloto reúne dentista, biomédico e esteticista em um só negócio, vendendo serviços e pacotes. Por isso a conformidade é aplicada **por serviço**, conforme o profissional que o executa, e não só pelo nicho:
  - criativo de um serviço segue as regras do conselho de quem o executa;
  - criativo da clínica ou de pacote com várias profissões segue **a regra mais restritiva** entre as envolvidas;
  - o criativo não pode atribuir um procedimento a um profissional que não tem habilitação para ele (levantar os limites de atuação de cada profissão na etapa 0);
  - a identificação do responsável técnico (nome e número de registro) segue o que cada conselho exige.
- A checagem roda em todo criativo e aponta **o trecho e a regra**.
- A ferramenta **não promete resultado de procedimento**, **não inventa caso** e exige a marcação de autorização de imagem de pacientes e alunos.
- Aviso fixo: a responsabilidade final pela publicação é do profissional e do responsável técnico.

---

## 7. Guia "Turbinar" (modo Orgânico + Turbinar)

Entregue junto com cada fura-fila:
1. Postar no orgânico (ex.: segunda, 10h) e **aguardar 24 horas**. Se ainda estiver crescendo, esperar até parar (no máximo 48 horas).
2. Turbinar **pelo navegador**, nunca pelo app do iPhone ou iPad (a Apple fica com 30%), por **5 dias**, com cerca de R$ 15 a R$ 17 por dia, conforme a verba.
3. No domingo, olhar "Começaram a seguir" nos insights do post e lançar na ferramenta.
4. A ferramenta classifica: ótimo (turbinar mais 5 dias), bom (trocar o público e turbinar mais 5 dias) ou ruim (encerrar e usar o próximo fura-fila).
5. Público: interesses exatos, depois vizinhos, depois automático; no máximo 5 interesses; não segmentar demais em cidade pequena.

---

## 8. Arquitetura

Mesma stack do 7converte, para reaproveitar o padrão e facilitar a integração futura.

| Parte | Tecnologia | Hospedagem |
|---|---|---|
| Painel | React, Vite, TypeScript, Tailwind | Vercel (como o 7converte) ou Hostinger |
| API e processamento | Node.js, TypeScript, Express | Render (plano pago: não pode dormir durante o processamento) |
| Banco, login e arquivos | Supabase (Postgres com RLS, Auth, Storage) | Supabase, projeto próprio, com um projeto de teste separado |
| IA de texto e imagem | Modelo com leitura de imagem para analisar quadros e escrever. O modelo será definido na fase de desenvolvimento, conferindo preços e capacidades atuais | API paga por uso |
| Transcrição de áudio | Serviço de transcrição (fala → texto) | API paga por uso |
| Vídeo | ffmpeg no servidor (extrai áudio e quadros-chave) | Render |

**Como a IA é usada:** cada chamada é montada em camadas:
1. regras do método (base de conhecimento);
2. regras do nicho;
3. mapa do negócio (versão atual);
4. histórico (ângulos já usados e classificações);
5. pedido do usuário e referências.

A IA responde em **formato estruturado** (JSON), que a API valida: campos obrigatórios, diversidade entre criativos, anti-repetição e checagem de conformidade. Um criativo que falhar na validação é refeito ou sai marcado com o alerta.

**Custo:** toda chamada de IA é registrada (modelo, quantidade de tokens ou minutos de áudio e custo estimado) e vinculada ao negócio e à geração. É a base do preço.

**Fase 2 (fora do MVP):** conector MCP sobre o mesmo núcleo, para o cliente usar a própria IA (Claude, ChatGPT).

---

## 9. Modelo de dados (primeira versão)

Todas as tabelas de negócio têm `negocio_id`, com RLS isolando cada negócio, e um teste de isolamento como o `testar-isolamento` do 7converte.

| Tabela | Conteúdo principal |
|---|---|
| `contas` | Titular, plano (futuro) |
| `membros` | Usuário × conta, papel |
| `negocios` | Conta, nome, nicho, cidade, modo de operação |
| `anamnese_blocos` | Chave, ordem, título, descrição, ativo (base global, editada pelo superadmin) |
| `anamnese_perguntas` | Bloco, chave estável, ordem, texto, ajuda, tipo de resposta, opções, obrigatória, nicho (opcional, para perguntas só de um nicho), versão (sobe sozinha quando muda texto, tipo ou opções), ativa |
| `anamnese_respostas` | Negócio, pergunta, valor (JSON), versão da pergunta respondida, quem e quando. Gravadas só pela função `salvar_resposta()` |
| `mapas` | Negócio, versão, conteúdo (retrato JSON das respostas, dos campos do negócio e dos serviços, com as lacunas), observação, quem publicou, quando. Imutável: só nasce pela função `publicar_mapa()` |
| `perfis_publico` | Na etapa 2, é uma pergunta do tipo "lista" da anamnese (bloco 2). Vira tabela própria se o gerador ou a biblioteca precisarem |
| `servicos` | Negócio, nome, profissão de quem executa, conselho, responsável técnico e registro (necessário na clínica; na Awake, um serviço por modalidade) |
| `provas` | Na etapa 2, são perguntas do tipo "lista" da anamnese (bloco 7: provas e casos, com "real" e "autorizada"). Vira tabela própria quando houver envio de arquivo |
| `referencias` | Negócio, link, plataforma, nicho de origem, origem da ficha (manual ou análise automática), ficha (JSON: gancho, formato, emoção, ideia central, por que funcionou, números visíveis), arquivo (temporário), status da análise, data de apagamento |
| `geracoes` | Negócio, versão do mapa usada, tipo, pedido, ciclo, custo |
| `ciclos` | Negócio, início, fim previsto, status. **Vem na etapa 4** (na etapa 3, cada geração é um ciclo) |
| `criativos` | Geração, ciclo, serviço(s) anunciado(s), nível, formato, perfil, ângulo, motivo, conteúdo (JSON), alertas de conformidade, status |
| `resultados` | Criativo, período, valor, métricas (JSON), classificação |
| `base_regras` | Escopo (método, nicho ou conselho), nicho, conselho, título, texto, fonte, versão, ativa. **Na etapa 3, as regras ficam nos arquivos de `base-conhecimento/` (versionados no Git) e a checagem automática fica no código; a tabela vem quando o superadmin precisar editar regras pelo painel** |
| `uso_ia` | Negócio, geração ou referência, serviço, modelo, quantidade, custo estimado, data |

---

## 10. Fora do MVP

- Conector MCP e opção de chave de API própria do cliente
- Integração com 7converte (leads e vendas) e Jul-ia
- Integração com a API de marketing da Meta (exige análise do app)
- Planos, cobrança e assinatura
- Vários usuários por negócio, painel do gestor com vários clientes, aprovação pelo cliente
- Geração de imagem ou vídeo pela IA (o MVP entrega roteiro e layout; a produção é humana)
- Aprendizado entre negócios do mesmo nicho (exige consentimento e anonimização, por causa da LGPD)

---

## 11. Etapas de desenvolvimento

| Etapa | Entrega | Pode ser testada com |
|---|---|---|
| **0. Base** | Base de conhecimento escrita em regras (método + escola de idiomas); levantamento das regras do CFO e dos outros conselhos da clínica | Leitura e revisão sua |
| **1. Núcleo** | Projeto, Supabase, login, conta → negócio, RLS e teste de isolamento | Você |
| **2. Anamnese e mapa** | Assistente por blocos, mapa com versões | Awake |
| **3. Gerador** | Ciclo por modo, cartões, validação, conformidade, registro de custo; **referências em texto** (link + ficha) usadas na geração | Awake: primeira grade real |
| **4. Biblioteca e resultados** | Status, ciclos, lançamento de métricas, classificação, anti-repetição | Awake em ciclo real |
| **5. Referências (análise de vídeo)** | Envio de arquivo, transcrição, quadros e análise automática que preenche a ficha | Awake |
| **6. Piloto da clínica** | Base de odontologia e estética, anamnese da clínica, grade conferida, guia Turbinar, comparação com a agência | Clínica |

O gerador já nasce aceitando referências em texto (mudança de 06/12/2026), porque as referências de outros nichos são o principal recurso contra a bolha. A análise automática de vídeo fica para a etapa 5, porque é a parte mais cara e o gerador se sustenta sem ela.

---

## 12. Questões em aberto

- Nome do produto e domínio (subdomínio de `7converte.com.br` ou domínio próprio?).
- Painel na Vercel (como o 7converte) ou na Hostinger?
- ~~Escolha do modelo de IA~~ Decidido em 06/12/2026: Claude Opus 5.5 para o gerador; checagem de conformidade em código. O serviço de transcrição fica para a etapa 5.
- Prazo de apagamento dos arquivos de referência.
- ~~Profissionais que atuam na clínica piloto~~ Respondido em 06/12/2026: dentista, biomédico e esteticista, no mesmo negócio (ver seção 6).
