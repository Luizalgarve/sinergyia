# Sinergyia

Ferramenta de criativos: diagnostica o negócio e o mercado antes de escrever e entrega criativos por nível de consciência (C1, C2, C3), fugindo dos ângulos saturados do nicho. Especificação em `ESPECIFICACAO_MVP.md`; situação e próximos passos em `PROXIMOS_PASSOS.md`.

## Estrutura

| Pasta | O que tem |
|---|---|
| `web/` | Painel: React, Vite, TypeScript, Tailwind |
| `server/` | API: Node, Express, TypeScript (Render) |
| `supabase/migrations/` | Banco: tabelas, funções e regras de isolamento (RLS), em ordem |
| `base-conhecimento/` | Método, nichos e mapas (a "inteligência" do gerador) |
| `referencias/` | Fichas de referências de anúncios de qualquer nicho |
| `testes/` | Grades de criativos geradas à mão para validar a qualidade |

Mesma estrutura do 7converte (workspaces `web` e `server`). A diferença: o banco fica em `supabase/migrations`, o padrão do Supabase CLI, para rodar o Supabase local.

## Rodar na máquina (primeira vez)

1. **Pré-requisitos:** Node 22 ou mais novo, Git, [Docker Desktop](https://www.docker.com/products/docker-desktop/) (no Windows, com WSL2) e o [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started).
2. **Código:**
   ```
   git clone https://github.com/Luizalgarve/sinergyia.git
   cd sinergyia
   npm install
   ```
3. **Supabase local** (com o Docker Desktop aberto):
   ```
   supabase init        (só na primeira vez: cria o supabase/config.toml; não mexe nas migrações)
   supabase start       (sobe banco, login e arquivos; aplica as migrações)
   ```
   No fim, o comando mostra a **API URL**, a **anon key** e a **service_role key**.
4. **Variáveis de ambiente:** copie `server/.env.example` para `server/.env` e `web/.env.example` para `web/.env.local`, e preencha com os valores do passo 3. A service_role key vai **só** no `server/.env`. Para o gerador, crie uma chave em [console.anthropic.com](https://console.anthropic.com) e ponha em `ANTHROPIC_API_KEY` no `server/.env` (cada geração custa, em média, de US$ 0,30 a 0,50).
5. **Rodar:** `npm run dev` (painel em http://localhost:5173, API em http://localhost:3333).

Para recriar o banco do zero (apaga os dados locais e reaplica as migrações): `supabase db reset`.

Para testar com dados reais: `npm run importar-awake -- <email> <senha>` preenche a anamnese da Awake (de `testes/anamnese-awake.json`) e publica o mapa. Se o usuário não existir no Supabase local, o script cria. Depois, é só entrar no painel com o mesmo e-mail.

## Testes

| Comando | O que confere | Precisa de |
|---|---|---|
| `npm run testar-rls` | Isolamento no banco (RLS, permissões e funções) das etapas 1 e 2, simulando o Supabase num Postgres dentro do Node, e confere o arquivo de teste da Awake: 121 verificações (etapas 1 a 3) | Nada (sem Docker) |
| `npm run testar-gerador` | Prompt, composição da grade, checagem automática e custo do gerador, com o mapa real da Awake, **sem chamar a IA** (custo zero). Com `-- --salvar`, grava os prompts em `testes/saida/` para leitura | Nada (sem Docker) |
| `npm run testar-isolamento` | O mesmo com login de verdade e pela API | Supabase local rodando e `server/.env` preenchido |
| `npm run typecheck` | Tipos do painel e da API | Nada |

Toda migração nova precisa passar no `testar-rls` antes de ir para o Git.

## Regras do banco

- Toda tabela de dados de um negócio tem `negocio_id` e RLS com `public.acessa_negocio(negocio_id)`.
- Sem login (anon), nenhuma tabela é acessível.
- Contas e membros só nascem pela função `criar_conta()`.
- As permissões de UPDATE são dadas por coluna: o usuário nunca muda dono, conta ou papel.
- O superadmin lê os dados dos clientes, mas não os altera pelo painel. Ele escreve só na base global (blocos e perguntas da anamnese).
- Respostas e versões do mapa só são gravadas pelas funções `salvar_resposta()` e `publicar_mapa()`.
- Gerações só nascem por `iniciar_geracao()` (acesso, mapa publicado, uma por vez, até 20 por dia). Criativos e custo de IA só são gravados pela API; o cliente muda apenas a situação do criativo. O custo (`uso_ia`) só o superadmin vê.

Observação: sem o `web/.env.local`, o `npm run build` do painel gera um pacote quase vazio (o Vite descarta o código depois da checagem das chaves do Supabase). Para o build valer, as variáveis precisam estar definidas.
