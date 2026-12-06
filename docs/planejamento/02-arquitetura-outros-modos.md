# Módulo 02 — Arquitetura dos Outros Modos de Jogo

- **Núcleo:** A · Sistemas & Gameplay
- **Status:** `EM_PROGRESSO` *(motores de domínio prontos; falta fechar fluxos de tela, UX e integração com Missões/Minigames)*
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

## 3. Decisões Pendentes para Chat Focado

- [ ] **Fluxo do Duelo:** tela rápida em 1 painel (escolher Gato A, Gato B, Terreno, Dia/Noite, Controle) + opção "Luta Rápida Aleatória" para demonstração instantânea?
- [ ] **Progressão dos 5 Desafios Táticos:** todas as 5 provas já vêm liberadas desde o início (ótimo para teste do professor) ou liberam em sequência com botão opcional "Modo Livre"?
- [ ] **Lobby do Multiplayer Local & Co-op:** como cada jogador escolhe seu gato e sua posição (`Infantaria`/`Retaguarda`) sem poluir a tela? Como exibir claramente "Turno do Jogador 1 / 2 / 3 / 4" no hotseat?
- [x] **Modo Livre de Minigames (`03`):** **decidido no Módulo `03`!** Acesso dedicado **Minigames do Bairro** no Menu Principal com os 6 minigames liberados desde o início, seletor de gato e recordes/Ranks (`B/A/S`) + Títulos salvos em `PersistenciaService` (sem interferir em Campanha ativa).
- [ ] **Estatísticas & Ranking:** além de vitórias por gato e melhor Rank (`S/A/B`) por Desafio, o que mais salvar em `PersistenciaService` (ex.: recordes de minigames, missões secundárias concluídas, conquistas/medalhas)?

---

## 4. Critério de Pronto (DoD)

- [ ] Fluxo completo de cada modo desenhado (estados, entradas, validações que disparam exceções POO e saídas).
- [ ] Integração com o Hub do Mapa-Múndi (`08`) e Design System (`13`) alinhada sem telas duplicadas.
- [ ] Status atualizado em `00-INDICE-MESTRE.md`.
