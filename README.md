# Bolas de Pelo: Guerra dos Becos

> Jogo tático de batalha por turnos em **TypeScript, HTML e CSS** (com **pixel art 32-bit**, **áudio 100% procedural Web Audio API** e distribuição **dual Web + Desktop Windows 11**) — concebido como **homenagem aos RPGs táticos clássicos** estrelada por gatos de bairro — desenvolvido para a disciplina de **Programação Orientada a Objetos** (Curso de ADS — IFPI, Prof. Ely), evoluindo a partir do exercício de revisão original (`git tag baseline`).

---

## 1. Identificação

| Campo | Informação |
| :--- | :--- |
| **Nome do jogo** | **Bolas de Pelo: Guerra dos Becos** (`v1.0.0`) |
| **Instituição / Curso** | IFPI — Tecnologia em Análise e Desenvolvimento de Sistemas (ADS) |
| **Disciplina / Professor** | Programação Orientada a Objetos — Prof. Ely |
| **Integrante (Projeto Individual)** | Daniel Leite ([@Daniel-Leite-hub](https://github.com/Daniel-Leite-hub)) |
| **Repositório** | https://github.com/Daniel-Leite-hub/bolas-de-pelo |
| **Versão Web Oficial (GitHub Pages)** | https://daniel-leite-hub.github.io/bolas-de-pelo/ *(deploy contínuo via GitHub Actions)* |
| **Versão Desktop Windows 11** | https://github.com/Daniel-Leite-hub/bolas-de-pelo/releases/tag/v1.0.0 *(Instalador NSIS `.exe` + Portável `.zip`)* |

---

## 2. Descrição

**Bolas de Pelo: Guerra dos Becos** transforma o cotidiano bem-humorado de gatos disputando territórios em uma cidade pequena (*Rua das Casas*, *Área Gramada*, *Terreno Baldio*, *Pequeno Córrego* e o temido *Quintal da Casa com Cachorro*) em uma aventura tática por turnos completa — com exploração top-down (`2560×1440`), **6 minigames de bairro**, **5 missões secundárias (*Causos do Quarteirão*)**, **menu de Formação 2×2 & Artefatos**, **19 NPCs**, **16 títulos/medalhas oficiais** e batalha final em duas fases contra **Don Bigode**.

O design do jogo segue os pilares de **Masahiro Sakurai** (*Risk & Reward*, *Push & Pull*, clareza imediata e lutas rápidas de 3–5 turnos) e foi construído com **zero dependências de runtime** (100% offline-first).

### Arquitetura e Princípios de POO
- **Separação rigorosa em camadas:**
  - `src/domain/`: regras de negócio puras (**zero DOM, zero Audio, zero Tauri**) — entidades, efeitos, formação, combos, territórios, narrativa, mapa top-down, minigames, missões e modos de batalha.
  - `src/application/`: orquestração (`GerenciadorJogo`, `ControladorProgressoJogo`), fábrica (`FabricaGatos`), persistência versionada (`PersistenciaService`) e porta hexagonal de multiplayer (`CanalPartida` / `CanalLocal`) — **zero `instanceof` em `src/domain/` e `src/application/`**.
  - `src/ui/`: interface Web tipada sem `innerHTML` e sem `alert()`/`confirm()`/`prompt()`, code-splitting por view via `dynamic import()`, zero `instanceof` em `src/ui/battle/` e `src/ui/vfx/`, motor VFX Canvas (`18` spritesheets RGBA) e áudio 100% procedural Web Audio API (`11` BGMs, `58` SFX, `19` perfis de voz).
  - `src-tauri/`: casca desktop **Tauri v2 + WebView2** completamente isolada fora de `src/` (`ADR-018`).
- **Encapsulamento estrito:** todos os atributos privados seguem `_nomeAtributo`; **não existe `set vida` público** (alterações ocorrem apenas via `receberDano()`, `recuperarVida()`, `descansarEntreAtos()` e `definirBonusReliquias()` com proteção contra *drift* de atributos e cura gratuita).
- **Composição × Herança + Padrões de Projeto:**
  - **Composição (`RacaGato`):** 6 raças definem os 7 atributos iniciais + **Peculiaridade Racial** (1 bônus real + 1 fraqueza cômica) + lista blindada de classes permitidas.
  - **Herança & Polimorfismo:** `Gato` (6 Jobs + `GatoChefe`), `EfeitoStatus` (4 status), `TerrenoCidade` (5 terrenos), `ElementoCenario` (4 elementos), `ModoBatalha` (5 modos), `EstrategiaIA` (3 IAs), `MinigameBairro` (6 minigames), `ObjetivoMissao` (3 objetivos) e `DominioError` (8 exceções).
  - **State Pattern:** `CicloDiaNoite` (`EstadoDia` ↔ `EstadoNoite`).
  - **Template Method:** `ElementoCenario` e `MinigameBairro`.
  - **Strategy Pattern:** `EstrategiaIA` (`IAAgressiva`, `IATatica`, `IASuporte`) com previsão sabotável.
  - **Decorator Pattern:** `ModificadorCombateComposto` (terreno + *Hora da Ração* + relíquias).
  - **Memento Pattern:** `SnapshotEstadoTreinoGato` (checkpoint pré-treino sem punição em combates amigáveis).
  - **Factory & Ports/Adapters:** `FabricaGatos`, `FabricaMinigames`, `FabricaMissoesSecundarias` e `CanalPartida` (`CanalLocal` pronto para adaptador remoto em `v1.1+`).
- **Documentação Técnica:**
  - [Game Design Document (`docs/GDD.md`)](docs/GDD.md)
  - [Registro de Decisões Técnicas — ADRs 001 a 018 (`docs/decisoes-tecnicas.md`)](docs/decisoes-tecnicas.md)
  - [Diário de Utilização de IA (`docs/diario-ia.md`)](docs/diario-ia.md)
  - [Índice Mestre do Planejamento Modular (`docs/planejamento/00-INDICE-MESTRE.md`)](docs/planejamento/00-INDICE-MESTRE.md)

---

## 3. Funcionalidades (`v1.0.0` Integrada)

### Status das Fases
- [x] **Fase 0:** Repositório GitHub criado com o código original selado em `git tag baseline` (`6abeb1b`).
- [x] **Fase 1:** Infraestrutura `Vite + TypeScript strict + Vitest + GitHub Pages` e hierarquia `DominioError`.
- [x] **Fase 2 (+ Refatoração 2.5):** `Gato`, **6 Raças** com trade-offs cômicos, **6 Jobs únicos + Chefe Don Bigode**, **4 Status**, **Pontos de Garra** e migração `laranja` → `bombaim` (`ADR-016`).
- [x] **Fase 3:** Formação `2×2` (`Esquadrao`), Ciclo `Dia ↔ Noite`, 4 `ElementoCenario`, 5 `TerrenoCidade`, 6 `PetiscoReliquia`, `EstrategiaIA`, **Pulo em Bando**, **Hora da Ração**, 4 modos base, `GerenciadorJogo`, `PersistenciaService`, `CanalPartida` e **matriz blindada de 13 combinações Raça × Classe** (`CombinacaoRacaClasseError`).
- [x] **Ondas 1–3.5 (Planejamento & Arte):** `15/15` módulos planejados e **`180/180` PNGs pixel art 32-bit otimizados sem perdas (`40,16 MB` — `manifest.json` SHA-256 `ba4684aff7c4147f...`)**.
- [x] **Fase 4 (Implementação Completa):** Narrativa (`19` NPCs + `6` combos duplos nomeados), Mapa-Múndi top-down `2560×1440` (`23` POIs, filinha `1→4`), **6 Minigames**, **5 Missões Secundárias**, fonte local `Silkscreen .woff2`, áudio procedural Web Audio (`11` BGMs, `58` SFX), motor VFX Canvas (`18` spritesheets), interface Web completa e empacotamento **Windows 11 Desktop (Tauri v2)**.
- [x] **Fase 5 (QA E2E, Polimento & Entrega `v1.0.0`):** Fix global `[hidden]`, balada felina por 3 formantes paralelos na *Serenata do Telhado*, limpeza de referências externas visíveis na UI, **Menu Formação 2×2 & Artefatos** em Campanha/Desafios/Multiplayer, toasts POO com nomes de classe não minificados, responsividade `1280×720` e `960×600` verificada em E2E ao vivo (`0` erros de console/rede), eliminação total de `instanceof` no domínio/aplicação, `ValidacaoDominioError`, subcontroladores coesos, code-splitting por view (`vite build` sem alertas de chunk > 500 kB) e **96 testes em 15 suítes**.

### 3.1. As 6 Raças (`RacaGato` — 7 Atributos e 13 Combinações Blindadas)
Das 36 combinações possíveis (`6 × 6`), exatamente **13 são permitidas** no domínio; as **23 proibidas** lançam `CombinacaoRacaClasseError` (testável na própria matriz clicando nos cadeados 🔒 em *Meus Gatos*):

| Raça | Vida | Garra | For | Def | Vel | Furt | Int | Classes Permitidas | Bônus Racial / Fraqueza Cômica |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- | :--- |
| **Vira-Lata (SRD)** | 72 | 2/5 | 18 | 10 | 13 | 13 | 13 | **Guerreiro**, **Fortaleza**, **Ninja** *(3)* | **+20%** em curas / `Cochilo` dá `+2` pts (olho aberto) |
| **Bombaim (Gato Preto)** | 74 | 3/5 | 23 | 6 | 15 | 5 | 6 | **Cavaleiro Sombrio**, **Guerreiro** *(2)* | Susto vira **Fúria** sem perder pts / `Afiar` sem escudo |
| **Maine Coon** | 95 | 2/5 | 22 | 14 | 7 | 4 | 10 | **Fortaleza**, **Cavaleiro Sombrio** *(2)* | **Imune** a empurrão de linha / `+15%` dano à distância |
| **Persa** | 80 | 2/6 | 13 | 16 | 6 | 8 | 17 | **Sacerdote**, **Mago Negro** *(2)* | `Cochilo` cura **+12 HP** / `-10%` ataque básico |
| **Siamês** | 60 | 2/5 | 16 | 6 | 20 | 19 | 15 | **Ninja**, **Mago Negro** *(2)* | 1º ataque **+25%** dano / `+15%` dano corpo a corpo |
| **Sphynx** | 55 | 3/6 | 12 | 4 | 15 | 14 | 23 | **Mago Negro**, **Sacerdote** *(2)* | **+20%** poder em Int / `+25%` Sangramento e `+15%` frio |

### 3.2. Os 6 Jobs Únicos + Chefão Final (`src/domain/entities/`)
| Classe | Linha Ideal | Mecânica Exclusiva & Habilidade Especial |
| :--- | :---: | :--- |
| **`GuerreiroDaLuzDePoste`** | Infantaria | Bônus via `super.atacar()`; *Corte da Espinha Sagrada* (2 🐾) quebra *Pelo Blindado* e ativa *Arrepiado*. |
| **`MagoNegroDeCaldeirao`** | Retaguarda | Único especialista jogável em *Adoentado* (*Sexta-Feira 13* escala com Inteligência e ignora Defesa) + *Mau-Olhado* drena 1 🐾. |
| **`NinjaDoTelhado`** | Furtivo | Esquiva e crítico (+1 🐾 bônus de ritmo); *Emboscada do Telhado* atravessa cobertura e inverte `Infantaria ↔ Retaguarda`. |
| **`CavaleiroSombrioDoBeco`** | Infantaria | Único especialista jogável em *Arranhado* (`10` dano direto/turno) + até `+55%` ataque ferido + dreno de vida. |
| **`SacerdoteDoSache`** | Retaguarda | Único curandeiro/purificador de aliados (`3` sachês por luta); contra inimigos lança *Miar Sagrado* (dano + auto-cura + retorno de 1 🐾). |
| **`FortalezaDeLata`** | Infantaria | *Tampa de Lata* absorve 50% por carga, **imune a sustos** e único que **causa susto** com *Lata Sônica* (ou acha sardinha quando ferido). |
| **`GatoChefe` (Don Bigode)** | Infantaria | **2 Fases (`165 HP`):** desperta *Fúria do Rei* aos `<= 50%` HP com *Miado do Rei Furioso* (sangramento + inversão de linha). |

### 3.3. Modos de Jogo, Minigames, Causos e Formação
1. **Campanha da Cidade (`ModoCampanhaCidade`):** Prólogo na Varanda com *Rei Ronrom I*, recrutamento na *Taverna do Leite Morno* (*Dona Mimi*, `1 → 4` gatos), **Mapa-Múndi top-down `2560×1440`** (`WASD`/setas/clique, `Shift` corre, `Tab` Viagem Rápida, `F`/`I` Formação & Artefatos), **5 Atos**, Draft `1 de 3` de `PetiscoReliquia`, *Soneca no Muro* (`50%`), *Fuga pra Varanda* (zero Game Over punitivo), **5 Causos do Quarteirão** (incluindo a *Trégua de Chrono* na Rodada 2) e **Epílogo progressivo** com créditos do elenco real de pets.
2. **Duelo de Muro (`ModoDuelo` — 1v1 obrigatório):** *vs IA*, *2 Jogadores Local (Hotseat)*, *Simulação IA vs IA* e *Luta Rápida Aleatória*.
3. **Desafios Táticos (`ModoDesafiosTaticos` — 5 Provas):** *Quebra-Lata*, *Travessia do Perigo*, *Gelo e Sangue*, *A Arte da Sabotagem* e *O Despertar do Rei Demônio* (Don Bigode Fase 2 VIP), com *Time Recomendado*, *Meu Esquadrão*, preparo de **Formação & Artefatos** e **Rank S / A / B**.
4. **Multiplayer Local (`ModoMultiplayer` + `CanalLocal` — `ADR-017`):** *Solo 1v1 (PvP)*, *Gangues 2×2 (PvP)*, *Co-op 2–4P vs IA* e *IA vs IA (Táticas)*, presets `Gangue do Beco` e `Corte Don Bigode`, **Formação & Artefatos** por equipe e **Vizinhança Interativa** (opt-in, Rodada 2+, cooldown 2 rodadas, limite 3/3, sem repetição consecutiva). *Adaptador online remoto sobre `CanalPartida` reservado para `v1.1+`.*
5. **6 Minigames do Bairro (`src/domain/minigames/`):** *Corrida das Latas*, *Templo do Ferro do Mestre Malhado*, *Vigília da Soneca*, *Rebatida de Beco*, *Serenata do Telhado* (`32s`, 26 notas com síntese vocal felina) e *Pesca no Córrego de 20 cm* — jogáveis no Hub (`3×2`) ou na Campanha (gerando `BonusPreLuta` em slot único).
6. **Menu Formação 2×2 & Artefatos (`ModalFormacaoArtefatos`):** reorganiza `Infantaria ↔ Retaguarda` por clique, define **👑 Líder** da filinha, mostra preview de **6 Combos Duplos** / **Pulo em Bando** e equipa/desequipa as 6 `PetiscoReliquia` com deltas ao vivo.
7. **8 Exceções Personalizadas (`DominioError`):** `JogadorDuplicadoError`, `JogadorNaoEncontradoError`, `JogadorDerrotadoError`, `EnergiaInsuficienteError`, `BatalhaInvalidaError`, `ValidacaoDominioError`, `AlvoInvalidoError` e `CombinacaoRacaClasseError` — exibidas via `ToastService` (`8/8`) com nome de classe preservado mesmo após minificação.

---

## 4. Diferenciais Criativos

1. **Sistema de *Perspectiva do Bairro*:** unifica **Ciclo Dia ↔ Noite** (a cada 2 rodadas), **Inversão de Flanco 180°** e **Lente Felina ↔ Humana (`L`)** (alternando narrativa épica × humor cotidiano, revelando intenção sabotável da IA no PvE e Radar do Bairro no PvP).
2. **Sustos do Bairro sem Violência (`reagirAoSusto()`):** carros, motos e latidos de **Chrono** nunca ferem nem atropelam gatos — geram apenas sustos evitáveis por `Furtividade`, bloqueados pela `FortalezaDeLata` ou convertidos em `Fúria` pelo `Bombaim`.
3. **Áudio 100% Procedural (Web Audio API):** zero arquivos `.mp3`/`.wav` externos — `11` BGMs com *lookahead*, `58` SFX, `19` vozes de NPCs e sintetizador de miado por **3 formantes paralelos** (`agendarVozMiadoGato`) na *Serenata do Telhado*.
4. **Pipeline Lossless de Pixel Art (`180/180` PNGs):** otimização auditada com `pyoxipng` + prova pixel-a-pixel SHA-256 (`scripts/otimizar_pngs_lossless.py --check`, `40,16 MB`, carregamento sob demanda por cena).
5. **Distribuição Dual Web + Windows 11 (`ADR-018`):** um único codebase alimenta o GitHub Pages (`base: "/bolas-de-pelo/"`) e o app nativo Windows 11 via Tauri v2 (`base: "/"`).

---

## 5. Diagrama de Classes (Domínio e Aplicação)

```mermaid
classDiagram
    class DominioError {
        <<abstract>>
        -_codigo: string
        -_titulo: string
    }
    DominioError <|-- JogadorDuplicadoError
    DominioError <|-- JogadorNaoEncontradoError
    DominioError <|-- JogadorDerrotadoError
    DominioError <|-- EnergiaInsuficienteError
    DominioError <|-- BatalhaInvalidaError
    DominioError <|-- ValidacaoDominioError
    DominioError <|-- AlvoInvalidoError
    DominioError <|-- CombinacaoRacaClasseError

    class RacaGato {
        -_codigo: CodigoRacaGato
        -_peculiaridade: PeculiaridadeRacial
        -_classesPermitidas: CodigoJobGato[]
        +permiteClasse(codigoJob)
        +validarClassePermitida(codigoJob)
    }

    class EfeitoStatus {
        <<abstract>>
        -_id: string
        -_turnosRestantes: number
        +aoIniciarTurno(alvo: Gato)
    }
    EfeitoStatus <|-- SangramentoEffect
    EfeitoStatus <|-- DoenteEffect
    EfeitoStatus <|-- FuriaEffect
    EfeitoStatus <|-- EscudoPeloEffect

    class Gato {
        <<abstract>>
        -_id: number
        -_nome: string
        -_raca: RacaGato
        -_atributosBase: Required~BonusReliquia~
        -_vida: number
        -_pontosHabilidade: number
        -_posicao: PosicaoFormacao
        -_npcId: CodigoNpc
        +atacar(adversario: Gato)
        +definirBonusReliquias(lista)
        +criarSnapshotTreino()
        +restaurarSnapshotTreino(snap)
        +reagirAoSusto(origem: string)
        +selecionarAlvoPreferencialEspecial(alvos)
        +consumirEventoPosDano()
        +usarHabilidadeEspecial(alvo: Gato)*
    }
    Gato --> "1" RacaGato
    Gato o-- "0..*" EfeitoStatus
    Gato <|-- GuerreiroDaLuzDePoste
    Gato <|-- MagoNegroDeCaldeirao
    Gato <|-- NinjaDoTelhado
    Gato <|-- CavaleiroSombrioDoBeco
    Gato <|-- SacerdoteDoSache
    Gato <|-- FortalezaDeLata
    Gato <|-- GatoChefe

    class Esquadrao {
        -_nome: string
        -_membros: Gato[]
        +reposicionarGato(gato, aliado?, gratis?)
        +definirPosicaoMembro(id, destino)
        +trocarOrdemMembros(idA, idB)
        +definirLider(id)
        +inverterFormacaoLivre()
        +aplicarAutoFormacaoIdeal()
    }
    Esquadrao o-- "1..4" Gato

    class TerrenoCidade {
        <<abstract>>
        -_ciclo: CicloDiaNoite
        -_elementos: ElementoCenario[]
    }
    TerrenoCidade *-- "1" CicloDiaNoite
    TerrenoCidade o-- "1..*" ElementoCenario
    TerrenoCidade <|-- RuaDasCasas
    TerrenoCidade <|-- AreaGramada
    TerrenoCidade <|-- TerrenoBaldio
    TerrenoCidade <|-- PequenoCorrego
    TerrenoCidade <|-- QuintalDoCachorro

    class EstrategiaIA {
        <<abstract>>
        +escolherAcao(contexto)*
        +preverProximaAcao(contexto)
    }
    EstrategiaIA <|-- IAAgressiva
    EstrategiaIA <|-- IATatica
    EstrategiaIA <|-- IASuporte

    class ModoBatalha {
        <<abstract>>
        +executarComando(comando)
        +obterPrevisaoTimeline(qtd)
        +proximoReposicionarEhGratis(lado)
    }
    ModoBatalha *-- "1" ResolvedorAcoesBatalha
    ModoBatalha *-- "1" AnalisadorLenteHumana
    ModoBatalha --> "2" Esquadrao
    ModoBatalha --> "1" TerrenoCidade
    ModoBatalha --> "0..*" EstrategiaIA
    ModoBatalha --> "0..*" PetiscoReliquia
    ModoBatalha <|-- ModoDuelo
    ModoBatalha <|-- ModoMultiplayer
    ModoBatalha <|-- ModoDesafiosTaticos
    ModoBatalha <|-- BatalhaCampanha
    ModoBatalha <|-- BatalhaMissaoSecundaria

    class MinigameBairro {
        <<abstract>>
        +iniciar()
        +avancarTempo(deltaMs)
        +processarComando(comando)
        +obterResultado()
    }
    MinigameBairro <|-- CorridaLatasMinigame
    MinigameBairro <|-- TreinoMalhadoMinigame
    MinigameBairro <|-- VigiliaSonecaMinigame
    MinigameBairro <|-- RebatidaBecoMinigame
    MinigameBairro <|-- SerenataTelhadoMinigame
    MinigameBairro <|-- PescaCorregoMinigame

    class ObjetivoMissao {
        <<abstract>>
        +avaliarEvento(evento)*
    }
    ObjetivoMissao <|-- ObjetivoMinigame
    ObjetivoMissao <|-- ObjetivoCombateTatico
    ObjetivoMissao <|-- ObjetivoInteracaoNpc
    MissaoSecundaria *-- "1..*" ObjetivoMissao
    GerenciadorMissoes *-- "5" MissaoSecundaria

    class ModoCampanhaCidade {
        -_esquadraoJogador: Esquadrao
        -_reliquias: GerenciadorReliquiasCampanha
        -_bonusPreLuta: ControladorBonusPreLuta
        -_controladorMissoes: ControladorMissoesCampanha
        +escolherReliquia(codigo)
        +alternarReliquiaEquipada(codigo)
        +definirLiderEsquadrao(id)
        +trocarMembroNaTaverna(idSaindo, entrando)
    }
    ModoCampanhaCidade *-- "1" ExploracaoBairro
    ModoCampanhaCidade *-- "1" GerenciadorMissoes
    ModoCampanhaCidade *-- "1" GerenciadorReliquiasCampanha
    ModoCampanhaCidade *-- "1" ControladorBonusPreLuta
    ModoCampanhaCidade *-- "1" ControladorMissoesCampanha
    ExploracaoBairro --> "1" PlantaBairro

    class GerenciadorJogo {
        -_gatos: Map
        -_persistencia: PersistenciaService
        -_progresso: ControladorProgressoJogo
        +cadastrarGato(dados)
        +atualizarGato(id, dados)
        +obterTitulosDesbloqueados()
        +iniciarCampanha(ids)
        +iniciarDesafioTatico(cod, ids?, nome?, opcoes?)
        +iniciarMultiplayer(sub, idsA, idsB, opcoes?)
    }
    CanalPartida <|.. CanalLocal
    GerenciadorJogo *-- "1" ControladorProgressoJogo
    GerenciadorJogo --> "1" PersistenciaService
    GerenciadorJogo ..> ModoBatalha
    GerenciadorJogo ..> ModoCampanhaCidade
    GerenciadorJogo ..> CatalogoCombos
    GerenciadorJogo ..> FabricaMinigames
```

---

## 6. Contribuições

Projeto desenvolvido individualmente com histórico progressivo em português a partir da tag `baseline`:

| Integrante | GitHub | Responsabilidade | Principais Contribuições |
| :--- | :--- | :--- | :--- |
| **Daniel Leite** | `@Daniel-Leite-hub` | Arquitetura POO, Game Design, Direção de Arte, Áudio, UI, QA & Release | **Baseline & Infra:** tag `baseline` (`6abeb1b`), Vite + TS strict + Vitest + GitHub Pages.<br>**Domínio & Modos (Fases 2–3):** `DominioError` (7 exceções), `Gato` + 6 `RacaGato` (13 combinações blindadas, `ADR-016` `bombaim`), 6 Jobs + `GatoChefe`, `Esquadrao` `2×2`, `CicloDiaNoite`, 5 terrenos, 4 elementos, 6 `PetiscoReliquia`, 3 `EstrategiaIA`, 4 modos, `PersistenciaService` e `CanalPartida`.<br>**Planejamento & Arte (`15` módulos / `180` PNGs):** `docs/planejamento/00–15`, `public/assets/manifest.json` e otimização lossless `pyoxipng`.<br>**Onda 4 (`11acf21`–`f6b7865`):** narrativa (`19` NPCs), combos, mapa top-down `2560×1440`, 6 minigames, 5 causos, `AssetResolver`, áudio Web Audio (`11` BGMs / `58` SFX), motor VFX, views Web completas e casca **Windows 11 Tauri v2**.<br>**Onda 5 (`124fea2`):** QA E2E ao vivo, fix `[hidden]`, balada felina por 3 formantes, limpeza de referências visíveis, menu **Formação 2×2 & Artefatos**, `ToastService` sem minificação, responsividade `960×600` e entrega `v1.0.0`. |

---

## 7. Utilização de IA

Exemplos relevantes do uso incremental de IA com validação técnica (registro completo em [docs/diario-ia.md](docs/diario-ia.md)):

| Integrante | Prompt / Solicitação | Resultado e Validação |
| :--- | :--- | :--- |
| **Daniel Leite** | *"Configure Vite + TypeScript strict + Vitest + GitHub Pages e crie uma hierarquia de exceções personalizadas seguindo o padrão `_nomeAtributo`."* | Criada `DominioError` + 7 exceções (incluindo `CombinacaoRacaClasseError`). Validado com `tsc --noEmit`, Vitest e `ToastService` preservando nomes de classe não minificados no bundle de produção. |
| **Daniel Leite** | *"/grill-me: enxugue para 6 raças reimaginadas com trade-offs únicos e 6 classes únicas, calibrando para lutas rápidas."* | `ADR-011` e `ADR-015`: 6 raças × 6 Jobs (13 combinações válidas, 23 bloqueadas), `55–95 HP` e Defesa `0,35×`, validados em testes determinísticos. |
| **Daniel Leite** | *"Nos mini games mesmo apertando para começar essa tela não some" + "O mini game de musica deve ter uma musica inspirada em balada dramática em som de gatos."* | Diagnosticado e corrigido bug sistêmico de especificidade CSS em `[hidden]` (`display: none !important`) e implementada síntese vocal felina por 3 formantes paralelos (`agendarVozMiadoGato`) sincronizada às 26 notas da *Serenata do Telhado*. |
| **Daniel Leite** | *"Quero um menu para configurar a formação e equipar os artefatos."* | Criado `ModalFormacaoArtefatos` reutilizável em Campanha (`F`/`I`, HUD e pré-chefe), Desafios e Multiplayer, com `Gato.definirBonusReliquias()` reversível sem *drift* nem *exploit* de HP e 4 novos testes unitários. |

---

## 8. Execução, Testes e Publicação

### Pré-requisitos
- **Web:** Node.js `v20+` e npm *(no Windows PowerShell, se a política de scripts bloquear `npm.ps1`, use `npm.cmd`)*.
- **Desktop Windows 11 (opcional, para compilar localmente):** Rust stable (`cargo`) + Microsoft Edge WebView2.
- **Auditoria de PNGs (opcional):** Python 3 + `pyoxipng` / `Pillow`.

### Comandos principais
```bash
# Instalar dependências
npm install

# Servidor de desenvolvimento Web
npm run dev

# Checagem estrita de tipos TypeScript
npm run typecheck

# Build de produção Web (base: "/bolas-de-pelo/")
npm run build

# Build de produção Desktop (base: "/")
npm run build:desktop

# Empacotar instalador Windows 11 (Tauri v2 + NSIS)
npm run desktop:build -- --bundles nsis

# Validar integridade lossless dos 180/180 PNGs e manifest.json
npm run assets:check
```

### Testes automatizados (**96 testes em 15 suítes — Vitest**)
```bash
npm test
```

| Suíte (`tests/`) | Testes | Cobertura Principal |
| :--- | :---: | :--- |
| `excecoes.test.ts` | 7 | Herança, encapsulamento e captura polimórfica das 8 exceções `DominioError` (incl. `ValidacaoDominioError`) |
| `gato-e-status.test.ts` | 6 | 6 raças, peculiaridades, Defesa `0,35×`, Pontos de Garra, `reagirAoSusto`, status |
| `classes-base-evoluidas.test.ts` | 3 | `GuerreiroDaLuzDePoste` e `MagoNegroDeCaldeirao` |
| `classes-novas-e-chefe.test.ts` | 6 | `NinjaDoTelhado`, `CavaleiroSombrioDoBeco`, `SacerdoteDoSache`, `FortalezaDeLata`, `GatoChefe` |
| `formacao-ciclo-terrenos.test.ts` | 5 | `Esquadrao` `2×2`, `CicloDiaNoite`, 4 elementos e 5 terrenos (incl. Chrono) |
| `formacao-e-artefatos.test.ts` | 4 | Recálculo reversível anti-exploit em `Gato`, formação fora de combate, Campanha/Desafios/Multiplayer |
| `modos-e-ia.test.ts` | 8 | Relíquias, IA tática, *Pulo em Bando*, *Hora da Ração*, 4 modos e Vizinhança |
| `upgrades-dominio-4-1.test.ts` | 7 | Narrativa (`19` NPCs), `CatalogoCombos`, `npcId` no domínio, ganchos polimórficos de IA/pós-dano e Trégua de Chrono |
| `mapa-bairro.test.ts` | 5 | `PlantaBairro` (`23` POIs, barreiras) e `ExploracaoBairro` (filinha 4 vias, AABB, Viagem Rápida) |
| `minigames.test.ts` | 8 | `MinigameBairro` + 6 subclasses, Ranks `B/A/S` e invariante zero-atropelamento |
| `missoes-e-campanha-dq3.test.ts` | 7 | Prólogo, Taverna sem duplicar relíquias, 5 Causos, *Fuga pra Varanda* e Epílogo |
| `gerenciador-e-persistencia.test.ts` | 8 | Matriz `6×6` (`13` válidas / `23` bloqueadas), persistência `v1`, `16/16` títulos oficiais |
| `asset-resolver-e-arena-layout.test.ts` | 8 | `AssetResolver` (`180/180` PNGs com `BASE_URL`) e `ArenaLayoutConfig` |
| `audio-e-vfx.test.ts` | 11 | `11` BGMs (incl. balada felina `26/26` notas), `58` SFX, `19` vozes e `SequenciadorCombate` |
| `toast-service.test.ts` | 3 | Mapeamento exaustivo `8/8` de `DominioError` no `ToastService` |

### Publicação Web (GitHub Pages)
- **URL ao vivo:** https://daniel-leite-hub.github.io/bolas-de-pelo/
- **Pipeline:** `.github/workflows/deploy.yml` executa `npm test` e `npm run build` a cada push na branch `main`.

### Download Desktop — Windows 11 (GitHub Releases)
- **Página da Release:** https://github.com/Daniel-Leite-hub/bolas-de-pelo/releases/tag/v1.0.0
- **Artefatos oficiais (compilados automaticamente via `.github/workflows/release-windows.yml`):**
  - **Instalador NSIS (`.exe`):** `bolas-de-pelo-1.0.0-windows-x64-setup.exe` — instalação para o usuário atual (`currentUser`) com atalho no Menu Iniciar.
  - **Portável (`.zip`):** `bolas-de-pelo-1.0.0-windows-x64-portavel.zip` — extraia e execute `bolas-de-pelo.exe` (sem privilégios de administrador, ideal para laboratórios do IFPI).
  - **Verificação:** `SHA256SUMS.txt`.
- **Atalhos:** `F11` (Tela Cheia) · `M` (Mudo) · `L` (Lente Felina ↔ Humana) · `Tab` (Mapa / Viagem Rápida) · `F` / `I` (Formação & Artefatos na Campanha) · `Esc` (Fechar modais).
- **Onde o progresso é salvo:** `%LOCALAPPDATA%\com.danielleite.bolasdepelo\` (100% offline).
- **Aviso do Windows SmartScreen:** por ser um projeto acadêmico aberto sem certificado digital pago, o Windows pode exibir *"O Windows protegeu o computador"* na primeira execução. Clique em **Mais informações → Executar assim mesmo**.
