# Módulo 03 — Design de Minigames (`v1.0.0`)

- **Núcleo:** A · Sistemas & Gameplay
- **Status:** `PLANEJAMENTO` *(incluído oficialmente na `v1.0.0` — formato enxuto, divertido e orientado a objetos)*
- **Versão Alvo:** `v1.0.0`
- **Depende de:** `01-sistema-batalha.md`, `08-mapa-mundi.md`
- **Alimenta:** `04-historia-missao-principal.md`, `05-missoes-secundarias.md`, `08-mapa-mundi.md`, `12-direcao-audio.md`, `15-governanca-poo-escopo-qa.md`
- **Código Alvo:** `src/domain/minigames/*` *(lógica pura/estado/pontuação POO, zero DOM)* + `src/ui/minigames/*` *(renderização e controles)*

---

## 1. Diretrizes de Escopo & POO para `v1.0.0`

Para enriquecer o jogo no estilo clássico de JRPG (*Chrono Trigger*, *FFVII*, *Yo-kai Watch*) **sem comprometer a entrega limpa da `v1.0.0`**:
- **Quantidade ideal na `v1.0.0`:** **2 a 3 minigames curtos e memoráveis** (`20–45` segundos por rodada), cada um ligado a um terreno icônico do bairro e a uma mecânica/piada felina.
- **Arquitetura POO exemplar:** uma classe abstrata `MinigameBairro` em `src/domain/minigames/` (encapsulando `_pontuacao`, `_tempoRestante`, `_recorde`, `rank: "S" | "A" | "B"`) com subclasses concretas polimórficas + testes automatizados no Vitest!
- **Impacto real no jogo:** vencer um minigame concede **recompensa concreta** (ex.: petisco/cura bônus antes de um ato, progresso de Missão Secundária `05`, pontos de ranking ou desbloqueio de Relíquia/Título), mas **nunca bloqueia** o jogador que quiser ir direto para a luta.

---

## 2. Banco de Ideias Iniciais (para selecionar 2–3 no Chat Focado)

| Candidato (`minigameId`) | Terreno Vinculado | Mecânica (20–40s) | Piada Felina × Humana |
| :--- | :--- | :--- | :--- |
| `mini_salto_varal` | `area_gramada` | **Timing / Barra de Pulo:** acertar a zona dourada para puxar a carne do varal sem derrubar os pregadores (3 tentativas crescentes). | Felino: *Assalto à Relíquia Suspensa* / Humano: gato pulando no varal da vizinha. |
| `mini_pesca_corrego` | `pequeno_corrego` | **Reflexo / Paciência:** observar ondulações na água e dar a patada no instante exato para pescar sardinhas sem molhar a pata (errar = susto da água fria!). | Felino: *Caça ao Leviatã do Riacho* / Humano: gato cutucando lambari com medo de molhar o pé. |
| `mini_patrulha_muro` | `rua_das_casas` | **Ritmo / Reflexo Rápido:** atravessar a rua/muro de dia desviando de sombras de carros/motos (só susto!) e pegando petiscos da Dona Lurdes. | Felino: *Travessia da Estrada de Ferro* / Humano: gato correndo no muro quando passa uma moto. |
| `mini_cochilo_sol` | `terreno_baldio` ou `quintal_do_cachorro` | **Furtividade ("Batatinha Frita 1-2-3"):** avançar/cochilar enquanto Rex dorme e congelar quando a orelha do cachorro mexer! | Felino: *Infiltração na Toca de Cérbero* / Humano: gato passando de fininho perto da casinha do cachorro. |

---

## 3. Contratos Que Este Módulo Consome e Produz

- **Consome:** IDs de terrenos (`01`), catálogo de Relíquias/bônus (`01`), posições de pins no Mapa-Múndi (`08`).
- **Produz:**
  - Lista definitiva dos minigames da `v1.0.0` (IDs `mini_*`, regras exatas, controles teclado + mouse/toque).
  - Tabela de pontuação e Ranks (`S / A / B`) + tabela de recompensas integradas à Campanha (`04`) e Missões Secundárias (`05`).
  - Lista de assets mínimos necessários (reaproveitando os cenários e sprites existentes sempre que possível!) e lista de SFX para o Módulo `12`.

---

## 4. Decisões Pendentes para Chat Focado

- [ ] Escolher exatamente **quais 2 ou 3 minigames** entram na `v1.0.0` (equilibrando variedade mecânica: ex. 1 de Timing, 1 de Reflexo/Furtividade, 1 de Ritmo/Desvio).
- [ ] Definir controles acessíveis (funcionar 100% com **mouse/clique** e **teclado**, para jogar bem em desktop e mobile).
- [ ] Definir exatamente qual recompensa cada Rank (`B`, `A`, `S`) entrega na Campanha e nas Missões Secundárias (`05`).
- [ ] Confirmar quais minigames também aparecem como desafios independentes (com recorde salvo em `PersistenciaService`).

---

## 5. Critério de Pronto (DoD)

- [ ] Regras, interface POO (`MinigameBairro`), inputs, Ranks e recompensas documentados aqui.
- [ ] Nenhum asset gigante novo bloqueando o cronograma (reuso inteligente dos assets de `public/assets/`).
- [ ] IDs `mini_*` registrados em `00-INDICE-MESTRE.md` e vinculados em `05-missoes-secundarias.md` e `08-mapa-mundi.md`.
