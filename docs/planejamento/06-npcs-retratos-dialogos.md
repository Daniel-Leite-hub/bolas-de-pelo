# Módulo 06 — Design de NPCs, Retratos & Diálogos

- **Núcleo:** B · Narrativa & Mundo Vivo
- **Status:** `PLANEJAMENTO` *(personagens-chave já existem nos diálogos base da Campanha; falta fichas completas, tabela de retratos e banco de diálogos)*
- **Versão Alvo:** `v1.0.0`
- **Depende de:** `03-design-minigames.md`, `04-historia-missao-principal.md`, `05-missoes-secundarias.md`, `11-chefe-final-don-bigode.md`
- **Alimenta:** `07-arte-retratos-sprites-herois.md`, `08-mapa-mundi.md`, `09-tela-batalha.md`, `11-chefe-final-don-bigode.md`, `13-ui-ux-menus-design-system.md`
- **Código/Arte Vinculados:** `src/domain/modes/ModoCampanhaCidade.ts` (`FalaDialogo`, `CenaNarrativa`), `public/assets/manifest.json` *(nova seção `retratos`)*

---

## 1. Elenco Canônico de NPCs Já Existente no Código

| `npcId` (Contrato) | Nome no Jogo | Papel (Lente Felina × Lente Humana) | Onde Aparece |
| :--- | :--- | :--- | :--- |
| `npc_rei_ronrom` | **Rei Ronrom I** | *Soberano da Varanda* × Gatão idoso e pomposo deitado numa caixa de papelão na varanda *(entregue pelo Módulo `04`)* | Prólogo DQ3 (*"Aceitas? [Sim/Não]"*), bronca da *Fuga pra Varanda*, `rua_das_casas` |
| `npc_dona_lurdes` | **Dona Lurdes** | *Anfitriã da Taverna do Leite Morno / Oráculo da Calçada* × Vizinha carinhosa que põe leite e sachê na janela (só de Dia) | Prólogo (recrutamento do quarteto), troca de grupo entre Atos, Elemento `MulherQueAlimentaGatos`, Side Quests |
| `npc_rex` | **Rex** | *Cérbero da Cerca* × Cachorro animado do quintal que late de Dia e dorme de Noite | Ato V, `QuintalDoCachorro`, Evento `soltar_cachorro`, **`side_quintal_tregua_cerbero`** (3 batidas *Like a Dragon* + 1º Latido Amigável) e *Festa do Portão* |
| `npc_dono` | **A Criança (Tutora)** | *Pequena Entidade Suprema do Lar (Abraço Selador)* × Criança tutora de Don Bigode que abre a porta chamando para o **macarrão com sardinha** e o pega no colo | Pistas de *foreshadowing* (Prólogo–Ato IV) e Epílogo do Ato V (`EPILOGO_DONO_CAMPANHA`) |
| `npc_bolinha` | **Bolinha da Esquina** | Batedor do Império (`vira_lata` · Guerreiro) | Ato I (`rua_das_casas`) |
| `npc_capitao_lata` | **Capitão Lata-Velha** | Guardião do Varal (`maine_coon` · Fortaleza) | Ato II (`area_gramada`), **`side_grama_desforra_varal`** (treino tático) e *Festa do Portão* |
| `npc_sombra_veludo` | **Sombra de Veludo** | Rival Sombrio Dramático (`laranja` · Cavaleiro Sombrio — **gato laranja pagando de gótico** em cima de um tijolo!) | Ato III (`terreno_baldio`), **`side_baldio_opera_rival`** (`mini_serenata_telhado`) e *Festa do Portão* |
| `npc_general_pacoca` | **General Paçoca** | Comandante da Guarda Real (`maine_coon` · Cavaleiro Sombrio) | Ato IV (`pequeno_corrego`), **`side_corrego_leviata_sardinha`** (`mini_pesca_corrego`) e *Festa do Portão* |
| `npc_mestre_malhado` | **Mestre Malhado** | *Sensei do Templo do Ferro* × Gato tigrado/malhado de faixa na testa se espreguiçando sério (`vira_lata` ou `maine_coon` · Fortaleza — entregue pelo Módulo `03`) | `rua_das_casas` (Dia · pós-Ato I), `mini_treino_malhado`, **`side_rua_templo_ferro`** (*"NO PAIN, NO SACHÊ!"*) e *Festa do Portão* (*"CARBOIDRATO COM SARDINHA É PÓS-TREINO!"*) |
| `npc_don_bigode` | **Don Bigode** | Rei Demônio do Quarteirão (`GatoChefe` — **ver Módulo VIP `11`**) | Ato V, Desafio 5 e Epílogo |

---

## 2. Sistema de Retratos & Expressões (Contrato para a Arte)

Para manter o escopo enxuto e com altíssimo carisma estilo JRPG 32-bit (PS1/GBA):
- **Formato padrão sugerido:** quadrados `128×128` ou `160×160` em Hi-Bit Pixel Art (mesma estética do `manifest.json`), registrados em `public/assets/retratos/<id>-<expressao>.png`.
- **Conjunto enxuto de expressões:**
  - NPCs principais (`npc_rei_ronrom`, `npc_dona_lurdes`, `npc_mestre_malhado`, `npc_sombra_veludo`, `npc_rex`, `npc_dono`): `neutro`, `dramatico`/`feliz` (2 a 3 expressões).
  - Don Bigode (`11`): `majestoso`, `furia_fase2`, `derrotado`, `macarrao_sardinha` (4 expressões VIP — incluindo olhos brilhando / no colo da criança!).
  - Heróis (`07`): 1 retrato base por combinação (ou por Raça/Job com moldura de classe) + reação `neutro` / `determinado`. *(Lembrete do Módulo `04`: heróis são **silenciosos estilo DQ3** — interagem apenas por `opcoesResposta` curtas e gestos felinos descritos pelos NPCs/Lente Humana!)*
- **Diferencial Assinatura — Retrato Reativo à Lente:** ao alternar **Lente Felina ↔ Lente Humana** na caixa de diálogo, o texto muda instantaneamente **e** a moldura/título do falante alterna (ex.: `"Dona Lurdes · Oráculo da Calçada"` ↔ `"Dona Lurdes · Vizinha da Casa 42"`).

---

## 3. Contratos Que Este Módulo Consome e Produz

- **Consome:** escaleta da Campanha (`04`), lista de Missões Secundárias (`05`), especificações de Don Bigode (`11`).
- **Produz:**
  - Fichas de personalidade, bordões e aparência de cada NPC (incluindo eventuais 1–2 NPCs novos de side quests).
  - **Lista fechada de retratos** (arquivo, expressão, cor de moldura) para o chat de Arte produzir e registrar no `manifest.json`.
  - **Banco de Diálogos Estruturado** (`FalaDialogo` com `falante`, `npcId`, `expressao`, `textoFelino`, `textoHumano`) para:
    - Abertura e vitória de cada Ato,
    - Conversas no Mapa-Múndi (falas de Dia vs falas de Noite!),
    - Início, progresso e entrega das Missões Secundárias (`05`),
    - Falas rápidas de batalha (*bark lines* de 1 linha curta ao entrar em campo ou usar Especial).

---

## 4. Decisões Pendentes para Chat Focado

- [x] Definir quais NPCs extras são necessários para as Missões Secundárias (`05`) e Minigames (`03`) — **fechado em `03` e `05`: elenco fechado com 10 NPCs canônicos** (apenas `npc_mestre_malhado` adicionado pelo Módulo `03` e **ZERO NPC extra** pelo Módulo `05`!).
- [ ] Fechar a raça canônica definitiva de `npc_mestre_malhado` (`vira_lata`/Fortaleza ou `maine_coon`/Fortaleza) e o conjunto exato de retratos/expressões por NPC.
- [ ] Decidir como representar visualmente **A Criança (`npc_dono`)** no Epílogo (ilustração/retrato alegre chegando da porta da cozinha e pegando Don Bigode no colo para o macarrão com sardinha).
- [ ] Escrever/revisar todas as falas mantendo o padrão **curto, ágil e hilário** (2–4 balões por cena, zero parede de texto).

---

## 5. Critério de Pronto (DoD)

- [ ] Todos os NPCs possuem `npcId` oficial, ficha visual, tabela de expressões e falas duplas (`textoFelino` + `textoHumano`).
- [ ] Checklist de retratos entregue para os Módulos `07` (Heróis) e `11` (Don Bigode).
- [ ] Status atualizado em `00-INDICE-MESTRE.md`.
