-- Etapa 3: gerador de criativos
--
-- referencias  fichas de referências em texto (link + ideia central), de qualquer nicho. O
--              negócio cuida das próprias.
-- geracoes     cada pedido ao gerador: versão do mapa usada, tipo, pedido, situação e custo.
--              Nasce só por iniciar_geracao(); a API conclui (service_role).
-- criativos    os cartões de uma geração. Só a API grava; o negócio muda apenas a situação
--              (ideia → aprovado → produzido → no ar → encerrado, ou descartado).
-- uso_ia       cada chamada de IA, com tokens e custo estimado. Só a API grava; só o superadmin lê
--              (é a base do preço).
--
-- Mesmas regras das etapas 1 e 2: anon não acessa nada; dados de negócio só com acessa_negocio();
-- o superadmin lê tudo e não altera dados de clientes.

-- ---------------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------------

CREATE TABLE public.referencias (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  negocio_id    UUID NOT NULL REFERENCES public.negocios (id) ON DELETE CASCADE,
  link          TEXT NOT NULL CHECK (link ~* '^https?://' AND char_length(link) <= 2000),
  plataforma    TEXT NOT NULL DEFAULT 'outra'
                CHECK (plataforma IN ('instagram', 'tiktok', 'youtube', 'biblioteca_anuncios', 'outra')),
  -- De onde veio a referência (qualquer nicho: é o caminho para sair da bolha)
  nicho_origem  TEXT CHECK (nicho_origem IS NULL OR char_length(nicho_origem) <= 120),
  -- Ficha: gancho, formato, ideia_central, por_que_funcionou, emocao, numeros_visiveis
  ficha         JSONB NOT NULL DEFAULT '{}'::jsonb
                CHECK (jsonb_typeof(ficha) = 'object' AND octet_length(ficha::text) <= 20000),
  -- manual (etapa 3) ou analise (etapa 5, vídeo)
  origem_ficha  TEXT NOT NULL DEFAULT 'manual' CHECK (origem_ficha IN ('manual', 'analise')),
  observacao    TEXT CHECK (observacao IS NULL OR char_length(observacao) <= 2000),
  ativa         BOOLEAN NOT NULL DEFAULT true,
  criado_por    UUID REFERENCES auth.users (id) ON DELETE SET NULL DEFAULT auth.uid(),
  criado_em     TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX referencias_negocio_idx ON public.referencias (negocio_id, criado_em DESC);

CREATE TABLE public.geracoes (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  negocio_id    UUID NOT NULL REFERENCES public.negocios (id) ON DELETE CASCADE,
  mapa_id       UUID NOT NULL REFERENCES public.mapas (id) ON DELETE RESTRICT,
  mapa_versao   INTEGER NOT NULL,
  -- ciclo (conforme o modo), fura_filas (só C1) ou pontual (pedido livre, 1 a 3 criativos)
  tipo          TEXT NOT NULL CHECK (tipo IN ('ciclo', 'fura_filas', 'pontual')),
  modo_operacao TEXT NOT NULL,
  -- perfis (texto), referencias (ids), texto (pedido livre), quantidade (pontual)
  pedido        JSONB NOT NULL DEFAULT '{}'::jsonb
                CHECK (jsonb_typeof(pedido) = 'object' AND octet_length(pedido::text) <= 10000),
  situacao      TEXT NOT NULL DEFAULT 'processando' CHECK (situacao IN ('processando', 'concluida', 'falhou')),
  -- Alertas da geração como um todo (ex.: faltou um nível na grade)
  alertas       JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(alertas) = 'array'),
  erro          TEXT CHECK (erro IS NULL OR char_length(erro) <= 2000),
  modelo        TEXT,
  custo_estimado_usd NUMERIC(12, 6),
  criado_por    UUID REFERENCES auth.users (id) ON DELETE SET NULL,
  criado_em     TIMESTAMPTZ NOT NULL DEFAULT now(),
  concluido_em  TIMESTAMPTZ
);
CREATE INDEX geracoes_negocio_idx ON public.geracoes (negocio_id, criado_em DESC);
-- Uma geração por vez em cada negócio (evita custo em dobro com cliques repetidos)
CREATE UNIQUE INDEX geracoes_uma_por_vez ON public.geracoes (negocio_id) WHERE situacao = 'processando';

CREATE TABLE public.criativos (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  geracao_id    UUID NOT NULL REFERENCES public.geracoes (id) ON DELETE CASCADE,
  negocio_id    UUID NOT NULL REFERENCES public.negocios (id) ON DELETE CASCADE,
  ordem         INTEGER NOT NULL,
  nivel         TEXT NOT NULL CHECK (nivel IN ('C1', 'C2', 'C3')),
  formato       TEXT NOT NULL,
  perfil        TEXT NOT NULL,
  angulo        TEXT NOT NULL,
  -- O cartão inteiro (headline, lettering, roteiro, legenda, lacunas, fontes, produção...)
  conteudo      JSONB NOT NULL CHECK (jsonb_typeof(conteudo) = 'object'),
  -- Alertas da checagem automática: [{codigo, regra, trecho, gravidade}]
  alertas       JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(alertas) = 'array'),
  situacao      TEXT NOT NULL DEFAULT 'ideia'
                CHECK (situacao IN ('ideia', 'aprovado', 'produzido', 'no_ar', 'encerrado', 'descartado')),
  criado_em     TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (geracao_id, ordem)
);
CREATE INDEX criativos_negocio_idx ON public.criativos (negocio_id, criado_em DESC);

CREATE TABLE public.uso_ia (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  negocio_id           UUID NOT NULL REFERENCES public.negocios (id) ON DELETE CASCADE,
  geracao_id           UUID REFERENCES public.geracoes (id) ON DELETE SET NULL,
  referencia_id        UUID REFERENCES public.referencias (id) ON DELETE SET NULL,
  servico              TEXT NOT NULL,
  modelo               TEXT NOT NULL,
  tokens_entrada       INTEGER NOT NULL DEFAULT 0,
  tokens_cache_escrita INTEGER NOT NULL DEFAULT 0,
  tokens_cache_leitura INTEGER NOT NULL DEFAULT 0,
  tokens_saida         INTEGER NOT NULL DEFAULT 0,
  custo_estimado_usd   NUMERIC(12, 6) NOT NULL DEFAULT 0,
  criado_em            TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX uso_ia_negocio_idx ON public.uso_ia (negocio_id, criado_em DESC);

CREATE TRIGGER referencias_atualizado_em BEFORE UPDATE ON public.referencias
FOR EACH ROW EXECUTE FUNCTION public.marcar_atualizacao();
CREATE TRIGGER criativos_atualizado_em BEFORE UPDATE ON public.criativos
FOR EACH ROW EXECUTE FUNCTION public.marcar_atualizacao();

-- ---------------------------------------------------------------------------
-- Início de uma geração (o único caminho para criar uma)
-- ---------------------------------------------------------------------------

-- Confere o acesso, usa a versão mais recente do mapa, valida o pedido e as referências (só do
-- próprio negócio) e aplica os limites de custo: uma geração por vez e no máximo 20 por dia.
-- Uma geração presa em "processando" há mais de 15 minutos é dada como falha (a API caiu no meio).
-- Devolve o id da geração; a API faz o resto.
CREATE FUNCTION public.iniciar_geracao(p_negocio UUID, p_tipo TEXT, p_pedido JSONB DEFAULT '{}'::jsonb)
RETURNS UUID
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_negocio public.negocios%ROWTYPE;
  v_mapa    public.mapas%ROWTYPE;
  v_refs    UUID[];
  v_id      UUID;
BEGIN
  IF NOT public.acessa_negocio(p_negocio) THEN
    RAISE EXCEPTION 'Negócio não encontrado.' USING ERRCODE = '42501';
  END IF;
  IF p_tipo IS NULL OR p_tipo NOT IN ('ciclo', 'fura_filas', 'pontual') THEN
    RAISE EXCEPTION 'Tipo de geração inválido.' USING ERRCODE = '22023';
  END IF;
  p_pedido := COALESCE(p_pedido, '{}'::jsonb);
  IF jsonb_typeof(p_pedido) <> 'object' THEN
    RAISE EXCEPTION 'Pedido inválido.' USING ERRCODE = '22023';
  END IF;
  IF p_tipo = 'pontual' AND char_length(btrim(COALESCE(p_pedido ->> 'texto', ''))) = 0 THEN
    RAISE EXCEPTION 'Descreva o pedido pontual.' USING ERRCODE = '22023';
  END IF;

  -- Trava o negócio: dois cliques ao mesmo tempo não passam juntos pelos limites
  SELECT * INTO v_negocio FROM public.negocios WHERE id = p_negocio FOR UPDATE;

  SELECT * INTO v_mapa FROM public.mapas WHERE negocio_id = p_negocio ORDER BY versao DESC LIMIT 1;
  IF v_mapa.id IS NULL THEN
    RAISE EXCEPTION 'Publique o mapa do negócio antes de gerar.' USING ERRCODE = '22023';
  END IF;

  -- Referências: só ids válidos e do próprio negócio
  IF p_pedido ? 'referencias' THEN
    IF jsonb_typeof(p_pedido -> 'referencias') <> 'array' OR jsonb_array_length(p_pedido -> 'referencias') > 5 THEN
      RAISE EXCEPTION 'Escolha no máximo 5 referências.' USING ERRCODE = '22023';
    END IF;
    BEGIN
      SELECT COALESCE(array_agg(DISTINCT x::uuid), '{}') INTO v_refs
      FROM jsonb_array_elements_text(p_pedido -> 'referencias') AS x;
    EXCEPTION WHEN invalid_text_representation THEN
      RAISE EXCEPTION 'Referência inválida.' USING ERRCODE = '22023';
    END;
    IF (SELECT count(*) FROM public.referencias r WHERE r.id = ANY (v_refs) AND r.negocio_id = p_negocio AND r.ativa)
       <> cardinality(v_refs) THEN
      RAISE EXCEPTION 'Referência não encontrada.' USING ERRCODE = '22023';
    END IF;
  END IF;

  UPDATE public.geracoes
  SET situacao = 'falhou', erro = 'Tempo esgotado.', concluido_em = now()
  WHERE negocio_id = p_negocio AND situacao = 'processando' AND criado_em < now() - interval '15 minutes';

  IF EXISTS (SELECT 1 FROM public.geracoes WHERE negocio_id = p_negocio AND situacao = 'processando') THEN
    RAISE EXCEPTION 'Já existe uma geração em andamento para este negócio.' USING ERRCODE = '55000';
  END IF;
  IF (SELECT count(*) FROM public.geracoes WHERE negocio_id = p_negocio AND criado_em > now() - interval '1 day') >= 20 THEN
    RAISE EXCEPTION 'Limite de 20 gerações por dia atingido.' USING ERRCODE = '54000';
  END IF;

  INSERT INTO public.geracoes (negocio_id, mapa_id, mapa_versao, tipo, modo_operacao, pedido, criado_por)
  VALUES (p_negocio, v_mapa.id, v_mapa.versao, p_tipo, v_negocio.modo_operacao, p_pedido, auth.uid())
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

-- ---------------------------------------------------------------------------
-- Permissões
-- ---------------------------------------------------------------------------

REVOKE ALL ON public.referencias, public.geracoes, public.criativos, public.uso_ia
FROM PUBLIC, anon, authenticated;

GRANT SELECT ON public.referencias, public.geracoes, public.criativos, public.uso_ia TO authenticated;

-- Referências: o negócio cuida das próprias (nunca muda o negócio dono nem a origem da ficha)
GRANT INSERT (negocio_id, link, plataforma, nicho_origem, ficha, observacao, ativa) ON public.referencias TO authenticated;
GRANT UPDATE (link, plataforma, nicho_origem, ficha, observacao, ativa) ON public.referencias TO authenticated;
GRANT DELETE ON public.referencias TO authenticated;

-- Criativos: só a situação muda pelo painel
GRANT UPDATE (situacao) ON public.criativos TO authenticated;

-- Gerações e uso de IA: só leitura (nascem por iniciar_geracao() e pela API)

REVOKE EXECUTE ON FUNCTION public.iniciar_geracao(UUID, TEXT, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.iniciar_geracao(UUID, TEXT, JSONB) TO authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

ALTER TABLE public.referencias ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.geracoes    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.criativos   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.uso_ia      ENABLE ROW LEVEL SECURITY;

CREATE POLICY referencias_ler ON public.referencias FOR SELECT TO authenticated
  USING (public.acessa_negocio(negocio_id) OR public.eh_superadmin());
CREATE POLICY referencias_criar ON public.referencias FOR INSERT TO authenticated
  WITH CHECK (public.acessa_negocio(negocio_id));
CREATE POLICY referencias_editar ON public.referencias FOR UPDATE TO authenticated
  USING (public.acessa_negocio(negocio_id)) WITH CHECK (public.acessa_negocio(negocio_id));
CREATE POLICY referencias_apagar ON public.referencias FOR DELETE TO authenticated
  USING (public.acessa_negocio(negocio_id));

CREATE POLICY geracoes_ler ON public.geracoes FOR SELECT TO authenticated
  USING (public.acessa_negocio(negocio_id) OR public.eh_superadmin());

CREATE POLICY criativos_ler ON public.criativos FOR SELECT TO authenticated
  USING (public.acessa_negocio(negocio_id) OR public.eh_superadmin());
CREATE POLICY criativos_editar ON public.criativos FOR UPDATE TO authenticated
  USING (public.acessa_negocio(negocio_id)) WITH CHECK (public.acessa_negocio(negocio_id));

-- Custo: só o superadmin vê
CREATE POLICY uso_ia_ler ON public.uso_ia FOR SELECT TO authenticated
  USING (public.eh_superadmin());
