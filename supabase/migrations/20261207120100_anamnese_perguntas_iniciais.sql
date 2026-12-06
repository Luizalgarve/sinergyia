-- Etapa 2: blocos e perguntas iniciais da anamnese (versão 1, de 07/12/2026).
-- Montadas a partir da especificação (seção 5.2) e do mapa de teste da Awake. Depois desta
-- migração, as perguntas são mantidas pelo superadmin na tela da base de conhecimento.
--
-- Linguagem: a do empresário, sem jargão (M-0-03). O jargão (C1/C2/C3, sofisticação) fica no
-- gerador, que traduz as respostas.

INSERT INTO public.anamnese_blocos (chave, ordem, titulo, descricao, ativo) VALUES
  ('negocio_marca', 1, 'Negócio e marca', 'Quem você é, o que resolve e para quem.', true),
  ('perfis', 2, 'Perfis de público', 'Os tipos de cliente que você quer atrair.', true),
  ('dores_objecoes', 3, 'Dores, desejos e objeções', 'O que o cliente sente, quer e diz antes de comprar. Use as palavras dele.', true),
  ('restricoes', 4, 'Quem você não atende', 'Para nenhum anúncio atrair quem você não pode atender.', true),
  ('oferta', 5, 'Oferta', 'Serviços, preços e o que faz a pessoa decidir agora.', true),
  ('mercado', 6, 'Mercado e concorrência', 'O que os concorrentes prometem e o que só você tem.', true),
  ('provas', 7, 'Provas', 'O que comprova o que você diz. Só vale prova real e autorizada.', true),
  ('operacao', 8, 'Operação', 'Como você vai usar a ferramenta e para onde o cliente vai.', true),
  ('nicho', 9, 'Nicho', 'O nicho carrega as regras e os clichês do seu mercado.', true),
  ('perfil_dono', 10, 'Perfil do dono', 'Para sugerir só formatos que você consegue gravar e manter.', false);

-- Atalho para as opções de "lista": campos de cada registro
-- (tipo do campo: texto, texto_longo, opcao, sim_nao)

INSERT INTO public.anamnese_perguntas (bloco_id, chave, ordem, texto, ajuda, tipo, opcoes, obrigatoria)
SELECT b.id, p.chave, p.ordem, p.texto, p.ajuda, p.tipo, p.opcoes::jsonb, p.obrigatoria
FROM (VALUES
  -- 1. Negócio e marca
  ('negocio_marca', 'quem_e_voce', 1,
   'Quem é você? Conte a história do negócio.',
   'Há quanto tempo existe, quem está à frente, o que mudou ao longo do tempo, o que você faz de um jeito próprio.',
   'texto_longo', '{}', true),
  ('negocio_marca', 'o_que_resolve', 2,
   'O que você resolve, numa frase que caiba em 15 segundos?',
   'Ex.: "Fazemos você usar o inglês desde as primeiras etapas, no tempo que cabe na sua semana."',
   'texto_curto', '{}', true),
  ('negocio_marca', 'para_quem_e', 3,
   'Para quem é o seu serviço?', NULL, 'texto_longo', '{}', true),
  ('negocio_marca', 'para_quem_nao_e', 4,
   'Para quem ele NÃO é?',
   'Dizer para quem não é traz o cliente certo e aumenta a confiança. Ex.: crianças com menos de 6 anos, quem trabalha em turnos.',
   'texto_longo', '{}', true),
  ('negocio_marca', 'por_que_voce', 5,
   'Por que escolher você e não outro?',
   'Tempo de mercado, formação, método, resultados, o que os clientes mais elogiam.',
   'texto_longo', '{}', true),
  ('negocio_marca', 'narrativa', 6,
   'Como é a sua marca?',
   'Tom de voz, cores, jeito de atender, detalhes da entrega que encantam o cliente.',
   'texto_longo', '{}', false),
  ('negocio_marca', 'tipo_servico', 7,
   'O cliente compra você (a pessoa) ou a entrega?', NULL, 'opcao',
   '{"itens":[{"valor":"pessoa","rotulo":"A pessoa: o especialista aparece (dentista, professor, escola com o dono presente)"},{"valor":"entrega","rotulo":"A entrega: o processo e o resultado aparecem (limpeza, manutenção)"}]}',
   true),

  -- 2. Perfis de público
  ('perfis', 'perfis_publico', 1,
   'Quem são os seus clientes? Cadastre um perfil para cada tipo.',
   'Ex.: "Profissional liberal com agenda cheia", "Pais de crianças de 6 a 12 anos".',
   'lista',
   '{"campos":[{"chave":"nome","rotulo":"Nome do perfil","tipo":"texto"},{"chave":"quem_e","rotulo":"Quem é e como vive","tipo":"texto_longo"},{"chave":"quem_decide","rotulo":"Quem decide e quem paga","tipo":"texto"},{"chave":"gatilho","rotulo":"O que faz essa pessoa procurar você agora","tipo":"texto_longo"},{"chave":"consciencia","rotulo":"Em que momento ela costuma estar","tipo":"opcao","itens":[{"valor":"nao_percebe","rotulo":"Ainda não percebe que precisa"},{"valor":"sente","rotulo":"Sente o problema, mas não procura solução"},{"valor":"compara","rotulo":"Está comparando opções"},{"valor":"conhece","rotulo":"Já conhece você, mas não decidiu"},{"valor":"decidido","rotulo":"Só falta o empurrão"}]},{"chave":"metrica","rotulo":"Que número ela já acompanha? (ex.: pais olham a nota da escola)","tipo":"texto"}]}',
   true),

  -- 3. Dores, desejos e objeções
  ('dores_objecoes', 'dores', 1,
   'Que problemas o cliente sente? Use as palavras que ele usa.', NULL, 'texto_longo', '{}', true),
  ('dores_objecoes', 'desejos', 2,
   'O que ele deseja de verdade?', 'Às vezes é diferente do que ele pede.', 'texto_longo', '{}', true),
  ('dores_objecoes', 'objecao_preco', 3,
   'O que o cliente diz sobre preço? E como você responde?', NULL, 'texto_longo', '{}', false),
  ('dores_objecoes', 'objecao_tempo', 4,
   'O que ele diz sobre tempo (falta de tempo, demora para ver resultado)? E como você responde?', NULL, 'texto_longo', '{}', false),
  ('dores_objecoes', 'objecao_confianca', 5,
   'O que faz ele desconfiar? E como você responde?', NULL, 'texto_longo', '{}', false),
  ('dores_objecoes', 'objecao_adequacao', 6,
   'Quando ele pergunta "isso é para mim?", por que tem dúvida?', NULL, 'texto_longo', '{}', false),
  ('dores_objecoes', 'objecao_adiar', 7,
   'Por que ele deixa para depois?', NULL, 'texto_longo', '{}', false),
  ('dores_objecoes', 'primeiro_contato', 8,
   'Como o cliente se comporta no primeiro contato?',
   'Ex.: pede o preço antes de entender, lê pouco, some depois do orçamento.',
   'texto_longo', '{}', false),

  -- 4. Quem você não atende
  ('restricoes', 'restricoes', 1,
   'Quem você não consegue atender?',
   'Idade, horário, turno, região, orçamento, tipo de caso.',
   'texto_longo', '{}', true),
  ('restricoes', 'onde_atende', 2,
   'Onde você atende? Presencial, online, quais cidades?', NULL, 'texto_curto', '{}', true),

  -- 5. Oferta
  ('oferta', 'servicos', 1,
   'Serviços, modalidades e pacotes',
   'Cadastre cada serviço. Em saúde e estética, informe quem executa: a regra de publicidade depende disso.',
   'servicos', '{}', true),
  ('oferta', 'precos', 2,
   'Preços e condições',
   'Valores, formas de pagamento, matrícula ou taxa, o que está incluso. Informe só o valor que o cliente paga: "de/por" só se o "de" foi cobrado de verdade.',
   'texto_longo', '{}', true),
  ('oferta', 'alavanca_dinheiro', 3,
   'Existe alguma condição de dinheiro?',
   'Desconto real, forma de pagamento, bônus, indicação. Se não houver, deixe em branco.',
   'texto_longo', '{}', false),
  ('oferta', 'alavanca_escassez', 4,
   'Existe escassez real?',
   'Vagas, horários, data de início, estoque. Só o que é verdade.',
   'texto_longo', '{}', false),
  ('oferta', 'alavanca_especial', 5,
   'Existe algo que torne a oferta especial?',
   'Turma nova, evento, condição para um grupo, diagnóstico gratuito.',
   'texto_longo', '{}', false),
  ('oferta', 'fora_dos_anuncios', 6,
   'Tem algum recurso que você NÃO quer nos anúncios?',
   'Ex.: aula experimental que você usa só em casos especiais, desconto que só oferece no atendimento.',
   'texto_longo', '{}', false),

  -- 6. Mercado e concorrência
  ('mercado', 'concorrentes_locais', 1,
   'Quem são os concorrentes na sua região e o que eles prometem?', NULL, 'texto_longo', '{}', true),
  ('mercado', 'concorrentes_online', 2,
   'E na internet, quem disputa o mesmo cliente?', NULL, 'texto_longo', '{}', false),
  ('mercado', 'promessas_cansadas', 3,
   'Que promessas o cliente já ouviu tantas vezes que não acredita mais?',
   'Ex.: "fluente em 6 meses", "sem dor", "resultado garantido".',
   'texto_longo', '{}', true),
  ('mercado', 'seu_espaco', 4,
   'O que você tem que eles não têm?', NULL, 'texto_longo', '{}', true),

  -- 7. Provas
  ('provas', 'provas', 1,
   'O que comprova o que você diz?',
   'Depoimentos, vídeos de clientes, avaliações, tempo de mercado, prêmios, bastidores do processo.',
   'lista',
   '{"campos":[{"chave":"descricao","rotulo":"Prova","tipo":"texto"},{"chave":"tipo","rotulo":"Tipo","tipo":"opcao","itens":[{"valor":"social","rotulo":"Social (cliente falando, depoimento)"},{"valor":"mecanismo","rotulo":"Do processo (bastidor, evolução medida)"},{"valor":"autoridade","rotulo":"Autoridade (tempo de mercado, formação, prêmio)"}]},{"chave":"real","rotulo":"É real e dá para comprovar?","tipo":"sim_nao"},{"chave":"autorizada","rotulo":"Tem autorização para uso em anúncio?","tipo":"sim_nao"},{"chave":"observacao","rotulo":"Observação","tipo":"texto"}]}',
   true),
  ('provas', 'casos', 2,
   'Casos reais de clientes',
   'Quanto mais específico, melhor: "dentista, 2x por semana, 1 ano e meio, atende paciente estrangeiro".',
   'lista',
   '{"campos":[{"chave":"quem","rotulo":"Quem (profissão, perfil)","tipo":"texto"},{"chave":"antes","rotulo":"Como era antes","tipo":"texto_longo"},{"chave":"tempo","rotulo":"Tempo e frequência","tipo":"texto"},{"chave":"hoje","rotulo":"O que a pessoa faz ou tem hoje","tipo":"texto_longo"},{"chave":"autorizado","rotulo":"Tem autorização para uso em anúncio?","tipo":"sim_nao"}]}',
   false),

  -- 8. Operação
  ('operacao', 'modo_operacao', 1,
   'Como você quer usar a ferramenta?', NULL, 'negocio', '{"campo":"modo_operacao"}', true),
  ('operacao', 'cidade', 2,
   'Cidade do negócio', NULL, 'negocio', '{"campo":"cidade"}', true),
  ('operacao', 'instagram', 3,
   'Qual é o @ do Instagram que vai postar e impulsionar?', NULL, 'texto_curto', '{}', true),
  ('operacao', 'canal_conversao', 4,
   'Para onde o cliente vai quando se interessa?', NULL, 'opcao',
   '{"itens":[{"valor":"whatsapp","rotulo":"WhatsApp"},{"valor":"direct","rotulo":"Direct do Instagram"},{"valor":"formulario","rotulo":"Formulário"},{"valor":"telefone","rotulo":"Telefone"},{"valor":"outro","rotulo":"Outro"}]}',
   true),
  ('operacao', 'verba', 5,
   'Quanto você pode investir por mês para impulsionar?', 'Pode ser uma faixa. Ex.: R$ 300 a R$ 500.', 'texto_curto', '{}', false),
  ('operacao', 'conversao_atual', 6,
   'De cada 10 pessoas que chamam, quantas fecham? Por que as outras não fecham?', NULL, 'texto_longo', '{}', false),
  ('operacao', 'crm', 7,
   'Usa algum CRM ou planilha para acompanhar os contatos?', NULL, 'texto_curto', '{}', false),

  -- 9. Nicho
  ('nicho', 'nicho', 1,
   'Qual é o seu nicho?', NULL, 'negocio', '{"campo":"nicho"}', true),
  ('nicho', 'profissionais_conselho', 2,
   'Há profissionais com conselho no negócio (CRO, CRM, CRBM, OAB...)? Quais?',
   'Cada conselho tem regras próprias de publicidade.', 'texto_longo', '{}', false),

  -- 10. Perfil do dono (bloco desativado até ser validado)
  ('perfil_dono', 'quem_aparece', 1,
   'Quem aparece nos vídeos? Como se sente na frente da câmera?', NULL, 'texto_longo', '{}', false),
  ('perfil_dono', 'tempo_gravar', 2,
   'Quanto tempo por semana dá para gravar e postar?', NULL, 'texto_curto', '{}', false),
  ('perfil_dono', 'quem_grava', 3,
   'Quem grava e edita?', NULL, 'opcao',
   '{"itens":[{"valor":"dono","rotulo":"Eu mesmo"},{"valor":"equipe","rotulo":"Alguém da equipe"},{"valor":"terceiro","rotulo":"Profissional contratado"}]}',
   false),
  ('perfil_dono', 'estilo', 4,
   'Qual é o seu estilo de falar?', NULL, 'multipla',
   '{"itens":[{"valor":"didatico","rotulo":"Didático"},{"valor":"energico","rotulo":"Enérgico"},{"valor":"serio","rotulo":"Sério"},{"valor":"bem_humorado","rotulo":"Bem-humorado"},{"valor":"acolhedor","rotulo":"Acolhedor"}]}',
   false),
  ('perfil_dono', 'assuntos', 5,
   'Sobre que assuntos você domina e gosta de falar?', NULL, 'texto_longo', '{}', false),
  ('perfil_dono', 'nao_aceita', 6,
   'O que você NÃO aceita fazer nos vídeos?', 'Ex.: dançar, trend, expor a família, mostrar preço.', 'texto_longo', '{}', false),
  ('perfil_dono', 'tempo_resposta', 7,
   'Em quanto tempo você responde quem chama no WhatsApp?', NULL, 'texto_curto', '{}', false),
  ('perfil_dono', 'meta', 8,
   'Qual é a sua meta para o negócio agora?', 'Ex.: encher uma turma, subir o valor médio, ganhar autoridade.', 'texto_longo', '{}', false)
) AS p (bloco, chave, ordem, texto, ajuda, tipo, opcoes, obrigatoria)
JOIN public.anamnese_blocos b ON b.chave = p.bloco;
