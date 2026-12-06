-- Etapa 1 (núcleo): perfis, contas, membros e negócios, com isolamento por conta (RLS).
--
-- Modelo: conta → negócios. Cada usuário é membro de uma ou mais contas; tudo o que pertence a um
-- negócio só é visto e alterado por membros da conta dona dele. No MVP, cada conta tem 1 negócio e
-- 1 membro (o empresário), mas a estrutura já suporta o gestor de tráfego da fase 2.
--
-- Regras gerais:
--   • anon (sem login) não acessa nenhuma tabela;
--   • contas e membros só são criados pela função criar_conta() (nunca por INSERT direto);
--   • ninguém muda a conta dona de um negócio nem se promove a superadmin (permissão por coluna);
--   • o superadmin (dono da plataforma) só LÊ pelo painel; ações dele passam pela API.
--
-- Funções SECURITY DEFINER usam search_path vazio e nomes qualificados (evita sequestro de nomes).

-- ---------------------------------------------------------------------------
-- Tabelas
-- ---------------------------------------------------------------------------

CREATE TABLE public.perfis (
  id            UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  nome          TEXT CHECK (nome IS NULL OR char_length(nome) <= 120),
  eh_superadmin BOOLEAN NOT NULL DEFAULT false,
  criado_em     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.contas (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome          TEXT NOT NULL CHECK (char_length(btrim(nome)) BETWEEN 1 AND 120),
  criado_por    UUID REFERENCES auth.users (id) ON DELETE SET NULL,
  criado_em     TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.membros (
  conta_id   UUID NOT NULL REFERENCES public.contas (id) ON DELETE CASCADE,
  usuario_id UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  -- MVP: só 'admin' (o empresário). Fase 2: papéis do gestor e da equipe
  papel      TEXT NOT NULL DEFAULT 'admin' CHECK (papel IN ('admin')),
  criado_em  TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (conta_id, usuario_id)
);
CREATE INDEX membros_usuario_idx ON public.membros (usuario_id);

CREATE TABLE public.negocios (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conta_id      UUID NOT NULL REFERENCES public.contas (id) ON DELETE CASCADE,
  nome          TEXT NOT NULL CHECK (char_length(btrim(nome)) BETWEEN 1 AND 120),
  -- Nicho da base de conhecimento (ex.: 'escola-idiomas', 'odonto-estetica')
  nicho         TEXT CHECK (nicho IS NULL OR nicho ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  cidade        TEXT CHECK (cidade IS NULL OR char_length(cidade) <= 120),
  modo_operacao TEXT NOT NULL DEFAULT 'organico_turbinar'
                CHECK (modo_operacao IN ('organico', 'organico_turbinar', 'gerenciador')),
  criado_em     TIMESTAMPTZ NOT NULL DEFAULT now(),
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX negocios_conta_idx ON public.negocios (conta_id);

-- ---------------------------------------------------------------------------
-- Funções de acesso (usadas pela RLS desta e das próximas tabelas)
-- ---------------------------------------------------------------------------

-- Dono da plataforma: lê tudo e edita a base de conhecimento
CREATE FUNCTION public.eh_superadmin()
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM public.perfis WHERE id = auth.uid() AND eh_superadmin);
$$;

-- O usuário logado é membro da conta?
CREATE FUNCTION public.eh_membro(p_conta UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.membros WHERE conta_id = p_conta AND usuario_id = auth.uid()
  );
$$;

-- O usuário logado pode acessar o negócio? (membro da conta dona). Base da RLS de todas as
-- tabelas com negocio_id das próximas etapas (mapas, criativos, referências...)
CREATE FUNCTION public.acessa_negocio(p_negocio UUID)
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.negocios n
    JOIN public.membros m ON m.conta_id = n.conta_id
    WHERE n.id = p_negocio AND m.usuario_id = auth.uid()
  );
$$;

-- ---------------------------------------------------------------------------
-- Criação de conta (o único caminho para criar conta e membro)
-- ---------------------------------------------------------------------------

-- Cria a conta do usuário logado, com ele como admin, e o primeiro negócio. Devolve o id do negócio.
-- MVP: 1 conta por usuário (a fase 2, do gestor, vai relaxar esta regra).
CREATE FUNCTION public.criar_conta(
  p_nome_conta   TEXT,
  p_nome_negocio TEXT,
  p_nicho        TEXT DEFAULT NULL,
  p_cidade       TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_usuario UUID := auth.uid();
  v_conta   UUID;
  v_negocio UUID;
BEGIN
  IF v_usuario IS NULL THEN
    RAISE EXCEPTION 'É preciso estar logado para criar uma conta.' USING ERRCODE = '42501';
  END IF;
  IF EXISTS (SELECT 1 FROM public.membros WHERE usuario_id = v_usuario) THEN
    RAISE EXCEPTION 'Este usuário já tem uma conta.' USING ERRCODE = '23505';
  END IF;

  INSERT INTO public.contas (nome, criado_por)
  VALUES (btrim(p_nome_conta), v_usuario)
  RETURNING id INTO v_conta;

  INSERT INTO public.membros (conta_id, usuario_id, papel)
  VALUES (v_conta, v_usuario, 'admin');

  INSERT INTO public.negocios (conta_id, nome, nicho, cidade)
  VALUES (v_conta, btrim(p_nome_negocio), NULLIF(btrim(p_nicho), ''), NULLIF(btrim(p_cidade), ''))
  RETURNING id INTO v_negocio;

  RETURN v_negocio;
END;
$$;

-- ---------------------------------------------------------------------------
-- Gatilhos
-- ---------------------------------------------------------------------------

-- Todo usuário novo do Supabase Auth ganha um perfil (nunca superadmin)
CREATE FUNCTION public.criar_perfil_do_usuario()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.perfis (id, nome)
  VALUES (NEW.id, NULLIF(left(btrim(NEW.raw_user_meta_data ->> 'nome'), 120), ''));
  RETURN NEW;
END;
$$;

CREATE TRIGGER criar_perfil_ao_cadastrar
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.criar_perfil_do_usuario();

CREATE FUNCTION public.marcar_atualizacao()
RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = ''
AS $$
BEGIN
  NEW.atualizado_em := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER contas_atualizado_em BEFORE UPDATE ON public.contas
FOR EACH ROW EXECUTE FUNCTION public.marcar_atualizacao();
CREATE TRIGGER negocios_atualizado_em BEFORE UPDATE ON public.negocios
FOR EACH ROW EXECUTE FUNCTION public.marcar_atualizacao();

-- ---------------------------------------------------------------------------
-- Permissões (o Supabase dá acesso total a anon e authenticated por padrão: começa do zero)
-- ---------------------------------------------------------------------------

REVOKE ALL ON public.perfis, public.contas, public.membros, public.negocios FROM PUBLIC, anon, authenticated;

GRANT SELECT ON public.perfis, public.contas, public.membros, public.negocios TO authenticated;
-- Só as colunas que o usuário pode mudar (nunca eh_superadmin, conta_id, criado_por)
GRANT UPDATE (nome) ON public.perfis TO authenticated;
GRANT UPDATE (nome) ON public.contas TO authenticated;
GRANT UPDATE (nome, nicho, cidade, modo_operacao) ON public.negocios TO authenticated;

REVOKE EXECUTE ON FUNCTION
  public.eh_superadmin(), public.eh_membro(UUID), public.acessa_negocio(UUID),
  public.criar_conta(TEXT, TEXT, TEXT, TEXT), public.criar_perfil_do_usuario(), public.marcar_atualizacao()
FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION
  public.eh_superadmin(), public.eh_membro(UUID), public.acessa_negocio(UUID),
  public.criar_conta(TEXT, TEXT, TEXT, TEXT)
TO authenticated;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

ALTER TABLE public.perfis   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contas   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.membros  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.negocios ENABLE ROW LEVEL SECURITY;

CREATE POLICY perfis_ler ON public.perfis FOR SELECT TO authenticated
  USING (id = auth.uid() OR public.eh_superadmin());
CREATE POLICY perfis_editar ON public.perfis FOR UPDATE TO authenticated
  USING (id = auth.uid()) WITH CHECK (id = auth.uid());

CREATE POLICY contas_ler ON public.contas FOR SELECT TO authenticated
  USING (public.eh_membro(id) OR public.eh_superadmin());
CREATE POLICY contas_editar ON public.contas FOR UPDATE TO authenticated
  USING (public.eh_membro(id)) WITH CHECK (public.eh_membro(id));

CREATE POLICY membros_ler ON public.membros FOR SELECT TO authenticated
  USING (public.eh_membro(conta_id) OR public.eh_superadmin());

CREATE POLICY negocios_ler ON public.negocios FOR SELECT TO authenticated
  USING (public.eh_membro(conta_id) OR public.eh_superadmin());
CREATE POLICY negocios_editar ON public.negocios FOR UPDATE TO authenticated
  USING (public.eh_membro(conta_id)) WITH CHECK (public.eh_membro(conta_id));
