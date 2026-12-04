# Módulo 11 — Chefe Final: Don Bigode (Módulo VIP — Arte, Retratos, Batalha Final & Epílogo)

- **Núcleo:** C · Arte, Interface, Espetáculo & Áudio *(Módulo VIP transversal)*
- **Status:** `EM_PROGRESSO` *(classe `GatoChefe` pronta no domínio; sprites `don-bigode.png` e `don-bigode-fase2.png` em `prototype_awaiting_real_cat_photos`)*
- **Versão Alvo:** `v1.0.0`
- **Depende de:** `01-sistema-batalha.md`, `04-historia-missao-principal.md`, `05-missoes-secundarias.md`, `06-npcs-retratos-dialogos.md`, `10-animacoes-combos-vfx.md`, `12-direcao-audio.md`
- **Alimenta:** `09-tela-batalha.md`, `15-governanca-poo-escopo-qa.md`
- **Código/Arte Vinculados:** `src/domain/entities/GatoChefe.ts`, `src/domain/modes/ModoCampanhaCidade.ts` (`Ato V` + `EPILOGO_DONO_CAMPANHA`), `src/domain/modes/ModoDesafiosTaticos.ts` (`despertar_rei_demonio`), `public/assets/sprites/don-bigode.png`, `public/assets/sprites/don-bigode-fase2.png`

---

## 1. O Que Já Existe Hoje (Baseline Implementado)

- **Mecânica em `GatoChefe.ts`:**
  - Base `Maine Coon` + ajustes de Chefão: **`165 HP`**, `+3 Força`, `+4 Inteligência`, `+1` Ponto de Garra inicial/máximo, imune a empurrão de linha (*Peso Pesado*).
  - **Fase 1 (`100%` → `51%` HP):** *Miado do Chefão* (`3 pts`, `1.25×` ataque + aplica `Adoentado` por 2 turnos).
  - **Transição Automática (`<= 50%` HP em `override receberDano()`):** emite evento `MUDANCA_FASE`, desperta **Fase 2**, ativa `Arrepiado` (`+35%` ataque por 4 turnos) e ganha `+2` Pontos de Garra imediatos!
  - **Fase 2 (`<= 50%` HP):** *Miado do Rei Furioso* (`3 pts`, `1.55×` ataque + aplica `Arranhado` `10/turno` + **inverte flanco do alvo `Infantaria ↔ Retaguarda`**).
- **Arena do Ato V (`QuintalDoCachorro`):**
  - Começa de **Dia** (Rex late nas rodadas pares assustando a Infantaria); alterna para **Noite** a cada 2 rodadas (Rex dorme!).
  - Elementos disputáveis: *Carne no Varal do Quintal* e *Lixeira do Portão*.
  - Acompanhantes no Ato V: `Guarda Real Latão` (`vira_lata` Fortaleza) + `Mordomo do Rei` (`persa` Sacerdote).
- **Arte Atual (`manifest.json`):** `don-bigode.png` e `don-bigode-fase2.png` marcados como `prototype_awaiting_real_cat_photos` — **homenagem especial baseada em fotos reais de gato!**
- **Epílogo Oficial (atualizado pelos Módulos `04` e `05`):** no instante em que Don Bigode cai fazendo discurso apocalíptico, a porta da cozinha abre com luz dourada e **a Criança (`npc_dono`)** sai correndo chamando *"Psiu! Vem comer, tem macarrão com sardinha!"* — e **pega Don Bigode no colo** (todo peludo e molenga com as patinhas balançando, o *Abraço Selador* na Lente Felina!), enquanto o quarteto corre atrás esperando sobrar um pouquinho!
  - **Falas Bônus Progressivas (`05` — `obterFalasBonusEpilogo`):** `0/5` = Epílogo padrão · `1–4/5` = 1 fala bônus dos vizinhos já ajudados farejando no portão · `5/5` = ***Festa do Portão*** (2 falas: `Mestre Malhado`, `Capitão Lata-Velha`, `Sombra de Veludo` e `General Paçoca` no muro gritando *"CARBOIDRATO COM SARDINHA É PÓS-TREINO!!"*, mais `Rex` abanando o rabo na cerca com o graveto!).
- **Interação Especial com `side_quintal_tregua_cerbero` (`05`):** se `treguaRexAtiva === true`, **somente na Rodada 2 (1º latido de Dia)**, Rex poupa a Infantaria aliada e dispara a reação cômica de Don Bigode (*"TRAIDOR CANINO!!"* × *"Rex abanou o rabo reconhecendo os gatinhos do muro!"*). Rodada 6+ e o Desafio 5 permanecem 100% inalterados.

---

## 2. Por Que Este Módulo Tem Tratamento VIP

Este é o **clímax emocional e cômico** que faz o jogador (e o professor/avaliadores!) lembrar do jogo para sempre:
1. **Identidade Visual Única (Fotos Reais → Hi-Bit Pixel Art):** preservar fielmente as manchas, pelagem, bigodes, olhos e carisma do gato real que inspira Don Bigode, vestido com adereços de paródia de Rei Demônio (coroa/capa improvisada de pano/coleira dourada!).
2. **Pacote de Retratos VIP (`4` expressões):**
   - `don-bigode-majestoso` (Fase 1, olhar superior),
   - `don-bigode-furia` (Fase 2, pelos todos eriçados e aura roxa/carmesim),
   - `don-bigode-derrotado` (dramático de barriga pra cima),
   - `don-bigode-sardinha` (olhos enormes brilhando pelo **macarrão com sardinha** / suspenso no colo da criança!).
3. **Coreografia da Batalha Final (estilo *NieR Replicant* → paródia *Dragon Quest* / *Yo-kai Watch*):**
   - **Intro do Boss + Clichê Dragon Quest (`04`):** barra de HP especial estilizada no topo da arena + subtítulo grandioso (*"DON BIGODE — O Soberano da Casinha do Cachorro"* / Lente Humana: *"Gato fofão do vizinho deitado no sol"*), seguido da oferta clássica *"Jure lealdade a mim e lhe darei METADE DO QUARTEIRÃO... e dois biscoitos secos!"* (`[Jamais!]` / `[Metade do quarteirão?!]`).
   - **Clímax da Transição para Fase 2 (`<= 50%` HP):** *hitstop*, tela escurece por 1 segundo, diálogo relâmpago (*"Esta nem é minha forma final!"*), troca dinâmica do spritesheet `don-bigode.png` → `don-bigode-fase2.png`, aura permanente e **virada da música para o Tema Fase 2 (`12`)**!
   - **Clímax Cômico do Epílogo:** música orquestral/8-bit épica **corta bruscamente** (efeito de disco arranhando / *CREEEAK!* da porta + passos correndo da criança + chamado do **macarrão com sardinha** + Don Bigode pego no colo) → vinheta ilustrada curta + créditos rápidos e divertidos!

---

## 3. Decisões Pendentes para Chat Focado (Chat VIP do Chefe Final)

- [ ] **Curadoria das Fotos Reais do Gato:** escolher quais fotos servem de referência para pelagem, postura majestosa (Fase 1), expressão brava/eriçada (Fase 2) e cara fofa pedindo comida (Epílogo).
- [ ] **Escala Especial na Arena:** Don Bigode usa o mesmo grid `160×160` com presença maior no quadro (ex.: renderizado `1.25×` maior na arena) ou precisa de sprite dedicado maior?
- [ ] **Mecânica Adicional da Batalha Final (opcional, sem quebrar o ritmo de 6–8 rodadas):** adicionar um aviso telegrafado especial antes do *Miado do Rei Furioso* ou interações únicas com os latidos do Rex?
- [ ] **Storyboard da Cena do Epílogo:** quantos quadros/cenas rápidas (3 a 4 batidas cômicas) compõem o desfecho do Dono chamando para comer, incluindo eventuais falas bônus se o jogador concluiu Missões Secundárias (`05`)?

---

## 4. Critério de Pronto (DoD)

- [ ] Sprites finais `don-bigode.png` e `don-bigode-fase2.png` baseados nas fotos reais + 4 retratos VIP registrados no `public/assets/manifest.json`.
- [ ] Roteiro completo da Intro, Transição Fase 2 e Epílogo do Dono aprovado (Felino + Humano + dicas de áudio para o Módulo `12`).
- [ ] Status atualizado em `00-INDICE-MESTRE.md`.
