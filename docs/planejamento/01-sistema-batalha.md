# Módulo 01 — Sistema de Batalha & Balanceamento

- **Núcleo:** A · Sistemas & Gameplay
- **Status:** `CONGELADO_BASELINE` *(95% implementado e coberto por 39 testes Vitest)*
- **Versão Alvo:** `v1.0.0`
- **Depende de:** — *(raiz do sistema)*
- **Alimenta:** Todos os demais módulos (`02`–`15`)
- **Código Vinculado:** `src/domain/entities/*`, `src/domain/effects/*`, `src/domain/battle/Esquadrao.ts`, `src/domain/territories/*`, `src/domain/perspective/CicloDiaNoite.ts`, `src/domain/items/PetiscoReliquia.ts`, `src/domain/ai/*`, `src/domain/modes/ModoBatalha.ts`

---

## 1. O Que Já Existe Hoje (Baseline Implementado)

- **Ritmo Sakurai calibrado:** `3–5` turnos (1v1), `4–6` rodadas (4v4), `6–8` rodadas (Chefe); Vida base `55–95 HP`, Defesa linear (`defesa × 0,35`), **Hora da Ração** (`+25%` dano cumulativo por rodada a partir da rodada 6 no 1v1 ou 8 em equipe).
- **Economia de Pontos de Garra (`0–5` ou `0–6`):**
  - `Atacar` (`+1 pt`), `Afiar Garras` (`+2 pts` + `Pelo Blindado`), `Cochilo da Tarde` (`+3 pts`, guarda aberta), `Habilidade Especial` (`2–3 pts`), `Explorar Cenário`, `Reposicionar` (`1 pt`, não consome turno; `0 pt` no 1º uso com `Manual de Parkour do Telhado`).
- **Formação 2×2 (`Esquadrao`):** até 2 `Infantaria` + 2 `Retaguarda`. Cobertura protege Retaguarda de ataques `corpo_a_corpo`, mas não de `distancia` ou `furtivo`.
- **6 Raças × 6 Jobs → 13 Combinações Blindadas (ADR-015):** validação rígida no construtor de `Gato` lançando `CombinacaoRacaClasseError` nas 23 combinações proibidas.
- **4 Efeitos de Status Polimórficos (`EfeitoStatus`):**
  - `Arranhado` (`SangramentoEffect`): `10` dano direto/turno (ignora defesa/escudo; `+25%` em Sphynx).
  - `Adoentado` (`DoenteEffect`): `-20%` ataque, `-40%` cura recebida, `+15%` dano sofrido.
  - `Arrepiado` (`FuriaEffect`): `+30%` ataque por 2 turnos (`+35%` por 4 turnos em Don Bigode Fase 2).
  - `Pelo Blindado` (`EscudoPeloEffect`): `-35%` dano direto recebido.
- **Sistema de Perspectiva do Bairro:**
  - `CicloDiaNoite`: alterna `dia ↔ noite` a cada **2 rodadas**.
  - `Inversão de Flanco 180°`: `NinjaDoTelhado` e `GatoChefe` (Fase 2) trocam `Infantaria ↔ Retaguarda` (bloqueado pelo *Peso Pesado* do Maine Coon).
  - `LentePercepcao` (`felina ↔ humana`): `obterPainelLenteHumana()` expõe intenções da IA no PvE, ameaças públicas no PvP, radar de terreno/Chrono e cargas dos elementos.
- **Pulo em Bando:** ataque de apoio automático (`35%` do ataque, `50%` com `Manual de Parkour do Telhado`, `1x` por aliado/rodada) do parceiro vivo na mesma fileira após Crítico ou Especial ofensivo.
- **3 Estratégias de IA:** `IAAgressiva`, `IATatica`, `IASuporte`.

---

## 2. Contratos Que Este Módulo Fornece e Recebe

- **Fornece:** todos os tipos de `src/domain/types/CombateTypes.ts`, classes de `Gato`, `Esquadrao`, `TerrenoCidade`, `PetiscoReliquia` e `ModoBatalha`.
- **Pode receber (extensões cirúrgicas aprovadas pelos módulos `03`, `05`, `10` e `11`):**
  - **Extensão POO cirúrgica aprovada no Módulo `10` (zero alteração numérica / zero DOM):** nova classe pura `CatalogoCombos` em `src/domain/battle/CatalogoCombos.ts` (lookup simétrico dos 6 Combos Duplos Nomeados + textos bilíngues) e 5 campos opcionais retrocompatíveis em `EventoCombate` (`iniciadorComboId?: number`, `comboId?: CodigoComboDuplo`, `comboNome?: string`, `absorvidoPorTampa?: boolean`, `quebrouEscudo?: boolean`), mantendo intactos os fatores `35%`/`50%` de *Pulo em Bando* e todos os `39+` testes Vitest.
  - Recompensas leves vindas de **Minigames (`03`)** e **Missões Secundárias (`05`)** usando **slot único `bonusPreLutaAtivo`** (sem criar novas `PetiscoReliquia`!) + flag opcional cirúrgica `treguaChronoAtiva` *(ex-`treguaRexAtiva`, sincronizada com `npc_chrono` do Módulo `06`)* em `QuintalDoCachorro` (protegendo apenas a Infantaria aliada via `idsAliadosProtegidos` no 1º latido de Dia da Rodada 2; default `false`, zero impacto no Desafio 5).
  - Extensões POO cirúrgicas aprovadas no **Módulo VIP `11`** em `GatoChefe.ts` (zero alteração nos números congelados `165 HP`, `3 pts`, `1.25×` / `1.55×`): `public override get spriteVarianteId(): string` (`"don-bigode-fase2"` na Fase 2, `"don-bigode"` na Fase 1 — zero `instanceof` na UI) e getter `especialPronto` (`pontosHabilidade >= custoPontosEspecial`) + alerta de Telegraphing *Carga do Rei* em `PainelLenteHumana`.
  - Ajustes finos numéricos (playtest de curva de dano nos 5 Atos e 5 Desafios).

---

## 3. Decisões Pendentes para Chat Focado (Opcional / Ajuste Fino)

- [x] Definir se **Combos entre Personagens (`10`)** terão efeito mecânico extra — **fechado em `10`: 100% visuais/narrativos** (zero alteração nos multiplicadores congelados de *Pulo em Bando* `35%`/`50%`, usando apenas `CatalogoCombos` POO + metadados opcionais em `EventoCombate` + finisher visual `combo_final_quarteirao` na UI).
- [x] Validar quantas novas `PetiscoReliquia` (se houver) serão desbloqueáveis exclusivamente por **Missões Secundárias (`05`)** ou **Minigames (`03`)** — **fechado em `03` e `05`: ZERO novas Relíquias** (as 6 `PetiscoReliquia` congeladas permanecem intactas; recompensas usam o slot único `bonusPreLutaAtivo` + Títulos + Cura Total).
- [ ] Rodar bateria de simulações automatizadas (IA vs IA) dos 5 Atos e 5 Desafios para confirmar taxa de vitória e duração em rodadas.

---

## 4. Critério de Pronto (DoD)

- [ ] Nenhum contrato existente quebrado (todos os 39+ testes Vitest verdes).
- [ ] Qualquer nova mecânica de combo ou recompensa registrada como ADR em `docs/decisoes-tecnicas.md` e refletida em `00-INDICE-MESTRE.md`.
