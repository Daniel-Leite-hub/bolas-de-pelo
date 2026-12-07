# Registro de Decisões Técnicas (ADRs) — *Bolas de Pelo: Guerra dos Becos*

Este documento registra as decisões críticas de arquitetura, modelagem POO e engenharia de software tomadas durante o desenvolvimento, explicando **contexto**, **decisão** e **consequências**.

---

## ADR-001 — Preservação estrita da tag `baseline` antes da evolução web
- **Contexto:** O edital avalia a evolução do projeto comparando o diff entre `baseline` (exercício de revisão original) e `v1.0.0`, além do histórico progressivo de commits.
- **Decisão:** Inicializar o repositório `Daniel-Leite-hub/bolas-de-pelo` contendo exatamente os arquivos da `Atividade Revisao 2`, selar `git tag baseline` e só então introduzir Vite, Vitest, GitHub Pages e as novas camadas de domínio em commits incrementais separados.
- **Consequências:** Histórico auditável, comparação limpa entre `baseline..v1.0.0` e conformidade total com a seção 6.3 do edital.

## ADR-002 — Separação em 3 camadas desacopladas (`domain`, `application`, `ui`)
- **Contexto:** O edital exige separação rigorosa entre regras de negócio e interface web, e o projeto precisa ser escalável e testável sem depender de DOM.
- **Decisão:** Todo o motor de POO (`entities`, `effects`, `territories`, `modes`, `ai`, `exceptions`) reside em `src/domain` sem qualquer import de `document`/`window`, emitindo `EventoCombate` estruturados e lançando subclasses de `DominioError`.
- **Consequências:** Testes unitários rodam em milissegundos no Node/Vitest, e a mesma camada de domínio atende tanto partidas locais quanto futuras salas online.

## ADR-003 — Economia discreta de *Pontos de Garra* (0–5/6) no lugar de Mana (0–100)
- **Contexto:** Números grandes como `+10` ou `0–100` de energia diluem a clareza tática e ficam pouco temáticos para gatos de bairro.
- **Decisão:** Adotar pontos discretos (`0–5` padrão, `0–6` em classes/raças focadas) com triângulo de risco/recompensa inspirado em Masahiro Sakurai: `atacar()` (`+1`), `afiarGarras()` (`+2` + `EscudoPeloEffect` 1 turno) e `cochiloDaTarde()` (`+3`, guarda aberta). Exceção `EnergiaInsuficienteError` mantida com o nome sugerido no edital.
- **Consequências:** Decisões por turno mais legíveis, fáceis de representar visualmente em Pixel Art e impossibilidade de soft-lock por falta de recurso.

## ADR-004 — Separação entre Herança (Classe de Combate) e Composição (`RacaGato`)
- **Contexto:** Queríamos que a raça do gato (*Vira-Lata*, *Laranja*, *Siamês*, *Maine Coon*, *Persa*, *Bengal*, *Sphynx*) alterasse os atributos iniciais sem explodir a árvore de herança (`6 classes × 7 raças = 42 subclasses`).
- **Decisão:** Usar **Herança** para o papel/comportamento polimórfico (`Gato` -> `BriguentoDeBeco`, `GatoDeBruxa`, etc.) e **Composição** (`private readonly _raca: RacaGato`) para os modificadores de atributos iniciais aplicados no construtor de `Gato`.
- **Consequências:** Modelo altamente escalável (princípio *Favor composition over inheritance* aplicado junto com herança legítima), evitando duplicação de código.

## ADR-005 — Diferenciação mecânica entre `SangramentoEffect` e `DoenteEffect`
- **Contexto:** Ter dois efeitos de dano por turno (*Sangramento* e *Veneno*) criava redundância mecânica.
- **Decisão:** Manter `SangramentoEffect` (*Arranhado*) como dano contínuo puro ignorando defesa/escudo, e substituir veneno por `DoenteEffect` (*Adoentado*), um debuff puro de enfraquecimento (`-20%` ataque, `-40%` cura recebida, `+15%` dano sofrido, sem DoT), inspirado na relevância de debuffs de *SMT IV*.
- **Consequências:** Cada status cumpre um papel estratégico único e justifica sua própria subclasse polimórfica de `EfeitoStatus`.

## ADR-006 — RNG injetável e `noImplicitOverride` no TypeScript
- **Contexto:** Habilidades probabilísticas (esquiva, crítico, agouro de gato preto) geram testes instáveis se dependerem diretamente de `Math.random()`.
- **Decisão:** Ativar `strict: true` + `noImplicitOverride: true` no `tsconfig.json` e aceitar `geradorAleatorio?: () => number` opcional em `Gato` (padrão `Math.random`).
- **Consequências:** Testes 100% determinísticos e garantia em tempo de compilação de que toda sobrescrita de método está explicitamente marcada com `override`.

## ADR-007 — Arquitetura Offline-First com porta plugável para Multiplayer (até 40 pessoas)
- **Contexto:** O projeto é individual com prazo de 2 semanas e hospedagem estática no GitHub Pages, mas há interesse em modo online e interação social em grupo para até 40 jogadores/espectadores.
- **Decisão:** Garantir 100% da jogabilidade e requisitos do edital no modo Offline-First, estruturando turnos como `ComandoTurno` -> `EventoCombate` serializáveis. Na fase de expansão (Fase 4.5), plugar uma implementação leve via Supabase Realtime ou Firebase Realtime Database (compatível com GitHub Pages e redes universitárias, sem risco de bloqueio WebRTC/NAT).
- **Consequências:** Zero risco de falha durante a apresentação caso a rede caia, preservando escalabilidade real para Co-op (2–4 jogadores) e Votação da Vizinhança (até 40 pessoas).

## ADR-008 — Sistema Integrado de *Perspectiva do Bairro* (Dia/Noite + Inversão de Flanco + Lente Felina/Humana)
- **Contexto:** Buscávamos um diferencial de game design alinhado aos princípios de Masahiro Sakurai (clareza + risco/recompensa) e a referências como *Unicorn Overlord*, *SMT IV*, *Yo-kai Watch* e *NieR Replicant*, sem criar sistemas desconectados.
- **Decisão:** Unificar três mudanças de perspectiva sobre os mesmos contratos de combate: (1) estado `PeriodoDia`/`PeriodoNoite` alternando a cada 3 turnos e modulando habilidades/terrenos; (2) sinalizador `inverterFlancoAlvo` em `EventoCombate` permitindo que habilidades virem a posição `infantaria ↔ retaguarda`; (3) campo opcional `mensagemHumana` em `EventoCombate` para alternância instantânea entre **Olhar Felino** e **Olhar Humano** (revelando intenções da IA na UI).
- **Consequências:** Alto valor estético e estratégico com acoplamento mínimo no domínio e excelente demonstração prática de State Pattern e polimorfismo.

## ADR-009 — Os 6 Atributos Limpos (`Furtividade` e `Inteligência` no lugar de `Defesa`) e Classe `GatoViraLixo`
- **Contexto:** Para enriquecer a interação com o cenário da cidade pequena (árvores, sustos de carros/motos, carne no varal, lixeira, mulher que alimenta gatos) sem inflar a ficha do gato, precisávamos de atributos com papéis mecânicos bem distintos.
- **Decisão:** Adotar inicialmente 6 atributos sem `Defesa` e introduzir `reagirAoSusto()` e `GatoViraLixo`.
- **Consequências:** *(Supersedida parcialmente pela ADR-010 após revisão de design sobre papel das raças, inclusão de Defesa e unicidade das classes.)*

## ADR-010 — Raças como Origem dos 7 Atributos Iniciais, Retorno da `Defesa` e Classes 100% Únicas
- **Contexto:** Na revisão de design (passo a passo), identificamos duas melhorias fundamentais: (1) a `RacaGato` deveria determinar diretamente os atributos iniciais reais do gato, incluindo `Defesa` (totalizando 7 atributos: `Vida`, `Pontos de Garra`, `Força`, `Defesa`, `Velocidade`, `Furtividade` e `Inteligência`); (2) algumas classes ainda tinham sobreposição mecânica.
- **Decisão:** `RacaGato` passou a carregar os 7 valores base iniciais (`vidaBase`, `forcaBase`, `defesaBase`, etc.), restauramos `Defesa` linear e eliminamos sobreposições mecânicas entre subclasses.
- **Consequências:** Separação exemplar entre Composição (atributos da raça) e Herança (comportamento único da classe). *(Refinada pela ADR-011 para 6 Raças × 6 Jobs de paródia JRPG com lutas rápidas.)*

## ADR-011 — Enxugamento para 6 Raças Reimaginadas (Trade-off Sakurai), 6 Jobs de Paródia JRPG e Ritmo de Lutas Rápidas
- **Contexto:** Para evitar complexidade excessiva, reforçar a identidade do jogo como **paródia e homenagem aos JRPGs** (*FF Tactics*, *Dragon Quest*, *Fire Emblem*, *SMT IV*, *Unicorn Overlord*) e tornar as lutas rápidas e ágeis (em vez de combates longos com dois tanques), revisamos o elenco e a calibração numérica.
- **Decisão:**
  1. **6 Raças Reimaginadas com Trade-off Sakurai (1 Bônus + 1 Fraqueza Cômica):** Removemos `Bengal` (sobrepunha `Siamês`) e encapsulamos `PeculiaridadeRacial` declarativamente em `RacaGato` (sem condicionais por código de raça em `Gato`): *Vira-Lata* (`+20%` curas / Cochilo `+2` pts), *Laranja* (Susto dá `Fúria` e 0 perda / `Afiar Garras` sem escudo), *Maine Coon* (imune a empurrão de linha / `+15%` dano à distância), *Persa* (Cochilo cura `+12` HP / `-10%` ataque básico), *Siamês* (1º ataque `+25%` / `+15%` dano corpo a corpo) e *Sphynx* (`+20%` habilidades de Inteligência / `+25%` Sangramento e `+15%` terreno frio).
  2. **6 Jobs de Paródia JRPG (1:1 no código e no Diagrama de Classes) + Chefão:** Removemos `GatoGorducho` (eliminando redundância de 2 tanques) e renomeamos as 6 subclasses jogáveis para espelhar os clichês parodiados: `GuerreiroDaLuzDePoste`, `MagoNegroDeCaldeirao`, `NinjaDoTelhado`, `CavaleiroSombrioDoBeco`, `SacerdoteDoSache` e `FortalezaDeLata` (mais `GatoChefe` — **Don Bigode, Rei Demônio do Quarteirão**).
  3. **Ritmo Rápido (3–5 turnos 1v1; 4–6 rodadas 4v4; 6–8 no Boss):** Vida base das raças calibrada para `55–95 HP` (`Don Bigode` em `165 HP`), Defesa linear ajustada para `defesa * 0.35`, `Sangramento` em `10`/turno e cura do `SacerdoteDoSache` recalibrada (`24 + Int * 0.5`).
- **Consequências:** Elenco 6×6 super enxuto, alta rejogabilidade via combinações hilárias de Raça × Job, código 1:1 com a linguagem ubíqua do jogo e batalhas dinâmicas com impacto real desde o 1º turno.

## ADR-012 — Formação 2×2 com Reposicionamento Rápido, Ciclo Dia/Noite a cada 2 Rodadas e Terrenos Interativos
- **Contexto:** Com batalhas calibradas para 3–5 turnos (1v1) e 4–6 rodadas (4v4), precisávamos integrar a Formação 2×2 (`Esquadrao`), o Ciclo Dia ↔ Noite, os 4 Elementos Interativos do cenário e os 5 Terrenos da cidade pequena sem travar o ritmo rápido das lutas.
- **Decisão:**
  1. **Reposicionamento em `Esquadrao`:** Trocar de linha (`Infantaria ↔ Retaguarda` ou permutar com aliado) custa **`1` Ponto de Garra** (`EnergiaInsuficienteError` se zerado) e **não consome o turno principal** — punindo empurrões/sustos sem arrastar a partida.
  2. **Ciclo Dia ↔ Noite (`State Pattern` em `CicloDiaNoite`):** Alterna a cada **2 rodadas** (Rodadas 1–2 Dia, 3–4 Noite...) para que até duelos rápidos vivam a virada de horário, fornecendo contagem exata para a **Lente Humana**.
  3. **Elementos Interativos (`Template Method` em `ElementoCenario`):** Ação `"Explorar Cenário"` consome o turno em troca de recompensas fortes e disputadas (`CarneNoVaral`, `LixeiraDoBeco`, `ArvoreDaPraca` e `MulherQueAlimentaGatos` exclusiva do Dia).
  4. **Perigos Ambientais Distintos (Zero Violência):** Na `RuaDasCasas`, golpes `corpo_a_corpo` (*atravessar a rua*) têm 25% de chance de susto não-letal de carro/moto (`reagirAoSusto`, enquanto `distancia` não atravessa); no `QuintalDoCachorro`, o latido de Rex é telegrafado nas rodadas pares de Dia e silencia à Noite.
- **Consequências:** Cobertura tática, horário e cenários conversam diretamente com as 6 raças e os 6 Jobs (ex.: frio do `PequenoCorrego` dispara fraqueza do `Sphynx`; `FortalezaDeLata` e `Laranja` viram sustos a seu favor; `Maine Coon` resiste a empurrões).

## ADR-013 — Relíquias Passivas, Pulo em Bando, IA com Previsão Sabotável e 4 Modos de Jogo
- **Contexto:** Precisávamos fechar o motor de batalha (`Passo 3B`) atendendo ao edital (pelo menos 3 modos incluindo Duelo) e elevando a paródia de JRPG com narrativa heroica, desafios táticos e multiplayer solo/equipe sem inchar a interface com botões extras.
- **Decisão:**
  1. **Relíquias Passivas de Esquadrão (`PetiscoReliquia`):** Draft `1 de 3` entre atos da Campanha com 6 paródias de itens lendários de JRPG (*Sardinha Excalibur*, *Caixa de Papelão +1*, *Erva-de-Gato Proibida*, *Coleira de Guizo Silencioso*, *Tigela de Ouro da Dona Lurdes* e *Manual de Parkour do Telhado*), sem adicionar comandos extras ao turno.
  2. **Sinergia Automática (`Pulo em Bando`):** Ao executar uma Habilidade Especial ofensiva ou Crítico, o parceiro vivo na mesma fileira (`Infantaria` ou `Retaguarda`) dispara automaticamente um golpe de apoio (`35%` do ataque, `50%` com Parkour, `1x` por aliado/rodada).
  3. **IA Polimórfica (`Strategy Pattern`) + Lente Humana:** `IAAgressiva`, `IATatica` e `IASuporte` expõem `preverProximaAcao(...)` para a Lente Humana no PvE (reavaliando dinamicamente se o jogador drenar pontos, assustar ou trocar fileiras); no PvP, a Lente Humana exibe o Radar do Bairro e o Alerta de Ameaças Públicas (quais Especiais o rival já pode pagar).
  4. **4 Modos Principais + Hora da Ração:** Unificamos o menu em `ModoDuelo` (1v1 obrigatório, com vs IA / 2P Local / Simulação IA), `ModoCampanhaCidade` (5 Atos da Jornada do Herói com recrutamento progressivo 2→3→4, *Soneca no Muro* 50% e **Epílogo do Dono chamando para comer**), `ModoDesafiosTaticos` (5 Provas curadas de Iniciante a Lendário com Time Recomendado em 1 clique ou time próprio e **Rank S/A/B**) e `ModoMultiplayer` (`pvp_solo`, `pvp_equipe`, `coop_equipe` 2–4 jogadores e `simulacao_equipe` + `aplicarEventoVizinhanca` pronto para o `CanalPartida` online). A tensão crescente **Hora da Ração** (`+25%` dano/rodada a partir da rodada 6 no 1v1 / 8 em equipe) impede empates arrastados via Decorator sobre `ModificadorCombateTerritorio`.
- **Consequências:** Toda a lógica dos 4 modos compartilha o mesmo motor base polimórfico (`ModoBatalha`), 100% desacoplado do DOM, determinístico em testes automatizados e pronto para persistência e rede no Passo 3C.

## ADR-014 — Camada de Aplicação, Persistência Resiliente, Porta `CanalPartida` e Remoção do Legado
- **Contexto:** Com o domínio de batalha completo (`src/domain`), precisávamos substituir definitivamente a classe `Jogo` do baseline (`src/jogo.ts`), oferecer cadastro/ranking/persistência para a futura UI web e deixar o Multiplayer pronto tanto para uso **Offline-First** quanto para um adaptador **Online** plugável.
- **Decisão:**
  1. **`GerenciadorJogo` (`src/application/GerenciadorJogo.ts`):** Fachada principal que substitui `Jogo`, lançando `JogadorDuplicadoError` e `JogadorNaoEncontradoError`, carregando o **Elenco Demo 6×6** em 1 clique (`FabricaGatos`), gerenciando ranking de vitórias, melhores Ranks (`S > A > B`) dos Desafios e lançando os 4 Modos de Jogo.
  2. **`PersistenciaService` (`src/application/PersistenciaService.ts`):** Abstrai `ArmazenamentoChaveValor` usando `localStorage` no navegador e `ArmazenamentoMemoria` em Node/Vitest (zero acoplamento com DOM nos testes), com parse defensivo contra JSON corrompido.
  3. **Porta Hexagonal `CanalPartida` (`src/application/CanalPartida.ts`):** Define mensagens serializáveis (`COMANDO_TURNO`, `VOTO_PLATEIA`, `EVENTO_VIZINHANCA`) com implementação padrão `CanalLocal` + `ContadorVotosVizinhanca` (apurando votos de até 40 espectadores), permitindo plugar Supabase Realtime / Firebase RTDB sem tocar em `src/domain`.
  4. **Remoção do Legado:** Removidos `src/jogador.ts`, `src/guerreiro.ts`, `src/mago.ts` e `src/jogo.ts` da branch `main` (preservados permanentemente na `git tag baseline`).
- **Consequências:** A Fase 3 (motor completo + camada de aplicação) fecha 100% testada (37 testes em 7 suítes) e desacoplada, pronta para a construção de arte, áudio e interface web na Fase 4.

## ADR-015 — Blindagem de Restrições de Classe por Raça (13 Combinações + `CombinacaoRacaClasseError`)
- **Contexto:** Com 6 Raças × 6 Jobs livres, surgiam **36 combinações** — incluindo pares que contradiziam a natureza biológica/cômica das raças (como *Persa* lento como *Ninja*, ou *Sphynx* pelado dentro da *Fortaleza de Lata*) e inviabilizavam ilustrar sprites dedicados combinando Raça + Classe.
- **Decisão:**
  1. Reduzimos o universo de 36 para **exatamente 13 combinações válidas** (redução de 64%), respeitando os 7 atributos e a peculiaridade de cada raça, mantendo **todas as 6 classes acessíveis por pelo menos 2 raças**:
     - **Vira-Lata (SRD)** *(versátil da rua — 3)*: `GuerreiroDaLuzDePoste`, `FortalezaDeLata`, `NinjaDoTelhado`.
     - **Laranja** *(2)*: `CavaleiroSombrioDoBeco`, `GuerreiroDaLuzDePoste`.
     - **Maine Coon** *(2)*: `FortalezaDeLata`, `CavaleiroSombrioDoBeco`.
     - **Persa** *(2)*: `SacerdoteDoSache`, `MagoNegroDeCaldeirao`.
     - **Siamês** *(2)*: `NinjaDoTelhado`, `MagoNegroDeCaldeirao`.
     - **Sphynx** *(2)*: `MagoNegroDeCaldeirao`, `SacerdoteDoSache`.
  2. **Blindagem no núcleo do domínio:** criada a 7ª exceção personalizada `CombinacaoRacaClasseError` (`extends DominioError`), validada diretamente em `RacaGato.validarClassePermitida()` dentro do construtor da classe abstrata `Gato` (e também exposta em `FabricaGatos` via `listarJobsPermitidosParaRaca()` e `listarCombinacoesRacaClasseValidas()`).
  3. Cada um dos 6 Jobs define sua raça-assinatura como padrão quando `raca` não é informada, e `Gato.spriteVarianteId` gera o identificador visual único Raça+Classe (`<raca>-<spriteId>`) para suportar até **13 sprites únicos + `don-bigode`** na Fase 4.
  4. Alinhamos todos os inimigos/times recomendados de `ModoCampanhaCidade` e `ModoDesafiosTaticos` à matriz de 13 combinações.
- **Consequências:** Identidade forte por raça, nova regra de negócio blindada por POO e exceção dedicada, interface de cadastro mais clara e produção artística 64% mais enxuta e expressiva (validado com teste exaustivo dos 36 pares em Vitest — 39 testes passando).

---

## ADR-016 — Substituição da Raça `laranja` por `bombaim` (*Bombaim — Gato Preto*)
- **Status:** Aceita
- **Contexto:** Ao revisar a identidade das 6 raças antes da produção final da Onda 1A (`07`), percebemos que *Laranja* representava apenas uma cor de pelagem (enquanto as demais raças são raças formais + o icônico *Vira-Lata SRD*) e que faltava uma silhueta de alto contraste preto azeviche na paleta dos 6 heróis.
- **Decisão:** Substituir `codigoRaca: "laranja"` por **`"bombaim"` (*Bombaim — Gato Preto*)**, preservando integralmente os 7 atributos calibrados (`74 HP`, `For 23`, `Def 6`, `Vel 15`, `Furt 5`, `Int 6`, `3/5` Pontos de Garra), as mesmas 2 classes permitidas (`cavaleiro_sombrio_beco` e `guerreiro_luz_poste` → `bombaim-cavaleiro-sombrio` e `bombaim-guerreiro-poste`) e os flags mecânicos da peculiaridade (`furiaNoSustoSemPerda` / `afiarGarrasSemEscudo`), renomeada para **Coragem de Pantera / Orgulho Intempestivo**. Em `PersistenciaService.carregar()`, saves legados com `"laranja"` migram silenciosamente para `"bombaim"`.
- **Consequências:** Paleta 100% distinta entre as 6 raças (pelagem preta com reflexos azul-petróleo e olhos dourado-cobre), máxima coerência visual com `CavaleiroSombrioDoBeco` e `Sombra de Veludo` (Ato III), zero quebra de balanceamento e 100% de retrocompatibilidade em saves existentes.

---

## ADR-017 — Fronteira Offline-First `v1.0.0` (`CanalLocal`) e Cadência Balanceada da Vizinhança Interativa (`Frente L7`)
- **Status:** Aceita
- **Contexto:** O jogo já possui a porta hexagonal `CanalPartida`, a implementação em memória `CanalLocal`, o apurador `ContadorVotosVizinhanca` (para até 40+ espectadores) e os 4 subformatos de `ModoMultiplayer`. Precisávamos cravar antes da Onda 4 (1) se um adaptador remoto (Supabase/Firebase) entraria na `v1.0.0` ou na `v1.1+`, considerando a banca do IFPI e o novo alvo desktop Windows 11, e (2) como impedir spam nos 4 eventos da Vizinhança Interativa sem poluir a Arena `09`.
- **Decisão:**
  1. **Fronteira `v1.0.0` vs `v1.1+`:** A versão `v1.0.0` fecha **100% Offline-First sobre `CanalLocal` + Modo Festa**, cobrindo `pvp_solo`, `pvp_equipe`, `coop_equipe` (2–4 jogadores) e `simulacao_equipe` sem dependências de rede, credenciais ou backend. A porta hexagonal `CanalPartida` e o protocolo serializável (`ENTRAR_SALA`, `SAIR_SALA`, `COMANDO_TURNO`, `VOTO_PLATEIA`, `EVENTO_VIZINHANCA`) permanecem congelados para plugar `src/infrastructure/CanalSupabase.ts` ou `src/infrastructure/CanalFirebase.ts` (sala curta `BECO-42` + link de espectador + fallback automático para `CanalLocal`) na **`v1.1+`**, sem alterar `src/domain/`.
  2. **Cadência Justa & Validação da Vizinhança Interativa (Domínio + Host):** O Modo Festa é opt-in no Lobby (`ativa: false` por padrão) e, quando ativado, aplica regras blindadas em `ModoMultiplayer` (`src/domain/`): **liberação na Rodada `2`**, **cooldown de `2` rodadas** entre disparos (`rodadaAtual - ultimaRodadaEvento >= 2`), **teto de `3` eventos por partida** e **proibição de repetição consecutiva** (`evento !== ultimoEvento`). O estado fica encapsulado em atributos privados com leitura via `obterStatusVizinhanca()` (zero `instanceof` na UI), e qualquer tentativa inválida lança `BatalhaInvalidaError` (capturada via `ToastService`). No protocolo de canal, somente o **Host** (instância autoritativa de `ModoMultiplayer`) valida e emite `EVENTO_VIZINHANCA`.
- **Consequências:** Zero risco de falha de rede na apresentação do IFPI, total paridade offline entre o build Web (GitHub Pages) e o aplicativo desktop Windows 11, demonstração prática de Arquitetura Hexagonal (*Ports & Adapters*) e Inversão de Dependência (DIP) no Diagrama de Classes, e Modo Festa divertido sem quebrar a estratégia das lutas rápidas (`3–6` rodadas).

---

## ADR-018 — Arquitetura Dual Web (GitHub Pages) + Desktop Windows 11 via Tauri v2 (`Frente L7`)
- **Status:** Aceita
- **Contexto:** Além da versão Web HTML publicada no GitHub Pages em `/bolas-de-pelo/` (obrigatória pelo edital POO do IFPI), o jogo também será distribuído como aplicativo desktop nativo para **Windows 11**, a partir exatamente da mesma base TypeScript + HTML + CSS + Vite, sem duplicar código nem contaminar o núcleo POO (`src/domain/` e `src/application/`).
- **Decisão:**
  1. **Runtime Desktop — Tauri v2 (`src-tauri/`):** Adotar **Tauri v2** consumindo o WebView2 (Chromium) nativo do Windows 11 (`~6–10 MB` de casca, `~60–90 MB` de RAM), em vez de Electron (`+140–180 MB` de overhead) ou Neutralinojs (risco de porta aleatória em `localhost` quebrar `localStorage`).
  2. **Build Dual sem Duplicar Código (`vite.config.ts`):** Manter o build Web padrão (`npm run build` / `.github/workflows/deploy.yml`) intacto com `base: "/bolas-de-pelo/"`. Adicionar detecção de modo desktop (`mode === "desktop" || Boolean(process.env.TAURI_ENV_PLATFORM)`) usando **`base: "/"`** (`npm run build:desktop`), pois o Tauri v2 serve `dist/` sob o protocolo de origin fixo `http://tauri.localhost/`, preservando integralmente `import.meta.env.BASE_URL`, `AssetResolver`, `fetch()` de `manifest.json` e `@font-face`.
  3. **Comportamento Nativo Windows 11:** Janela inicial `1280×720` (`minWidth: 960`, `minHeight: 600`, centralizada, redimensionável, fundo escuro sem flash branco), tela cheia em `F11` via Fullscreen API padrão (zero dependência de SDK Tauri em `src/ui/`), ícone multi-resolução `src-tauri/icons/icon.ico` derivado do retrato oficial de **Arthur de Poste** (`heroi-vira-lata-guerreiro-poste.png`, fora de `public/assets/manifest.json`), Web Audio API procedural (`12`) nativa no WebView2 e `PersistenciaService` (`versao: 1`) operando sem alterações via `localStorage` persistido em `%LOCALAPPDATA%` (`com.danielleite.bolasdepelo`).
  4. **Isolamento POO & Distribuição em GitHub Releases:** Toda a casca desktop permanece confinada em `src-tauri/` e num workflow dedicado `.github/workflows/release-windows.yml` (`windows-latest`), produzindo **2 artefatos oficiais** (**Portável `.zip`** sem exigir admin para laboratórios/IFPI + **Instalador NSIS `.exe`**). O pipeline é validado antes do lançamento via `workflow_dispatch` e só publica na GitHub Release ao selar a tag final `v1.0.0`, preservando estritamente a regra das exatamente 2 tags (`baseline` e `v1.0.0`).
- **Consequências:** Um único código-fonte TypeScript/HTML/CSS alimenta GitHub Pages e Windows 11 com zero alterações em `src/domain/` ou `src/application/`, zero impacto no CI de Pages (`deploy.yml`), binário compacto e offline-first, e conformidade integral com o edital do IFPI.
