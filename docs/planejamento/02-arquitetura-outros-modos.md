# Módulo 02 — Arquitetura dos Outros Modos de Jogo

- **Núcleo:** A · Sistemas & Gameplay
- **Status:** `APROVADO` *(Fluxos completos de Duelo 1v1, 5 Desafios Táticos, Lobby/Hotseat Multiplayer, acesso livre de Minigames `03`, schema consolidado `EstadoSalvoJogo` `versao: 1`, 16 Títulos derivados, diagrama de fluxo global com isolamento da Campanha, mapa de exceções POO e handoffs fechados para `08`, `09`, `13`, `14` e `15`)*
- **Versão Alvo:** `v1.0.0`
- **Depende de:** `01-sistema-batalha.md`, `03-design-minigames.md`
- **Alimenta:** `08-mapa-mundi.md`, `09-tela-batalha.md`, `13-ui-ux-menus-design-system.md`, `14-multiplayer-online-vizinhanca.md`, `15-governanca-poo-escopo-qa.md`
- **Código Vinculado:** `src/domain/modes/ModoDuelo.ts`, `src/domain/modes/ModoDesafiosTaticos.ts`, `src/domain/modes/ModoMultiplayer.ts`, `src/application/GerenciadorJogo.ts`, `src/application/PersistenciaService.ts`

---

## 1. O Que Já Existe Hoje (Baseline Implementado)

1. **Modo 1 — Duelo de Muro (`ModoDuelo` — obrigatório no edital POO):**
   - 1v1 com seleção de terreno (5 opções), período inicial (`dia`/`noite`) e controle: `vs_ia` (escolhendo `agressiva`/`tatica`/`suporte`), `local_2p` (hotseat) ou `simulacao_ia` (IA vs IA).
   - Registra vitória no ranking do gato vencedor via `GerenciadorJogo`.
2. **Modo 3 — Desafios Táticos (`ModoDesafiosTaticos` — 5 Provas do Beco):**
   - 5 níveis graduais com dificuldade, dica tática, **Time Recomendado** (1 clique) ou time customizado e avaliação `Rank S / A / B` persistida em `localStorage`:
     1. `quebra_lata` (*Iniciante*, 2v2, Rua das Casas, Dia)
     2. `travessia_perigo` (*Aprendiz*, 3v3, limite 6 rodadas, Rua das Casas, Dia)
     3. `gelo_e_sangue` (*Estrategista*, 3v3, Pequeno Córrego, Noite)
     4. `arte_da_sabotagem` (*Mestre*, 4v4, Terreno Baldio, Noite)
     5. `despertar_rei_demonio` (*Lendário*, 4v3 contra Don Bigode já em Fase 2, Quintal do Cachorro, Dia)
3. **Modo 4 — Multiplayer (`ModoMultiplayer`):**
   - `pvp_solo` (1v1), `pvp_equipe` (2×2 vs 2×2), `coop_equipe` (2–4 jogadores humanos dividindo o mesmo esquadrão contra IA/Chefe) e `simulacao_equipe` (IA vs IA).
   - Suporte nativo a `aplicarEventoVizinhanca()` (`soltar_cachorro`, `jogar_sardinha`, `pancada_chuva`, `virar_horario`).

---

## 2. Contratos Que Este Módulo Consome e Produz

- **Consome:** `GerenciadorJogo`, `FabricaGatos` (13 combinações blindadas + `ELENCO_DEMO_PADRAO`), `ModoDuelo`, `ModoDesafiosTaticos`, `ModoMultiplayer`, `CanalPartida`.
- **Produz:**
  - Diagrama de fluxo de telas (Setup → Batalha → Tela de Resultado → Rematch/Voltar ao Mapa) para cada modo, alinhado aos atalhos da barra superior global fechada no Módulo `08` (`Duelo`, `Desafios`, `Minigames`, `Multiplayer`, `Meus Gatos`, `Ranking`).
  - Regras de desbloqueio/recompensa (ex.: completar Desafios desbloqueia retratos/títulos ou acesso rápido no Mapa-Múndi).
  - Contrato de acesso rápido aos **Minigames (`03`)** já definido: entrada dedicada **Minigames do Bairro** no Menu Principal com todos os 6 minigames liberados desde o início, seletor de gato protagonista (`ELENCO_DEMO_PADRAO` ou cadastro próprio), `recordesMinigames` (`B/A/S`) e os **6 Títulos + *Lenda de Kamurobeco***.

---

## 3. Decisões Fechadas

### 3.1 Fluxo do Duelo de Muro (`ModoDuelo` 1v1)

- **Setup em 1 único painel (tela VS):**
  - **Esquerda (Desafiante · J1/IA) × Direita (Oponente · IA/J2):** seletor de gato exibindo retrato `160×160`, Raça, Job, HP/ATK/DEF e Relíquia, mais seletor de estratégia de IA (`agressiva` / `tatica` / `suporte`) visível apenas quando aquele lado for controlado por IA.
  - **Centro/Rodapé:** seleção dos **5 Terrenos** (com nome bilíngue), Período inicial (`Dia` / `Noite`) e tipo de Controle (`vs_ia` | `local_2p` | `simulacao_ia`).
- **Luta Rápida Aleatória (1 clique):** botão dedicado que sorteia 2 gatos distintos do elenco (carregando `ELENCO_DEMO_PADRAO` automaticamente se houver `< 2` gatos cadastrados), 1 dos 5 terrenos e `Dia`/`Noite`, iniciando a batalha imediatamente.
- **Regra de Ranking (`GerenciadorJogo`):** registra `+1` vitória no gato vencedor em `vs_ia` (quando o jogador humano vence) e em `local_2p`; **não** contabiliza vitórias em `simulacao_ia` para não inflar o Ranking oficial.
- **Validações POO (zero DOM em `src/domain/`):** `ModoDuelo` lança `BatalhaInvalidaError` se `desafiante.id === oponente.id` e `GerenciadorJogo.consultarGato` lança `JogadorNaoEncontradoError` para IDs ausentes, traduzidos pela UI em aviso amigável.
- **Tela de Resultado do Duelo:** cartão bilíngue (Lente Felina × Humana) exibindo o vencedor, rodadas usadas e dano causado, com 3 ações diretas: **`Revanche`** (mesmos gatos/terreno/controle), **`Trocar Luta`** (volta ao setup preenchido) e **`Voltar ao Bairro / Menu`**.

### 3.2 Progressão & Fluxo dos 5 Desafios Táticos (`ModoDesafiosTaticos`)

- **Liberação Livre desde o Início (Opção A):** todas as **5 Provas do Beco** (`quebra_lata` Iniciante 2v2, `travessia_perigo` Aprendiz 3v3, `gelo_e_sangue` Estrategista 3v3, `arte_da_sabotagem` Mestre 4v4, `despertar_rei_demonio` Lendário 4v3) já vêm **desbloqueadas desde o início**, ordenadas por dificuldade crescente com o melhor Rank salvo (`—` / `B` / `A` / `S`) destacado em cada card — mantendo paridade com o acesso livre dos Minigames (`03`) e permitindo avaliação direta de qualquer prova na banca do IFPI.
- **Setup da Prova (1 tela enxuta):** exibe dificuldade, Terreno + Período inicial, **Dica Tática** bilíngue e regras especiais (ex.: limite de 6 rodadas na Prova 2, Pontos de Garra cheios na Prova 4, Don Bigode já em Fase 2 na Prova 5), com 2 entradas diretas:
  - **`Jogar com Time Recomendado` (1 clique, padrão):** instancia `ModoDesafiosTaticos` sem `gatosJogador`, usando `criarTimeRecomendado(rng)`.
  - **`Montar Meu Esquadrão`:** permite escolher gatos do elenco cadastrado respeitando o limite `tamanhoEsquadraoJogador` (máx. `4`, até `2` na `Infantaria` e `2` na `Retaguarda`).
- **Validações POO (zero DOM em `src/domain/`):** `ModoDesafiosTaticos` e `Esquadrao` validam código da prova, tamanho máximo (`<= tamanhoEsquadraoJogador` e `<= 4`) e formação `2×2` lançando `BatalhaInvalidaError`, e `GerenciadorJogo` lança `JogadorNaoEncontradoError` para IDs ausentes.
- **Recompensas & Títulos (anti-*snowball*, zero novas Relíquias):**
  - **`Estrategista do Beco`:** desbloqueado ao concluir todas as `5/5` provas (qualquer Rank `B+`).
  - **`Grão-Mestre dos Telhados`:** meta-título desbloqueado ao atingir **`5× Rank S`** em todas as provas (exibidos no Perfil/Ranking, sem impacto numérico na Campanha).
- **Tela de Resultado do Desafio:** exibe `Rank S / A / B` (ou *Não Concluído*), rodadas usadas, aliados caídos, `motivoRank`, selo **`NOVO RECORDE!`** quando superar `obterMelhorRankDesafio()`, e 3 ações diretas: **`Tentar Novamente`**, **`Próxima Prova`** (habilitado se venceu e houver nível seguinte) e **`Lista de Desafios`**.
- **Nota técnica de sincronização (`06`):** na etapa de implementação, atualizar o texto da Prova 5 em `src/domain/modes/ModoDesafiosTaticos.ts` (`Rex` → `Chrono`), mantendo o `CodigoDesafioTatico` congelado (`despertar_rei_demonio`).

### 3.3 Lobby & Hotseat do Multiplayer (`ModoMultiplayer` — Local, Co-op & Simulação)

- **Seletor de Subformato (4 abas no topo):** `PvP Solo (1v1)` (`pvp_solo`), `Briga de Gangues (2×2)` (`pvp_equipe`), `Co-op Unido (2–4P vs IA)` (`coop_equipe`) e `Simulação (IA vs IA)` (`simulacao_equipe`), rodando 100% offline sobre `CanalLocal` na `v1.0.0` (adaptador remoto plugável sob contrato do Módulo `14`).
- **Montagem de Formação `2×2` sem poluir a tela:**
  - Dois quadros lado a lado (**Time A** × **Time B**) divididos em **`Infantaria` (2 slots)** e **`Retaguarda` (2 slots)** (ou 1 slot por lado em `pvp_solo`).
  - Clicar em um slot abre seletor compacto dos gatos disponíveis (gatos já alocados ficam marcados como *"Em uso"* para impedir colisão de `gato.id`) + badge clicável do controlador (`J1` / `J2` / `J3` / `J4` / `IA`), permitindo distribuir humanos em `coop_equipe` e `pvp_equipe` (inclusive `2P vs 2P`) via `controladoresCustomizados`.
  - **Atalhos 1-clique anti-fricção:** botão **`Preencher Rápido`** monta times balanceados instantaneamente; no Time B oferece presets prontos (**Gangue do Beco** ou **Corte de Don Bigode** para `coop_equipe` / `simulacao_equipe`, viabilizando `4v4` mesmo quando o jogador só tem os 6 gatos do `ELENCO_DEMO_PADRAO`). Em `coop_equipe` e `simulacao_equipe`, exibe seletor de estratégia de IA (`agressiva` / `tatica` / `suporte`).
- **Validações POO (zero DOM em `src/domain/`):** `ModoMultiplayer.validarTamanhos` (`1v1` estrito em `pvp_solo`; `>= 2` em A e `>= 1` em B nos modos de equipe), `Esquadrao` (máx. `4`, até `2` por fileira, sem IDs duplicados) e `GerenciadorJogo.iniciarMultiplayer` (lados não vazios + IDs existentes) lançam `BatalhaInvalidaError` / `JogadorNaoEncontradoError` — nunca silenciados no domínio.
- **Indicador de Turno no Hotseat (não-bloqueante, ritmo Sakurai):**
  - Sem modal de pausa entre turnos: exibe uma **faixa de turno colorida no topo + borda pulsante no retrato/sprite do gato ativo** com cor fixa por jogador (`J1` Dourado · `J2` Azul · `J3` Verde · `J4` Roxo) e rótulo direto: **`TURNO DE J2 — Pantera Carmesim`**.
  - No `PvP`, a **Lente Humana** mostra apenas o Radar do Bairro e Ameaças públicas (sem vazar intenções privadas, respeitando o contrato do Módulo `01`).
- **Vizinhança Interativa Local (Modo Festa):** toggle `ON/OFF` no rodapé do Lobby habilita o painel discreto da plateia local na Arena para disparar os 4 eventos (`soltar_cachorro`, `jogar_sardinha`, `pancada_chuva`, `virar_horario`) via `CanalPartida` / `aplicarEventoVizinhanca()` *(cooldown e transporte remoto ficam a cargo do Módulo `14`)*.
- **Tela de Resultado & Regra de Ranking:** exibe o lado vencedor, resumo da partida e 3 ações (**`Revanche`**, **`Voltar ao Lobby`**, **`Voltar ao Bairro / Menu`**); partidas `simulacao_equipe` não contabilizam vitórias no Ranking oficial.

### 3.4 Persistência Unificada (`PersistenciaService`), Estatísticas, 16 Títulos & Ranking

- **Schema Consolidado `EstadoSalvoJogo` (`src/application/PersistenciaService.ts` — `versao: 1`, 100% retrocompatível):**
  - **Baseline já implementado:** `versao: 1`, `gatos: readonly DadosGatoPersistido[]` *(inclui `vitorias` e migração legada `laranja` → `bombaim`)*, `melhoresRanksDesafios: Partial<Record<CodigoDesafioTatico, RankDesafio>>`, `campanhasConcluidas: number`, `lentePreferida: LentePercepcao`, `audioMudo: boolean`.
  - **Extensões opcionais já contratadas nos módulos aprovados (fallback defensivo em `carregar()`):**
    - `recordesMinigames?: Partial<Record<CodigoMinigame, RecordeMinigame>>` *(Módulo `03`, fallback `{}`)*.
    - `missoesSecundariasConcluidas?: readonly CodigoMissaoSecundaria[]` *(Módulo `05`, fallback `[]`)*.
    - `volumeMusica?: number` *(Módulo `12`, default `0.65`, clamp `[0, 1]`)*.
    - `volumeSfx?: number` *(Módulo `12`, default `0.85`, clamp `[0, 1]`)*.
  - **Extensão enxuta fechada neste Módulo (`02`):**
    - `estatisticas?: EstatisticasJogo` com `{ readonly duelosVencidos: number; readonly partidasMultiplayerJogadas: number; readonly vitoriasCoop: number }` *(fallback `{ duelosVencidos: 0, partidasMultiplayerJogadas: 0, vitoriasCoop: 0 }`; nunca incrementado por `simulacao_ia` ou `simulacao_equipe`)*.
- **16 Títulos & Medalhas Oficiais da `v1.0.0` (100% Derivados — Zero Estado Redundante no Save):**
  - Calculados deterministicamente em `GerenciadorJogo.obterTitulosDesbloqueados()` a partir do estado persistido (zero flags manuais sujeitas a dessincronização e zero bônus numérico de atributo):

| Origem | Qtd | Títulos Oficiais | Regra de Desbloqueio |
| :--- | :-: | :--- | :--- |
| **Campanha (`04`)** | `1` | *Salvador do Quarteirão* | `campanhasConcluidas >= 1` |
| **Desafios Táticos (`02`)** | `2` | *Estrategista do Beco* · ***Grão-Mestre dos Telhados*** | `5/5` provas concluídas (`B+`) · `5× Rank S` |
| **Minigames (`03`)** | `7` | *Rei das Latinhas*, *Gato Maromba*, *Insoníaco Solar*, *Batedor do Beco*, *Pavarotti de Telhado*, *Caçador de Leviatã* · ***Lenda de Kamurobeco*** | `Rank S` em cada minigame · `6× Rank S` |
| **Missões Secundárias (`05`)** | `6` | *Discípulo do Sachê Maromba*, *Cavaleiro do Varal*, *Alma da Lua Cheia*, *Vencedor da Poça*, *Amigo do Cérbero* · ***Lenda do Quarteirão*** | Conclusão de cada `side_*` · `5/5` concluídas |

- **Tela `Ranking & Medalhas` (handoff para `13`):** organizada em **3 abas limpas** — **Ranking de Gatos** (`obterRanking()` + estatísticas resumidas), **Recordes** (`5` Desafios + `6` Minigames com Ranks `B/A/S`) e **Títulos (`X/16`)**.

### 3.5 Diagrama de Fluxo Global, Isolamento de Sessão & Mapa de Exceções POO

- **Alinhamento sem Telas Duplicadas (`08` + `13`):** todos os modos são acessíveis a partir da **Barra Superior Global Persistente** (`Campanha (Mapa)` · `Duelo` · `Desafios` · `Minigames` · `Multiplayer` · `Meus Gatos` · `Ranking` + `Lente Felina ↔ Humana` + `Som/Mudo`) e compartilham o mesmo palco de combate (`09`) e motor de minigames (`03`).
- **Regra de Isolamento Total da Campanha:** alternar pela Barra Global para `Duelo`, `Desafios`, `Minigames` (modo livre), `Multiplayer`, `Meus Gatos` ou `Ranking` **pausa, mas nunca reseta nem altera** a Campanha ativa (`exploracao_bairro`, HP do quarteto, `bonusPreLutaAtivo` e `GerenciadorMissoes`). Apenas `PersistenciaService` (elenco, recordes de minigames/desafios, estatísticas e preferências) é compartilhado.

```mermaid
flowchart LR
  Barra["Barra Global Persistente\n(Menu / Mapa 08 / UI 13)"]

  Barra --> Camp["Campanha (Mapa 08)\nexploracao_bairro isolado"]
  Barra --> SetupDuelo["Duelo 1v1\n(1 Painel VS + Luta Rápida)"]
  Barra --> SetupDes["Desafios Táticos\n(5 Provas Livres + Time Rec.)"]
  Barra --> SetupMini["Minigames do Bairro (03)\n(6 Livres + Seletor de Gato)"]
  Barra --> SetupMP["Multiplayer Local/Co-op\n(4 Abas + Grade 2x2 + Festa)"]
  Barra --> Gestao["Meus Gatos / Ranking (13)\n(Elenco, Recordes e 16 Títulos)"]

  SetupDuelo --> Palco["Palco de Batalha (09)\nModoBatalha + VFX (10)"]
  SetupDes --> Palco
  SetupMP --> Palco
  SetupMini --> ArenaMini["Tela de Minigame (03)\nMinigameBairro (25–40s)"]

  Palco --> ResBat["Resultado Bilíngue\n(Revanche / Trocar / Voltar)"]
  ArenaMini --> ResMini["Resultado Rank B/A/S\n(Jogar Novamente / Voltar)"]

  ResBat -. "Revanche" .-> Palco
  ResBat -. "Trocar / Lobby / Lista" .-> Barra
  ResMini -. "Repetir" .-> ArenaMini
  ResMini -. "Voltar" .-> SetupMini
```

#### Mapa de Validações & Exceções POO (`DominioError` — Zero DOM em `src/domain/`)

| Fluxo / Entrada | Classe / Método Responsável | Exceção POO Esperada | Tratamento na UI (`13`) |
| :--- | :--- | :--- | :--- |
| Cadastro com ID repetido | `GerenciadorJogo.cadastrarGato` / `incluirGato` | `JogadorDuplicadoError` | Toast + sugestão de `proximoIdDisponivel()` |
| Consulta / exclusão / luta com ID inexistente | `GerenciadorJogo.consultarGato` / `excluirGato` | `JogadorNaoEncontradoError` | Toast + recarrega lista atualizada |
| Combinação Raça × Job fora das 13 blindadas | `Gato` (construtor) / `FabricaGatos` | `CombinacaoRacaClasseError` | Toast + seletor filtra apenas Jobs válidos |
| Mesmo gato nos 2 lados (`Duelo`), time vazio/inválido (`Multiplayer`/`Desafios`) ou ação pós-fim | `ModoDuelo`, `ModoDesafiosTaticos`, `ModoMultiplayer`, `Esquadrao` | `BatalhaInvalidaError` | Toast explicativo mantendo o setup preenchido |
| Comando em gato derrotado, alvo inválido ou Garra insuficiente em batalha | `ModoBatalha` / `Gato` | `JogadorDerrotadoError`, `AlvoInvalidoError`, `EnergiaInsuficienteError` | Toast + `sfx_ui_erro_dominio` (`12`) |

### 3.6 Contratos de Handoff para Módulos Downstream

- **Para `08` (Mapa-Múndi):** manter a Barra Superior Global persistente e garantir que sair para qualquer modo paralelo apenas suspenda `exploracao_bairro` sem resetar posição do quarteto, HP, `bonusPreLutaAtivo` ou `GerenciadorMissoes`.
- **Para `09` (Tela de Batalha):** reutilizar 1 único palco para todos os modos; renderizar a **faixa de turno colorida não-bloqueante** (`J1` Dourado · `J2` Azul · `J3` Verde · `J4` Roxo) em `local_2p`, `pvp_solo`, `pvp_equipe` e `coop_equipe`; exibir o painel discreto de **Vizinhança Interativa Local** quando habilitado no Lobby; restringir a **Lente Humana** no `PvP` ao Radar do Bairro / Ameaças públicas.
- **Para `13` (UI/UX Global, Menus & Design System):** projetar os 4 painéis enxutos (`Duelo` 1 painel VS + *Luta Rápida Aleatória*, `Desafios` 5 cards liberados + `Time Recomendado` 1-clique, `Minigames do Bairro` 6 cards liberados + seletor de gato, `Multiplayer` 4 abas + grade `2×2` com badges `J1–J4/IA` + `Preencher Rápido`), a tela `Meus Gatos` (filtrando as 13 combinações blindadas), a tela `Ranking & Medalhas` em 3 abas (`Ranking`, `Recordes`, `Títulos X/16`) e os Toasts padronizados para as 7 `DominioError`.
- **Para `14` (Multiplayer Online & Vizinhança):** acoplar o adaptador remoto opcional (`CanalPartida`) e o cooldown/regras de plateia sobre o Lobby em 4 abas e o toggle **Vizinhança Interativa** já definidos em `3.3`, preservando 100% do modo local sobre `CanalLocal`.
- **Para `15` (Governança POO & QA):** exigir testes Vitest sem DOM validando: (1) regra de Ranking e `estatisticas` em `GerenciadorJogo` (contabilizando `vs_ia` humano/`local_2p`/`coop_equipe`, excluindo `simulacao_ia`/`simulacao_equipe`); (2) derivação determinística dos **16 Títulos**; (3) retrocompatibilidade total do `EstadoSalvoJogo` (`versao: 1`) carregando saves antigos sem os campos opcionais (`recordesMinigames`, `missoesSecundariasConcluidas`, `volumeMusica`, `volumeSfx`, `estatisticas`); (4) isolamento entre Campanha ativa e modos paralelos; (5) exceções POO nos 3 modos (`ModoDuelo`, `ModoDesafiosTaticos`, `ModoMultiplayer`) e sincronização textual `Rex` → `Chrono` na Prova 5.

---

## 4. Decisões Pendentes para Chat Focado

- [x] **Fluxo do Duelo:** **fechado na Seção `3.1`!** Setup em 1 painel VS + **Luta Rápida Aleatória** em 1 clique + Ranking apenas em `vs_ia` humano/`local_2p` + resultado bilíngue (`Revanche` / `Trocar Luta` / `Voltar`).
- [x] **Progressão dos 5 Desafios Táticos:** **fechado na Seção `3.2`!** Todas as 5 provas liberadas desde o início (Opção A), `Time Recomendado` em 1 clique ou `Montar Meu Esquadrão`, títulos ***Estrategista do Beco*** (`5/5`) + ***Grão-Mestre dos Telhados*** (`5× Rank S`) e tela de resultado com `NOVO RECORDE!`.
- [x] **Lobby do Multiplayer Local & Co-op:** **fechado na Seção `3.3`!** 4 abas + grade `2×2` por slots com badges `J1–J4/IA` + **`Preencher Rápido`** (presets *Gangue do Beco* e *Corte de Don Bigode*) + faixa de turno colorida não-bloqueante + toggle **Vizinhança Interativa Local**.
- [x] **Modo Livre de Minigames (`03`):** **decidido no Módulo `03` e integrado em `3.4`/`3.5`!** Acesso dedicado **Minigames do Bairro** na Barra Global com os 6 minigames liberados desde o início, seletor de gato e recordes/Ranks (`B/A/S`) + Títulos salvos em `PersistenciaService` (sem interferir em Campanha ativa).
- [x] **Estatísticas & Ranking:** **fechado na Seção `3.4`!** Schema consolidado `EstadoSalvoJogo` (`versao: 1` retrocompatível com `estatisticas`, `recordesMinigames`, `missoesSecundariasConcluidas`, `volumeMusica`, `volumeSfx`), **16 Títulos derivados** automaticamente e tela `Ranking & Medalhas` em 3 abas.

---

## 5. Critério de Pronto (DoD)

- [x] Fluxo completo de cada modo desenhado (estados, entradas, validações que disparam exceções POO e saídas — Seções `3.1`–`3.5`).
- [x] Integração com o Hub do Mapa-Múndi (`08`) e Design System (`13`) alinhada sem telas duplicadas e com isolamento total da Campanha (Seções `3.5` e `3.6`).
- [x] Status atualizado para `APROVADO` em `00-INDICE-MESTRE.md` com handoffs registrados para `08`, `09`, `13`, `14` e `15`.
