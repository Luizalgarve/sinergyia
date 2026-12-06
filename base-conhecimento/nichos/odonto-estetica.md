# Nicho: odontologia e estética (clínica com várias profissões)

Versão 1, de 06/12/2026. Escrito para a clínica piloto, que reúne **dentista, biomédico e esteticista** num só negócio e vende serviços avulsos e pacotes.

Este arquivo descreve o **nicho**. O que é específico de um negócio fica no mapa dele.

Prioridade deste arquivo: **conformidade**. Perfis, objeções e ângulos saturados ficam para depois da anamnese da clínica piloto (marcados como [A LEVANTAR]): sem dados do negócio e do mercado local, seriam palpite.

Marcações:
- **[VERIFICAR]**: a fonte não pôde ser lida ou pode ter mudado. Conferir antes de usar a regra no gerador.
- **[INTERPRETAÇÃO]**: leitura minha do texto. Validar com o responsável técnico ou com o jurídico da clínica.

---

## N-OE-FONTES. Fontes lidas (06/12/2026)

| Código | Norma | Onde foi lida | Observação |
|---|---|---|---|
| CEO | Código de Ética Odontológica (Resolução CFO-118/2012), cap. XVI, arts. 41 a 49 | PDF publicado pelo CRO-MG: cromg.org.br/wp-content/uploads/2023/12/codigodeetica2023.pdf | Texto **original** de 2012. Não traz as alterações posteriores (ver CFO-196 e CFO-271). [VERIFICAR] o texto consolidado no site do CFO |
| CFO-196 | Resolução CFO-196/2019 (selfies e imagens de diagnóstico e resultado final) | website.cfo.org.br/wp-content/uploads/2019/01/Resolução-CFO-196-2019.pdf | Lida na íntegra |
| CFO-271 | Resolução CFO-271/2025 (altera o art. 44, XIV, e o art. 20, VIII, do Código, após decisão do CADE sobre descontos) | sistemas.cfo.org.br (não abriu) | **[VERIFICAR]** a nova redação. Até lá, o gerador trata desconto como proibido para dentista |
| CEB | Código de Ética do Profissional Biomédico (Resolução CFBM 330/2020), cap. V, arts. 7º a 11 | PDF hospedado pela UFF: eticabiomedica.uff.br (.../RESOLUCAO-CFBM-No-330-DE-05-DE-NOVEMBRO-DE-2020.pdf) | Lido na íntegra. Revoga o código anterior (Res. 198/2011) "e demais disposições em contrário" |
| CFBM-304 | Resolução CFBM 304/2019 (especialidade em estética da biomedicina) | PDF da ABMES (DOU nº 78, 24/04/2019) | Lida na íntegra |
| L13643 | Lei 13.643/2018 (esteticista e cosmetólogo; técnico em estética) | planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/L13643.htm | Lida na íntegra. **Não há conselho** nem regra própria de publicidade |
| RDC96 | Anvisa, RDC 96/2008 (propaganda de medicamentos) | legisweb.com.br (id 109121); arts. 1º a 40 lidos | [VERIFICAR] a vigência em 2026 no anvisalegis |
| — | Res. CFO-198/2019 (harmonização orofacial) e normas do CFBM sobre procedimentos injetáveis | Não lidas | **[VERIFICAR]** antes de anunciar harmonização, toxina ou preenchedores |

Valem também, para todos: CDC (arts. 36 a 38) e Código do CONAR (M-CONF).

---

## N-OE-QUEM. Quem pode fazer o quê (limites de atuação)

- **N-OE-QUEM-01 Esteticista e técnico em estética (L13643):**
  - executam procedimentos estéticos faciais, corporais e capilares "com produtos, técnicas e equipamentos com registro na Anvisa" (art. 5º, I);
  - a lei **não compreende atividades em estética médica** (art. 1º, parágrafo único);
  - devem observar a prescrição médica ou fisioterápica apresentada pelo cliente, ou pedir avaliação (arts. 5º, III, e 6º, VI);
  - o esteticista e cosmetólogo (nível superior) pode ser **responsável técnico** por centro de estética (art. 6º, I).
  - [INTERPRETAÇÃO] Nenhum criativo atribui a esteticista procedimento injetável, uso de medicamento ou ato médico.
- **N-OE-QUEM-02 Biomédico esteta (CFBM-304):**
  - precisa estar inscrito e regular no CRBM e **habilitado na área da estética** (art. 2º);
  - só pode adquirir e usar "as substâncias dispensadas de prescrição médica" segundo a Anvisa (art. 1º).
  - [VERIFICAR] Há disputa sobre procedimentos injetáveis de biomédicos (ex.: parecer do MPMG e do Procon-MG de 24/01/2024). Não anunciar toxina, preenchedor ou bioestimulador executado por biomédico sem confirmar a regra vigente com o responsável técnico.
- **N-OE-QUEM-03 Dentista:** procedimentos odontológicos. Harmonização orofacial: [VERIFICAR] Res. CFO-198/2019.
- **N-OE-QUEM-04** A anamnese registra, por serviço, **quem executa** (profissão, conselho, responsável técnico e registro). O gerador usa isso para escolher as regras do criativo (ver N-OE-MIX).

---

## N-OE-ID. O que o anúncio precisa mostrar

| Quem executa | Precisa constar | Fonte |
|---|---|---|
| Dentista | Nome e número de inscrição da pessoa física ou jurídica, e o nome da profissão. **Clínica (pessoa jurídica): também nome e número do responsável técnico** | CEO, art. 43 |
| Dentista, em imagem ou vídeo | Nome do profissional e número de inscrição em **toda** publicação de imagem ou vídeo | CFO-196, art. 4º |
| Dentista especialista | Especialidade só se registrada no CRO. Se a clínica anuncia uma especialidade, precisa ter o especialista e informar ao público a relação dos profissionais | CEO, arts. 43, §§ 1º e 2º, e 44, II |
| Biomédico | Nome do biomédico e da pessoa jurídica com os números de inscrição no conselho, habilitações registradas, títulos, endereços e horários | CEB, art. 9º |
| Esteticista | Nenhuma exigência própria (não há conselho). Seguir CDC e CONAR | L13643 |

- **N-OE-ID-01** O responsável técnico responde pela publicidade da clínica junto com os donos (CEO, art. 45; CEB, art. 8º, III). Por isso o aviso fixo do cartão (M-CONF-08) é obrigatório neste nicho.

---

## N-OE-PROIB. O que é proibido

| Regra | Dentista | Biomédico | Esteticista (CDC/CONAR) |
|---|---|---|---|
| **Preço, forma de pagamento** | Proibido: "preços, serviços gratuitos, modalidades de pagamento" (CEO, art. 44, I) | Proibido divulgar preço ou forma de pagamento "para captação de usuário" em desacordo com o código (CEB, art. 11, l) | Permitido, sem enganar |
| **Promoção, pacote, desconto, oferta** | Proibido: cartão e caderno de desconto, compras coletivas, sites promocionais (CEO, art. 44, XIV; art. 53, XII). **[VERIFICAR] CFO-271/2025 alterou o inciso XIV** | Proibido: "divulgação de pacotes de serviços, promoções, ofertas, e/ou benefícios financeiros de qualquer natureza" (CEB, art. 11, parágrafo único) | Permitido, sem "de/por" falso |
| **Gratuito** ("avaliação grátis") | Proibido: "serviços gratuitos" (art. 44, I) e trabalho gratuito para autopromoção (art. 44, IX) | [INTERPRETAÇÃO] Risco: "benefício financeiro de qualquer natureza" (art. 11, par. único) | Permitido |
| **Promessa de resultado** | Proibido (CFO-196, art. 2º, § 1º) | Proibido, inclusive "resultado garantido" (CEB, art. 11, b) | Proibido (CDC, art. 37; M-CONF-04) |
| **Superlativos** ("o melhor", "o único") | Proibido como sensacionalismo e autopromoção (CFO-196, art. 2º, § 1º) | Proibido: "o (a) melhor", "o (a) mais eficiente", "o (a) único (a) capacitado (a)" (CEB, art. 11, b) | Só com prova (CDC, art. 37) |
| **Criticar outro profissional ou técnica** | Proibido criticar técnicas de outros como "inadequadas ou ultrapassadas" (CEO, art. 44, IV) | Proibido como concorrência desleal (CEB, art. 11, b) | M-CONF-05 |
| **Técnica sem comprovação científica** | Proibido (CEO, art. 44, III) | Proibido; afirmações e tabelas só com base em fonte oficial ou científica (CEB, art. 11, d e j) | CDC: o ônus da prova é do anunciante (M-CONF-01) |
| **Imagem durante o procedimento** | Proibido, exceto em publicação científica (CFO-196, art. 3º) | Proibido mostrar a técnica a leigos (CEB, art. 11, g) | [INTERPRETAÇÃO] Evitar (regra mais restritiva da clínica) |
| **Equipamento, instrumental, material, marca** | Proibido em selfie (CFO-196, art. 1º, § 1º) | Proibido identificar equipamentos, materiais, substâncias e marcas para autopromoção (CEB, art. 11, f) | — |
| **Nome comercial de medicamento** (ex.: marca de toxina) | [INTERPRETAÇÃO] Proibido: medicamento de venda sob prescrição só pode ser anunciado a profissionais habilitados (RDC96, art. 27), e citar a marca de forma não declaradamente publicitária é propaganda indireta (RDC96, arts. 2º e 4º) | Idem | Idem |
| **"Popular", prêmio, sorteio, troca de favores** | Proibido (CEO, art. 44, VII, IX e X) | Proibido oferecer vantagem a terceiro em troca de serviço (CEB, art. 11, m) | CONAR |
| **Identificar o paciente** | Só com consentimento e nunca para autopromoção (CEO, art. 44, VI) | Só com autorização prévia e expressa (CEB, art. 11, c) | LGPD e direito de imagem |

---

## N-OE-IMG. Selfies, "antes e depois" e resultado

- **N-OE-IMG-01 Dentista (CFO-196):**
  - **selfie** do dentista, com ou sem paciente: permitida com **TCLE** (termo de consentimento livre e esclarecido) do paciente ou do responsável legal; sem equipamento, instrumental, material ou tecido biológico identificável (art. 1º);
  - **imagens do diagnóstico e da conclusão do tratamento:** permitidas só quando divulgadas pelo **dentista que executou** o procedimento, com TCLE (art. 2º); proibido caso clínico de outro autor (art. 4º);
  - nenhuma expressão de sensacionalismo, autopromoção, concorrência desleal, mercantilização ou promessa de resultado junto da imagem (art. 2º, § 1º);
  - publicar fora dessas regras é infração "de manifesta gravidade" (art. 5º).
  - ⚠ O texto original do Código (art. 44, I, V e XII) proíbe "antes e depois" e a divulgação de resultados clínicos ao público. A CFO-196 é posterior e autoriza as imagens de diagnóstico e de conclusão nas condições acima. [VERIFICAR] no texto consolidado como os dois convivem hoje.
- **N-OE-IMG-02 Biomédico (CEB, art. 10, § 1º):**
  - selfie com o usuário: com TCLE (inciso I);
  - imagem de procedimento só do biomédico que o executou, com TCLE (inciso III); a atividade que depende de autorização do usuário deve ser encaminhada ao conselho por meio digital, sob responsabilidade do responsável técnico (inciso II);
  - imagem de **resultado final** exige, na legenda: **"Esta imagem não representa, em hipótese alguma, garantia de resultado. Cada ser humano tem características anatômicas e fisiológicas únicas"** (inciso IV);
  - **"antes e depois"** exige, na legenda: **"divulgação autorizada pelo usuário"** (inciso V);
  - proibida imagem que induza a resultado enganoso (art. 11, e).
- **N-OE-IMG-03 Regra do gerador:** imagem de paciente só entra no criativo se a prova estiver marcada como **real** e **autorizada** na anamnese, e com o profissional que executou. O gerador inclui as legendas obrigatórias (N-OE-IMG-02) e a identificação (N-OE-ID).

---

## N-OE-MIX. Clínica com várias profissões

Regra da especificação (seção 6), aplicada com as fontes acima:

- **N-OE-MIX-01** Criativo de um serviço segue as regras do conselho de **quem executa** o serviço.
- **N-OE-MIX-02** Criativo da **clínica** ou de **pacote com várias profissões** segue a regra **mais restritiva** entre as envolvidas. Na prática, se houver dentista ou biomédico no pacote:
  - sem preço, sem forma de pagamento, sem desconto, sem "grátis" e sem "pacote promocional";
  - [INTERPRETAÇÃO] o próprio anúncio de "pacote" pode esbarrar no CEB, art. 11, parágrafo único ("divulgação de pacotes de serviços"). Para serviço de biomédico, falar do **cuidado** ou do **plano de tratamento**, não do pacote como oferta;
  - identificação de cada profissional envolvido e do responsável técnico.
- **N-OE-MIX-03** Serviço só de esteticista pode ter preço e condição de pagamento (CDC e CONAR), **desde que** o criativo não mostre a clínica como um todo nem cite serviços de dentista ou biomédico.
- **N-OE-MIX-04** O criativo nunca atribui um procedimento a quem não pode executá-lo (N-OE-QUEM).

---

## N-OE-C. O que isso muda nos níveis de consciência

- **N-OE-C-01 C1 cabe bem.** O CEO (art. 44, V) e o CEB (art. 8º, I) só aceitam a participação do profissional na divulgação com caráter de **esclarecimento e educação**. É exatamente o território do C1 fora da bolha (M-C1-03a): conteúdo que a pessoa salvaria sem pensar em comprar. Cuidado: educação sem endereço e telefone quando for entrevista ou palestra (CEO, art. 47).
- **N-OE-C-02 Fura-fila com ciência:** toda afirmação precisa de fonte oficial ou científica (CEB, art. 11, j; CEO, art. 44, III). É a mesma regra das fontes verificadas (M-REF). Não citar técnica sem comprovação.
- **N-OE-C-03 C3 muda de alavanca.** As alavancas de dinheiro (preço, desconto, gratuidade, pacote) ficam **fora** para dentista e biomédico. Sobram: **especial** (o que torna a avaliação ou o atendimento diferente, sem ser "grátis"), **escassez real** (agenda do profissional) e **prova** autorizada. A ferramenta avisa quando a oferta do C3 depender só de preço.
- **N-OE-C-04 Narrativa e "inimigo":** não pode ser outro profissional nem outra técnica (CEO, art. 44, IV). O inimigo pode ser um hábito, um mito ou uma promessa da internet, sem identificar quem a faz.

---

## N-OE-PERF, N-OE-OBJ, N-OE-SAT. Perfis, objeções e ângulos saturados

[A LEVANTAR] na anamnese da clínica piloto e na pesquisa de anúncios do nicho (pasta `referencias/`). Pontos de partida para a pesquisa, sem valor de regra:
- ângulos que tendem a estar saturados: "antes e depois" com seta, "sorriso dos sonhos", "harmonização natural", "rejuvenesça X anos", "avaliação gratuita", "agende já", contagem de vagas sem prova;
- objeções prováveis: dor, medo de ficar artificial, preço (que não pode estar no anúncio de dentista e biomédico), confiança no profissional.

---

## N-OE-CHECK. Checagem automática (para a etapa 3)

Cada regra acima vira uma linha de `base_regras` com o conselho a que se aplica (CFO, CFBM ou nenhum), o código da regra e a fonte. A checagem do criativo aponta **o trecho e a regra** (especificação, seção 6). Mínimo para o piloto:

1. Identificação completa conforme quem executa (N-OE-ID).
2. Bloqueio de preço, pagamento, desconto, gratuidade e pacote promocional quando houver dentista ou biomédico (N-OE-PROIB, N-OE-MIX).
3. Bloqueio de promessa de resultado e de superlativos, com a lista do CEB, art. 11, b.
4. Imagem de paciente só com prova real e autorizada, do profissional que executou, com as legendas obrigatórias.
5. Sem marca de medicamento, equipamento ou material.
6. Sem crítica a outro profissional ou técnica.
