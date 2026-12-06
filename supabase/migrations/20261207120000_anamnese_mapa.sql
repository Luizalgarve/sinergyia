-- Etapa 2: anamnese por blocos (perguntas editáveis e versionadas), respostas, serviços e mapa com
-- versões.
--
--   anamnese_blocos / anamnese_perguntas  → base global, editada só pelo superadmin. Pergunta pode ser
--                                           de todos os nichos ou de um só (coluna nicho).
--   anamnese_respostas                    → rascunho do negócio: uma resposta por pergunta, salva a
--                                           cada campo por salvar_resposta(). Guarda a versão da
--                                           pergunta respondida.
--   servicos                              → serviços, modalidades e pacotes do negócio, com quem
--                                           executa (profissão e conselho: conformidade por serviço).
--   mapas                                 → versões publicadas: retrato imutável das respostas e dos
--                                           serviços. Só nascem por publicar_mapa().
--
-- Mesmas regras da etapa 1: anon não acessa nada; dados de negócio só com acessa_negocio(); o
-- superadmin lê tudo, escreve só na base global.

-- ---------------------------------------------------------------------------
-- Base global da anamnese
-- ---------------------------------------------------------------------------

CREATE TABLE public.anamnese_blocos (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  chave         TEXT NOT NULL UNIQUE CHECK (chave ~ '^[a-z0-9]+(_[a-z0-9]+)*$'),
  ordem         INTEGER NOT NULL,
  titulo        TEXT NOT NULL CHECK (char_length(btrim(titulo)) BETWEEN 1 AND 120),
  descricao     TEXT CHECK (descricao IS NULL OR char_length(descricao) <= 1000),
  ativo         BOOLEAN NOT NULL DEFAULT true,
  criado_em     TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.anamnese_perguntas (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bloco_id      UUID NOT NULL REFERENCES public.anamnese_blocos (id) ON DELETE RESTRICT,
  -- Identificador estável (o gerador e o mapa usam a chave, não o texto)
  chave         TEXT NOT NULL UNIQUE CHECK (chave ~ '^[a-z0-9]+(_[a-z0-9]+)*$'),
  ordem         INTEGER NOT NULL,
  texto         TEXT NOT NULL CHECK (char_length(btrim(texto)) BETWEEN 1 AND 500),
  ajuda         TEXT CHECK (ajuda IS NULL OR char_length(ajuda) <= 1000),
  -- texto_curto, texto_longo, opcao (uma), multipla (várias), sim_nao, lista (registros repetidos,
  -- campos em opcoes.campos), negocio (campo da tabela negocios, em opcoes.campo), servicos (tabela servicos)
  tipo          TEXT NOT NULL CHECK (tipo IN ('texto_curto', 'texto_longo', 'opcao', 'multipla', 'sim_nao', 'lista', 'negocio', 'servicos')),
  opcoes        JSONB NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(opcoes) = 'object'),
  obrigatoria   BOOLEAN NOT NULL DEFAULT false,
  -- Nulo: vale para todos os nichos. Preenchido: só aparece para negócios desse nicho
  nicho         TEXT CHECK (nicho IS NULL OR nicho ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  -- Sobe sozinha quando muda o que se pergunta (texto, tipo ou opções)
  versao        INTEGER NOT NULL DEFAULT 1,
  ativa         BOOLEAN NOT NULL DEFAULT true,
  criado_em     TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (tipo <> 'negocio' OR opcoes ->> 'campo' IN ('nome', 'nicho', 'cidade', 'modo_operacao'))
);
CREATE INDEX anamnese_perguntas_bloco_idx ON public.anamnese_perguntas (bloco_id, ordem);

-- ---------------------------------------------------------------------------
-- Dados do negócio
-- ---------------------------------------------------------------------------

CREATE TABLE public.anamnese_respostas (
  negocio_id      UUID NOT NULL REFERENCES public.negocios (id) ON DELETE CASCADE,
  pergunta_id     UUID NOT NULL REFERENCES public.anamnese_perguntas (id) ON DELETE RESTRICT,
  valor           JSONB NOT NULL CHECK (octet_length(valor::text) <= 50000),
  -- Preenchidos pelo banco (o painel não escolhe)
  versao_pergunta INTEGER NOT NULL DEFAULT 1,
  atualizado_por  UUID REFERENCES auth.users (id) ON DELETE SET NULL,
  atualizado_em   TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (negocio_id, pergunta_id)
);

CREATE TABLE public.servicos (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  negocio_id          UUID NOT NULL REFERENCES public.negocios (id) ON DELETE CASCADE,
  nome                TEXT NOT NULL CHECK (char_length(btrim(nome)) BETWEEN 1 AND 120),
  descricao           TEXT CHECK (descricao IS NULL OR char_length(descricao) <= 2000),
  -- Quem executa: define a regra de publicidade do criativo (ex.: dentista → CFO)
  profissao           TEXT CHECK (profissao IS NULL OR char_length(profissao) <= 120),
  conselho            TEXT CHECK (conselho IS NULL OR char_length(conselho) <= 60),
  responsavel_tecnico TEXT CHECK (responsavel_tecnico IS NULL OR char_length(responsavel_tecnico) <= 120),
  registro            TEXT CHECK (registro IS NULL OR char_length(registro) <= 60),
  ordem               INTEGER NOT NULL DEFAULT 0,
  ativo               BOOLEAN NOT NULL DEFAULT true,
  criado_em           TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em       TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX servicos_negocio_idx ON public.servicos (negocio_id, ordem);

CREATE TABLE public.mapas (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  negocio_id  UUID NOT NULL REFERENCES public.negocios (id) ON DELETE CASCADE,
  versao      INTEGER NOT NULL CHECK (versao >= 1),
  conteudo    JSONB NOT NULL,
  observacao  TEXT CHECK (observacao IS NULL OR char_length(observacao) <= 500),
  criado_por  UUID REFERENCES auth.users (id) ON DELETE SET NULL,
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (negocio_id, versao)
);

-- ---------------------------------------------------------------------------
-- Gatilhos
-- ---------------------------------------------------------------------------

-- Pergunta: sobe a versão quando muda o que se pergunta
CREATE FUNCTION public.versionar_pergunta()
RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = ''
AS $$
BEGIN
  IF NEW.texto IS DISTINCT FROM OLD.texto
     OR NEW.tipo IS DISTINCT FROM OLD.tipo
     OR NEW.opcoes IS DISTINCT FROM OLD.opcoes THEN
    NEW.versao := OLD.versao + 1;
  ELSE
    NEW.versao := OLD.versao;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER anamnese_perguntas_versao BEFORE UPDATE ON public.anamnese_perguntas
FOR EACH ROW EXECUTE FUNCTION public.versionar_pergunta();

-- Resposta: grava quem respondeu, quando e a versão da pergunta respondida
CREATE FUNCTION public.carimbar_resposta()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  SELECT p.versao INTO NEW.versao_pergunta FROM public.anamnese_perguntas p WHERE p.id = NEW.pergunta_id;
  NEW.atualizado_por := auth.uid();
  NEW.atualizado_em := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER anamnese_respostas_carimbo BEFORE INSERT OR UPDATE ON public.anamnese_respostas
FOR EACH ROW EXECUTE FUNCTION public.carimbar_resposta();

CREATE TRIGGER anamnese_blocos_atualizado_em BEFORE UPDATE ON public.anamnese_blocos
FOR EACH ROW EXECUTE FUNCTION public.marcar_atualizacao();
CREATE TRIGGER anamnese_perguntas_atualizado_em BEFORE UPDATE ON public.anamnese_perguntas
FOR EACH ROW EXECUTE FUNCTION public.marcar_atualizacao();
CREATE TRIGGER servicos_atualizado_em BEFORE UPDATE ON public.servicos
FOR EACH ROW EXECUTE FUNCTION public.marcar_atualizacao();

-- ---------------------------------------------------------------------------
-- Publicação do mapa (o único caminho para criar uma versão)
-- ---------------------------------------------------------------------------

-- Retrata as respostas atuais e os serviços ativos numa nova versão do mapa. Inclui as perguntas
-- ativas sem resposta (valor nulo): o gerador precisa saber o que falta para marcar as lacunas.
-- Devolve o número da versão criada.
CREATE FUNCTION public.publicar_mapa(p_negocio UUID, p_observacao TEXT DEFAULT NULL)
RETURNS INTEGER
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_negocio  public.negocios%ROWTYPE;
  v_versao   INTEGER;
  v_servicos JSONB;
  v_conteudo JSONB;
BEGIN
  IF NOT public.acessa_negocio(p_negocio) THEN
    RAISE EXCEPTION 'Negócio não encontrado.' USING ERRCODE = '42501';
  END IF;

  -- Trava o negócio: duas publicações ao mesmo tempo não pegam o mesmo número de versão
  SELECT * INTO v_negocio FROM public.negocios WHERE id = p_negocio FOR UPDATE;

  SELECT COALESCE(max(versao), 0) + 1 INTO v_versao FROM public.mapas WHERE negocio_id = p_negocio;

  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'id', s.id,
      'nome', s.nome,
      'descricao', s.descricao,
      'profissao', s.profissao,
      'conselho', s.conselho,
      'responsavel_tecnico', s.responsavel_tecnico,
      'registro', s.registro
    ) ORDER BY s.ordem, s.criado_em
  ), '[]'::jsonb)
  INTO v_servicos
  FROM public.servicos s
  WHERE s.negocio_id = p_negocio AND s.ativo;

  v_conteudo := jsonb_build_object(
    'negocio', jsonb_build_object(
      'nome', v_negocio.nome,
      'nicho', v_negocio.nicho,
      'cidade', v_negocio.cidade,
      'modo_operacao', v_negocio.modo_operacao
    ),
    'blocos', COALESCE((
      SELECT jsonb_agg(
        jsonb_build_object(
          'chave', b.chave,
          'titulo', b.titulo,
          'perguntas', COALESCE((
            SELECT jsonb_agg(
              jsonb_build_object(
                'chave', p.chave,
                'texto', p.texto,
                'tipo', p.tipo,
                'versao', p.versao,
                'obrigatoria', p.obrigatoria,
                -- Perguntas de campo do negócio e de serviços leem a fonte; as demais, a resposta
                'valor', CASE
                  WHEN p.tipo = 'servicos' THEN v_servicos
                  WHEN p.tipo = 'negocio' THEN to_jsonb(CASE p.opcoes ->> 'campo'
                    WHEN 'nome' THEN v_negocio.nome
                    WHEN 'nicho' THEN v_negocio.nicho
                    WHEN 'cidade' THEN v_negocio.cidade
                    WHEN 'modo_operacao' THEN v_negocio.modo_operacao
                  END)
                  ELSE r.valor
                END,
                'versao_respondida', r.versao_pergunta
              ) ORDER BY p.ordem
            )
            FROM public.anamnese_perguntas p
            LEFT JOIN public.anamnese_respostas r ON r.pergunta_id = p.id AND r.negocio_id = p_negocio
            WHERE p.bloco_id = b.id
              AND p.ativa
              AND (p.nicho IS NULL OR p.nicho = v_negocio.nicho)
          ), '[]'::jsonb)
        ) ORDER BY b.ordem
      )
      FROM public.anamnese_blocos b
      WHERE b.ativo
    ), '[]'::jsonb),
    'servicos', v_servicos
  );

  INSERT INTO public.mapas (negocio_id, versao, conteudo, observacao, criado_por)
  VALUES (p_negocio, v_versao, v_conteudo, NULLIF(btrim(p_observacao), ''), auth.uid());

  RETURN v_versao;
END;
$$;

-- ---------------------------------------------------------------------------
-- Gravação de resposta (o único caminho para gravar no rascunho)
-- ---------------------------------------------------------------------------

-- Grava (ou apaga, com valor nulo ou vazio) a resposta de uma pergunta. Recusa pergunta inativa
-- (ou de bloco inativo), de outro nicho ou que não se responde por aqui (campos do negócio e serviços têm tabela própria).
CREATE FUNCTION public.salvar_resposta(p_negocio UUID, p_pergunta UUID, p_valor JSONB)
RETURNS VOID
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_pergunta public.anamnese_perguntas%ROWTYPE;
  v_nicho    TEXT;
BEGIN
  IF NOT public.acessa_negocio(p_negocio) THEN
    RAISE EXCEPTION 'Negócio não encontrado.' USING ERRCODE = '42501';
  END IF;

  SELECT p.* INTO v_pergunta
  FROM public.anamnese_perguntas p
  JOIN public.anamnese_blocos b ON b.id = p.bloco_id
  WHERE p.id = p_pergunta AND b.ativo;
  SELECT nicho INTO v_nicho FROM public.negocios WHERE id = p_negocio;
  IF v_pergunta.id IS NULL OR NOT v_pergunta.ativa
     OR (v_pergunta.nicho IS NOT NULL AND v_pergunta.nicho IS DISTINCT FROM v_nicho) THEN
    RAISE EXCEPTION 'Pergunta não disponível para este negócio.' USING ERRCODE = '22023';
  END IF;
  IF v_pergunta.tipo IN ('negocio', 'servicos') THEN
    RAISE EXCEPTION 'Esta pergunta é respondida no cadastro do negócio ou dos serviços.' USING ERRCODE = '22023';
  END IF;

  -- Resposta vazia apaga o rascunho daquela pergunta
  IF p_valor IS NULL OR p_valor = 'null'::jsonb OR p_valor = '""'::jsonb
     OR p_valor = '[]'::jsonb OR p_valor = '{}'::jsonb THEN
    DELETE FROM public.anamnese_respostas WHERE negocio_id = p_negocio AND pergunta_id = p_pergunta;
    RETURN;
  END IF;

  INSERT INTO public.anamnese_respostas (negocio_id, pergunta_id, valor)
  VALUES (p_negocio, p_pergunta, p_valor)
  ON CONFLICT (negocio_id, pergunta_id) DO UPDATE SET valor = EXCLUDED.valor;
END;
$$;

-- ---------------------------------------------------------------------------
-- Permissões
-- ---------------------------------------------------------------------------

REVOKE ALL ON public.anamnese_blocos, public.anamnese_perguntas, public.anamnese_respostas, public.servicos, public.mapas
FROM PUBLIC, anon, authenticated;

GRANT SELECT ON public.anamnese_blocos, public.anamnese_perguntas, public.anamnese_respostas, public.servicos, public.mapas
TO authenticated;

-- Base global: o superadmin cria e edita (a RLS confere). Nada se apaga: desativa-se
GRANT INSERT (chave, ordem, titulo, descricao, ativo) ON public.anamnese_blocos TO authenticated;
GRANT UPDATE (ordem, titulo, descricao, ativo) ON public.anamnese_blocos TO authenticated;
GRANT INSERT (bloco_id, chave, ordem, texto, ajuda, tipo, opcoes, obrigatoria, nicho, ativa) ON public.anamnese_perguntas TO authenticated;
GRANT UPDATE (bloco_id, ordem, texto, ajuda, tipo, opcoes, obrigatoria, nicho, ativa) ON public.anamnese_perguntas TO authenticated;

-- Respostas: só leitura direta; gravar e apagar passa por salvar_resposta() (versão, autor e data
-- vêm do gatilho)

-- Serviços: o negócio cuida dos próprios (nunca muda o negócio dono)
GRANT INSERT (negocio_id, nome, descricao, profissao, conselho, responsavel_tecnico, registro, ordem, ativo) ON public.servicos TO authenticated;
GRANT UPDATE (nome, descricao, profissao, conselho, responsavel_tecnico, registro, ordem, ativo) ON public.servicos TO authenticated;
GRANT DELETE ON public.servicos TO authenticated;

-- Mapas: só leitura (versões nascem por publicar_mapa e nunca mudam)

REVOKE EXECUTE ON FUNCTION
  public.versionar_pergunta(), public.carimbar_resposta(), public.publicar_mapa(UUID, TEXT),
  public.salvar_resposta(UUID, UUID, JSONB)
FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.publicar_mapa(UUID, TEXT), public.salvar_resposta(UUID, UUID, JSONB) TO authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

ALTER TABLE public.anamnese_blocos    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.anamnese_perguntas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.anamnese_respostas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.servicos           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mapas              ENABLE ROW LEVEL SECURITY;

-- Base global: todo usuário logado lê (o painel precisa das perguntas); só o superadmin escreve
CREATE POLICY anamnese_blocos_ler ON public.anamnese_blocos FOR SELECT TO authenticated USING (true);
CREATE POLICY anamnese_blocos_criar ON public.anamnese_blocos FOR INSERT TO authenticated WITH CHECK (public.eh_superadmin());
CREATE POLICY anamnese_blocos_editar ON public.anamnese_blocos FOR UPDATE TO authenticated
  USING (public.eh_superadmin()) WITH CHECK (public.eh_superadmin());

CREATE POLICY anamnese_perguntas_ler ON public.anamnese_perguntas FOR SELECT TO authenticated USING (true);
CREATE POLICY anamnese_perguntas_criar ON public.anamnese_perguntas FOR INSERT TO authenticated WITH CHECK (public.eh_superadmin());
CREATE POLICY anamnese_perguntas_editar ON public.anamnese_perguntas FOR UPDATE TO authenticated
  USING (public.eh_superadmin()) WITH CHECK (public.eh_superadmin());

-- Dados do negócio: membros da conta dona; o superadmin só lê
CREATE POLICY anamnese_respostas_ler ON public.anamnese_respostas FOR SELECT TO authenticated
  USING (public.acessa_negocio(negocio_id) OR public.eh_superadmin());

CREATE POLICY servicos_ler ON public.servicos FOR SELECT TO authenticated
  USING (public.acessa_negocio(negocio_id) OR public.eh_superadmin());
CREATE POLICY servicos_criar ON public.servicos FOR INSERT TO authenticated
  WITH CHECK (public.acessa_negocio(negocio_id));
CREATE POLICY servicos_editar ON public.servicos FOR UPDATE TO authenticated
  USING (public.acessa_negocio(negocio_id)) WITH CHECK (public.acessa_negocio(negocio_id));
CREATE POLICY servicos_apagar ON public.servicos FOR DELETE TO authenticated
  USING (public.acessa_negocio(negocio_id));

CREATE POLICY mapas_ler ON public.mapas FOR SELECT TO authenticated
  USING (public.acessa_negocio(negocio_id) OR public.eh_superadmin());
