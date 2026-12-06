// Formato da resposta da IA (saída estruturada). Espelha o cartão da especificação (seção 5.4) e o
// cartão feito à mão em testes/grade-01B-awake.md. Todos os campos são obrigatórios: quando não se
// aplicam, a IA devolve texto vazio ou lista vazia (o esquema estrito não aceita campo opcional
// sem complicar a validação).
import { z } from 'zod'

export const NIVEIS = ['C1', 'C2', 'C3'] as const
export const PECAS = ['reels', 'estatico', 'carrossel', 'stories'] as const

const Cena = z.object({
  tempo: z.string().describe('Ex.: "0–3 s"'),
  imagem: z.string().describe('O que aparece na tela'),
  fala: z.string().describe('Texto falado ou locução; vazio se não houver'),
  texto_tela: z.string().describe('Texto escrito na tela; vazio se não houver'),
})

export const CriativoSchema = z.object({
  nivel: z.enum(NIVEIS),
  papel: z
    .string()
    .describe('Papel na grade: "fura-fila", "dor e sintoma", "quebra de padrão", "prova", "objeção", "urgência", "pontual"...'),
  formato: z.string().describe('Formato do método (M-C1, M-C2, M-C3): lista, como fazer, por que, dueto, demonstrativo, comparativo...'),
  perfil: z.string().describe('Perfil de público do mapa a quem o criativo fala'),
  angulo: z.string().describe('O ângulo em uma frase curta (é o que o anti-repetição compara)'),
  motivo: z.string().describe('Por que este nível, este perfil e este ângulo, com o código da regra (ex.: M-C1-03a)'),
  cliche_evitado: z.string().describe('Qual clichê ou promessa saturada do nicho este criativo evita'),
  teste_da_bolha: z
    .object({
      outro_poderia_postar: z.boolean().describe('Um concorrente poderia postar trocando só o logo?'),
      tema_e_o_produto: z.boolean().describe('O assunto é o próprio produto ou serviço?'),
      salvaria_ou_compartilharia: z.boolean().describe('A pessoa salvaria ou mandaria para alguém sem querer comprar?'),
      explicacao: z.string(),
    })
    .describe('M-C1-03a. Obrigatório responder com honestidade em todo criativo; decisivo no C1'),
  eixos: z
    .object({
      emocao: z.string().describe('Emoção ou gatilho principal'),
      linguagem_visual: z.string().describe('Locução, só imagem, encenação, fala para a câmera, tela dividida, texto na tela...'),
      quem_aparece: z.string().describe('Dono, cliente, equipe, só imagem...'),
      tom: z.string().describe('Sério, leve, provocativo, emotivo...'),
    })
    .describe('Eixos de diversidade (M-DIV-01 e M-DIV-04)'),
  peca: z.enum(PECAS),
  headlines: z.array(z.string()).describe('3 versões da headline dos 3 primeiros segundos, a recomendada primeiro'),
  lettering: z.string().describe('Texto fixo na tela ou título da capa'),
  roteiro: z.array(Cena).describe('Cenas do vídeo, em ordem. Lista vazia se a peça for estática'),
  layout_estatico: z.string().describe('Layout do estático ou dos cards do carrossel. Vazio se for vídeo'),
  legenda: z.string().describe('Legenda completa. No fura-fila, "siga" na primeira linha'),
  chamada_para_acao: z.string(),
  servicos: z.array(z.string()).describe('Nomes EXATOS dos serviços do mapa que o criativo anuncia ou cita. Lista vazia se nenhum'),
  referencia_usada: z.string().describe('Link da referência cuja ideia central foi adaptada, e o que foi adaptado. Vazio se nenhuma'),
  lacunas: z
    .array(z.string())
    .describe('Dados reais que faltam, no formato [CASO REAL: ...], [DADO: ...], [FOTO AUTORIZADA: ...]. Nunca invente o dado'),
  fontes_a_conferir: z
    .array(z.object({ afirmacao: z.string(), fonte_sugerida: z.string() }))
    .describe('Toda afirmação científica, estatística ou histórica do roteiro, com a fonte que a sustentaria. Tudo aqui será conferido por uma pessoa'),
  conformidade: z
    .array(z.object({ regra: z.string(), observacao: z.string() }))
    .describe('Sua própria checagem: regras de M-CONF e do nicho que se aplicam a este criativo e como foram cumpridas'),
  producao: z.string().describe('Quem grava, onde e com que recurso'),
  turbinar: z.string().describe('Só no modo Orgânico + Turbinar e só nos fura-filas: público e verba sugeridos (guia M-TURB). Vazio nos demais'),
})

export const GradeSchema = z.object({
  diagnostico: z
    .string()
    .describe('Até 6 frases: o que o mapa diz do momento do negócio, o nível de sofisticação do mercado e o que esta grade evita'),
  criativos: z.array(CriativoSchema),
})

export type Criativo = z.infer<typeof CriativoSchema>
export type Grade = z.infer<typeof GradeSchema>
