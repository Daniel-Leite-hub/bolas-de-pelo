# Módulo 05 — Design das Missões Secundárias (`v1.0.0`)

- **Núcleo:** B · Narrativa & Mundo Vivo
- **Status:** `PLANEJAMENTO` *(incluído oficialmente na `v1.0.0` — formato enxuto de "Causos do Bairro" integrados ao Mapa-Múndi)*
- **Versão Alvo:** `v1.0.0`
- **Depende de:** `01-sistema-batalha.md`, `03-design-minigames.md`, `04-historia-missao-principal.md`
- **Alimenta:** `06-npcs-retratos-dialogos.md`, `08-mapa-mundi.md`, `13-ui-ux-menus-design-system.md`, `15-governanca-poo-escopo-qa.md`
- **Código Alvo:** `src/domain/quests/*` *(ex.: `MissaoSecundaria`, `GerenciadorMissoes`, zero DOM)* + integração em `ModoCampanhaCidade` / `GerenciadorJogo` / `PersistenciaService`

---

## 1. Diretrizes de Escopo & POO para `v1.0.0`

Para dar vida de RPG clássico ao bairro sem diluir o ritmo rápido do jogo:
- **Quantidade ideal na `v1.0.0`:** **4 a 5 Missões Secundárias** (*Causos do Quarteirão*), 1 por território do mapa (`rua_das_casas`, `area_gramada`, `terreno_baldio`, `pequeno_corrego`, `quintal_do_cachorro`), desbloqueadas em escada durante o estado **`exploracao_bairro`** (contrato fechado em `04-historia-missao-principal.md`)!
  - Venceu Ato I → libera ganchos da `rua_das_casas`; Ato II → `area_gramada`; Ato III → `terreno_baldio` *(incluindo arco pós-redenção de `npc_sombra_veludo`, gato laranja edgy)*; Ato IV → `pequeno_corrego` e preparativos finais pré-Ato V no `quintal_do_cachorro`.
- **Variedade sem inflar o código:** cada side quest combina elementos que o jogo já tem ou terá na `v1.0.0`:
  - Encontros de diálogo/escolha com NPC (`06`, protagonista silencioso estilo DQ3),
  - Um **Minigame (`03`)**,
  - Uma condição tática de batalha (ex.: vencer sem perder aliados, usar Elemento de Cenário, vencer à Noite), ou
  - Um mini-chefe opcional do bairro.
- **Recompensas que importam:** desbloqueiam Relíquias extras ou bônus de campanha, títulos/medalhas no Ranking e a **fala bônus no Epílogo** (vizinhos felinos aparecendo no portão farejando o cheiro do **macarrão com sardinha** — contrato `04`/`11`)!
- **POO limpa:** classe `MissaoSecundaria` (com objetivos polimórficos `ObjetivoMissao`, estados `bloqueada | disponivel | ativa | concluida` e validação encapsulada) coberta por testes unitários.

---

## 2. Sementes de Causos do Bairro (para curar no Chat Focado)

| Candidato (`missaoSecundariaId`) | Terreno / Ato | NPC Envolvido | Gancho Narrativo (Felino × Humano) | Tipo de Desafio |
| :--- | :--- | :--- | :--- | :--- |
| `side_rua_tigela_dourada` | `rua_das_casas` (Ato I+) | `npc_dona_lurdes` | Achar os sachês caídos na rua desviando das buzinas. | Minigame (`03`) + Diálogo |
| `side_grama_varal_proibido` | `area_gramada` (Ato II+) | Gato errante do muro | Recuperar a carne do varal antes do pôr do sol. | Minigame (`03`) ou batalha com objetivo tático |
| `side_baldio_honra_rival` | `terreno_baldio` (Ato III+) | `npc_sombra_veludo` | Revanche honrosa / pedido secreto do Rival Sombrio após ser derrotado. | Mini-duelo opcional ou condição de batalha |
| `side_corrego_pesca_lendaria` | `pequeno_corrego` (Ato IV+) | Velho pescador felino | Pescar a Sardinha Prateada sem molhar as patas de noite. | Minigame (`03`) + Recompensa de Relíquia |
| `side_quintal_osso_cerbero` | `quintal_do_cachorro` (Ato IV–V) | `npc_rex` | Acalmar Rex com um petisco secreto para enfraquecer/modificar um detalhe antes ou fora do Ato V (ou desbloquear título!). | Exploração/Diálogo + Recompensa cômica |

---

## 3. Contratos Que Este Módulo Consome e Produz

- **Consome:** IDs de terrenos (`01`), atos da Campanha (`04`), IDs de minigames (`03`), IDs de relíquias (`01`).
- **Produz:**
  - Catálogo fechado das Missões Secundárias da `v1.0.0` (ID `side_*`, pré-requisito de Ato/Período, objetivo verificável em código, recompensa exata).
  - Lista de NPCs secundários e falas necessárias (entregue ao Módulo `06`).
  - Ícones/estados de pin no Mapa-Múndi (`08`: `!` disponível, `?` pronta para entregar, `✓` concluída) e registro no Diário de Missões (`13`).

---

## 4. Decisões Pendentes para Chat Focado

- [ ] Fechar exatamente **quais 4 ou 5 missões secundárias** entram na `v1.0.0`.
- [ ] Definir como elas são aceitas e concluídas no Mapa-Múndi (`08`): clique direto no pin de NPC com ícone `!` dourado?
- [ ] Definir se missões secundárias também podem ser concluídas em modos fora da campanha (ou se pertencem ao hub de Campanha/Bairro persistido no `localStorage`).
- [ ] Garantir que **nenhuma recompensa quebre o balanceamento** da batalha final contra Don Bigode (`11`).

---

## 5. Critério de Pronto (DoD)

- [ ] Ficha completa de cada `side_*` (ID, terreno, ato, NPC, objetivo em POO, recompensa, texto Felino e Humano).
- [ ] IDs sincronizados com `00-INDICE-MESTRE.md`, `06-npcs-retratos-dialogos.md` e `08-mapa-mundi.md`.
