# Game Design Document (GDD) — *Bolas de Pelo: Guerra dos Becos*

> Documento vivo de concepção, mecânicas, referências e narrativa do projeto para a disciplina de Programação Orientada a Objetos (IFPI — ADS, Prof. Ely).

---

## 1. Visão Geral e Pilares de Game Design

**Premissa:** Em uma cidade pequena acolhedora (com casas, muros, árvores, área gramada, terreno baldio, um pequeno córrego e a temida casa com cachorro), gangues de gatos disputam o domínio dos territórios do bairro em batalhas táticas por turnos.

### Pilares inspirados em Masahiro Sakurai (*Creating Games*)
1. **Risk & Reward (Risco e Recompensa):** Toda escolha tática envolve contrapartida real. Exemplo: *Afiar Garras* recupera `+2` Pontos de Garra com proteção (*Pelo Blindado*), enquanto *Cochilo da Tarde* recupera `+3` pontos mas deixa a guarda aberta.
2. **Push & Pull (Ritmo de Pressão e Recuo):** Alternância entre preparação (acumular Pontos de Garra, aplicar debuffs, proteger a linha) e explosão (habilidades especiais e punição de fraquezas).
3. **Clareza Visual e Feedback Imediato (*Juice*):** Leitura instantânea de posição (Infantaria vs Retaguarda), barras de vida, marcadores discretos de Pontos de Garra (`0–5`/`6`), *hitstop* (micro-pausa no impacto), *screen-shake* em críticos e textos flutuantes de dano.
4. **Fácil de Aprender, Profundo de Dominar:** Interface direta por turno, mas com camadas integradas de **Raça × Classe × Formação 2×2 × Terreno × Status**.

### Referências Principais
- **Unicorn Overlord:** Formação 2×2 (**2 Infantaria + 2 Retaguarda**), cobertura de linha e papéis posicionais.
- **Shin Megami Tensei IV:** Debuffs impactantes (*Adoentado* enfraquecendo ataque, cura e defesa) e recompensa de ritmo ao explorar críticos/fraquezas.
- **Sora no Kiseki (Trails in the Sky) & FFXII:** Linha do tempo visível de ordem de turnos por velocidade e estratégias de IA configuráveis.
- **Final Fantasy Tactics Advance & Dofus:** Terrenos reais interferindo diretamente nas regras de combate.
- **Fire Emblem:** Sinergia entre aliados e ataques combinados em grupo.
- **Dragon Quest VIII & Yo-kai Watch:** Carisma leve, gestão de foco/tensão e universo cotidiano de bairro com superstições felinas.
- **NieR Replicant:** Clima marcante nos confrontos de chefe com transição de fases.

---

## 2. Sistema de Combate e Formação 2×2

### Economia de Recursos — *Pontos de Garra*
Substitui barras grandes de mana (`0–100`) por pontos discretos (`0–5`, ou `0–6` em classes/raças focadas em habilidades):
- **Ataque Básico:** causa dano + gera **`+1` Ponto de Garra**.
- **Afiar Garras:** gera **`+2` Pontos de Garra** + ativa *Pelo Blindado* por 1 turno.
- **Cochilo da Tarde:** gera **`+3` Pontos de Garra** (sem escudo defensivo).
- **Habilidade Especial:** consome `2` a `3` Pontos de Garra (dispara `EnergiaInsuficienteError` quando insuficientes).

### Formação Tática (Até 4 Gatos por Esquadrão)
- **Infantaria (Linha de Frente — até 2 gatos):** Protege a Retaguarda contra ataques de alcance `corpo_a_corpo`. Classes de linha de frente (`BriguentoDeBeco`, `GatoGorducho`, `GatoFeral`) recebem bônus ofensivo/defensivo aqui.
- **Retaguarda (Linha de Apoio — até 2 gatos):** Protegida contra ataques corpo a corpo enquanto houver Infantaria viva. Classes de alcance `distancia` (`GatoDeBruxa`, `GatoDaVovo`) ganham bônus de eficiência atrás; ataques `furtivo` (`GatoSombra`) atravessam a cobertura.

### Efeitos de Status Polimórficos (`EfeitoStatus`)
| Status | Tipo | Função Tática Distinta |
| :--- | :---: | :--- |
| **Arranhado** (`SangramentoEffect`) | Debuff | **Dano contínuo puro:** `8` de dano direto por turno ignorando defesa e escudo. |
| **Adoentado** (`DoenteEffect`) | Debuff | **Enfraquecimento puro (sem DoT):** `-20%` ataque, `-40%` cura recebida e `+15%` dano sofrido. |
| **Arrepiado** (`FuriaEffect`) | Buff | **Pressão ofensiva:** `+30%` de ataque por 2 turnos. |
| **Pelo Blindado** (`EscudoPeloEffect`) | Buff | **Mitigação defensiva:** `-35%` de dano direto recebido. |

---

## 3. Os 7 Atributos (Definidos pela Raça) e Classes 100% Únicas (Herança)

### Separação Composição (`RacaGato`) × Herança (`Gato`)
- **Raça (`RacaGato` — Composição)** define os **7 atributos iniciais base** do gato:
  1. **Vida** (`_vida` / `_vidaMaxima` — sem `set vida`);
  2. **Pontos de Garra** (`_pontosHabilidade` / `_pontosHabilidadeMaximos`);
  3. **Força** (`_forca` — dano físico e corpo a corpo);
  4. **Defesa** (`_defesa` — redução linear `dano - defesa * 0.5`, ignorada por ataques de Inteligência e Sangramento);
  5. **Velocidade** (`_velocidade` — iniciativa na barra de turnos e agilidade);
  6. **Furtividade** (`_furtividade` — esquiva, crítico, árvores e evitar sustos);
  7. **Inteligência** (`_inteligencia` — agouros, curas, achados na lixeira e charme na Tia dos Gatos).
- **7 Raças disponíveis:** *Vira-Lata (SRD)*, *Laranja*, *Siamês*, *Maine Coon*, *Persa*, *Bengal* e *Sphynx*.

### As 7 Classes Jogáveis (Zero Sobreposição Mecânica) + 1 Chefão
1. `BriguentoDeBeco` *(ex-`Guerreiro`)* — **Quebra-Guarda:** `_bonusAtaque` via `super.atacar()` + *Pata Pesada* quebra *Pelo Blindado* do alvo e ativa *Arrepiado*.
2. `GatoDeBruxa` *(ex-`Mago`)* — **Azar & Maldição:** único especialista jogável em *Adoentado* (`Sexta-Feira 13`, ignora Defesa) e dreno de Pontos de Garra (*Mau-Olhado*).
3. `GatoSombra` — **Esquiva, Crítico & Inversão 180°:** único com esquiva + crítico (+1 pt Press Turn) + *Emboscada do Telhado* virando `Infantaria ↔ Retaguarda`.
4. `GatoFeral` — **Berserker Sanguinário:** único especialista jogável em *Arranhado (Sangramento)* + força escalando com vida perdida + roubo de vida.
5. `GatoDaVovo` — **Curandeiro & Purificador:** único curandeiro/limpador de debuffs de aliados (`_estoquePetiscos`) + *Miar Fofo* com auto-cura no 1v1.
6. `GatoViraLixo` — **Fortaleza de Lata & Susto:** Tampa de Lata com cargas (absorve 50%, consertável em `afiarGarras`), **imune a sustos** e único que **causa susto** arremessando Lata Barulhenta (ou encontra comida quando ferido).
7. `GatoGorducho` — **Guarda-Corpo & Rebote:** devolve **Contra-Ataque Elástico** em golpes corpo a corpo e ativa *Pelo Blindado* em toda a gangue aliada.
8. `GatoChefe` (**Don Bigode, O Rei do Beco**) — Chefão com 2 fases (desperta Fase 2 aos 50% de vida).

---

## 4. Cenário da Cidade Pequena, Elementos Interativos & Campanha

Cada um dos 5 terrenos da cidade combina regras passivas, perigos ambientais (como sustos de motos/carros — **sempre apenas o susto, nunca atropelamento**) e **Elementos Interativos disputáveis** no turno:

1. **Rua das Casas & Cruzamento:** Susto aleatório de Carros/Motos ao atravessar (evitável com Furtividade ou Tampa de Lata). Itens: **Lixeira da Calçada** + **Mulher que Alimenta Gatos** (de Dia, escala com Inteligência).
2. **Área Gramada & Árvores:** Sombra reforça *Cochilo da Tarde*. Itens: **Subir nas Árvores** (Furtividade) + **Carne no Varal** (disputada — cura + *Arrepiado*!).
3. **Terreno Baldio (Terra & Mato Alto):** Poeira e mato favorecem Furtividade na Retaguarda. Item: **Lixeira Enferrujada**.
4. **Pequeno Córrego:** Gatos odeiam se molhar (Infantaria perde Velocidade; água reduz sangramento e potencializa Inteligência). Item: **Árvores na Margem**.
5. **Quintal da Casa com Cachorro (Chefão Final):** De Dia, o cachorro late na cerca assustando a Infantaria; de Noite, dorme. Itens: **Carne no Varal do Quintal** + **Lixeira do Portão** + confronto contra **Don Bigode** (2 fases).

---

## 5. Modos de Jogo, Interação em Grupo e Online Escalável

- **Modos Core (Offline-First):**
  1. **Duelo de Muro (1v1)** — obrigatório no edital.
  2. **Briga de Gangues (2×2 até 4v4)** — formação completa Infantaria/Retaguarda.
  3. **Campanha da Cidade (Sequência vs IA + Petiscos + Chefão Don Bigode)** — com micro-narrativa guiando a ação.
  4. **Simulação / Batalha Automática** — IA tática contra IA.
- **Módulo Online Escalável (até 40 pessoas — Fase 4.5, plugável via `CanalPartida`):**
  - Transporte via **Supabase Realtime / Firebase RTDB** (gratuito para 40 conexões simultâneas, compatível com GitHub Pages e Wi-Fi universitário).
  - **Esquadrão Co-op (2–4 jogadores):** cada pessoa controla 1 gato na formação 2×2 e dispara **Combos Sincronizados**.
  - **Vizinhança Interativa (até 40 pessoas na sala):** espectadores votam pelo celular em eventos do bairro (*Soltar o Cachorro*, *Jogar Sardinha*, *Chuva no Córrego*) que afetam a partida em tempo real.

---

## 6. Diferencial Assinatura — Sistema de *Perspectiva do Bairro*

Unifica três camadas complementares de mudança de perspectiva (State Pattern + Polimorfismo):

1. **Perspectiva de Horário (`Dia ↔ Noite`):** Alterna a cada 3 turnos (ou por eventos).
   - **Tarde de Sol (Dia):** `Cochilo da Tarde` ao sol concede `+10` de cura extra; classes domésticas/robustas brilham; o Cachorro do Quintal está acordado.
   - **Madrugada (Noite):** Paleta noturna e **Visão Noturna** — `GatoDeBruxa`, `GatoSombra` e `GatoFeral` recebem bônus de crítico/esquiva/azar; o cachorro dorme.
2. **Perspectiva Tática no Campo (`Inversão de Flanco 180°`):** Habilidades como *Emboscada do Telhado* (`GatoSombra`) e *Miado do Chefão* na Fase 2 (`GatoChefe`) invertem posições (`Infantaria ↔ Retaguarda`), expondo linhas protegidas e forçando adaptação tática.
3. **Perspectiva de Percepção (`Lente Felina ↔ Lente Humana`):** Alternável no HUD a qualquer momento:
   - **Olhar Felino:** Narrativa épica da guerra territorial dos gatos.
   - **Olhar Humano:** Mostra o que um vizinho na janela realmente vê (humor cotidiano) **e revela a intenção do próximo movimento da IA + contador do próximo evento do bairro**.
