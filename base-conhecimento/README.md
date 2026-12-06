# Base de conhecimento

Etapa 0 do MVP (ver `../ESPECIFICACAO_MVP.md`, seção 5.7).

São as regras que a IA recebe em toda geração, organizadas em camadas:

| Arquivo | Escopo | Quem edita |
|---|---|---|
| `metodo.md` | Vale para qualquer negócio: diagnóstico, grade C1 a C3, formatos, oferta, marca, diversidade, provas, métricas, guia Turbinar, conformidade geral | Superadmin |
| `nichos/escola-idiomas.md` | Escola e curso de idiomas: perfis típicos, objeções, ângulos e formatos saturados, oportunidades, cuidados | Superadmin |
| `nichos/odonto-estetica.md` | (pendente) Depende de saber quais profissionais atuam na clínica piloto e de levantar as regras dos conselhos nas fontes oficiais | Superadmin |
| `mapas/awake.md` | Mapa de um negócio real (Awake), usado como primeiro teste. No produto, os mapas ficam no banco, não aqui | O próprio negócio |

## Convenções

- Cada regra tem um código (ex.: `M-DIAG-03`, `N-IDI-05`). O cartão do criativo cita os códigos das regras que aplicou, e os alertas de conformidade citam a regra violada.
- **Regra** = o que a IA deve fazer ou evitar. **Por quê** = o motivo, para a IA saber aplicar em casos que a regra não previu.
- Fontes: material do curso Andromeda (C1, C2, C3), "Treinamento Método Áureo", Eugene Schwartz (*Breakthrough Advertising*), CDC (Lei 8.078/1990), Código do CONAR e o brainstorm de 05/12/2026.
- Ao mudar uma regra, aumente a versão no topo do arquivo. Cada geração registra a versão da base que usou.
