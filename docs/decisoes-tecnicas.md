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
- **Contexto:** Na revisão de design (passo a passo), identificamos duas melhorias fundamentais: (1) a `RacaGato` deveria determinar diretamente os atributos iniciais reais do gato, incluindo `Defesa` (totalizando 7 atributos: `Vida`, `Pontos de Garra`, `Força`, `Defesa`, `Velocidade`, `Furtividade` e `Inteligência`); (2) algumas classes ainda tinham sobreposição mecânica (`GatoGorducho` vs `GatoViraLixo` ambos reduzindo dano por %, e múltiplas classes aplicando `Sangramento`/`Adoentado`).
- **Decisão:** (1) `RacaGato` passou a carregar os 7 valores base iniciais (`vidaBase`, `forcaBase`, `defesaBase`, etc.), deixando as subclasses de `Gato` livres para focar exclusivamente em comportamento polimórfico; (2) restauramos `Defesa` linear (`dano - defesa * 0.5`, ignorada por `Sexta-Feira 13` e `Sangramento`); (3) eliminamos toda sobreposição entre as 7 classes jogáveis (`BriguentoDeBeco` = Quebra-Guarda; `GatoDeBruxa` = único com `Adoentado` e dreno de pontos; `GatoSombra` = Esquiva/Crítico/Inversão de Flanco; `GatoFeral` = único com `Sangramento` e roubo de vida; `GatoDaVovo` = Cura/Purificação e *Miar Fofo*; `GatoViraLixo` = Tampa de Lata por cargas, imune a sustos e único que *causa susto* com lata barulhenta; `GatoGorducho` = Guarda-Corpo de equipe + Contra-Ataque Elástico).
- **Consequências:** Separação exemplar entre Composição (atributos da raça) e Herança (comportamento único da classe), cumprindo integralmente o critério do edital contra classes apenas cosméticas.
