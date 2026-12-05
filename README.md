# Bolas de Pelo: Guerra dos Becos

> Jogo web de batalha tática por turnos em **TypeScript, HTML e CSS** — concebido como **paródia e homenagem aos JRPGs clássicos** estrelada por gatos de bairro — desenvolvido para a disciplina de **Programação Orientada a Objetos** (Curso de ADS — IFPI, Prof. Ely), evoluindo a partir da implementação original do exercício de revisão (`git tag baseline`).

---

## 1. Identificação

| Campo | Informação |
| :--- | :--- |
| **Nome do jogo** | **Bolas de Pelo: Guerra dos Becos** |
| **Instituição / Curso** | IFPI — Tecnologia em Análise e Desenvolvimento de Sistemas (ADS) |
| **Disciplina / Professor** | Programação Orientada a Objetos — Prof. Ely |
| **Integrante (Projeto Individual)** | Daniel Leite ([@Daniel-Leite-hub](https://github.com/Daniel-Leite-hub)) |
| **Repositório** | https://github.com/Daniel-Leite-hub/bolas-de-pelo |
| **Aplicação Publicada** | https://daniel-leite-hub.github.io/bolas-de-pelo/ *(deploy contínuo via GitHub Actions)* |

---

## 2. Descrição

**Bolas de Pelo: Guerra dos Becos** reimagina os clichês mais icônicos dos JRPGs (*Warrior of Light*, *Black Mage*, *Ninja*, *Dark Knight*, *White Mage*, *Armored Paladin* e o *Final Boss* de duas fases) no cotidiano bem-humorado de gatos disputando territórios em uma cidade pequena (rua das casas, área gramada, terreno baldio, pequeno córrego e a temida casa com cachorro).

O design do jogo segue os ensinamentos de **Masahiro Sakurai** (*Risk & Reward*, *Push & Pull*, clareza imediata e lutas rápidas de 3–5 turnos) combinados a referências como *Final Fantasy Tactics Advance*, *Dragon Quest VIII*, *Sora no Kiseki*, *Fire Emblem*, *Shin Megami Tensei IV*, *NieR Replicant*, *Dofus*, *FFXII*, *Yo-kai Watch* e *Unicorn Overlord*.

### Arquitetura e Princípios de POO
- **Separação rigorosa em camadas:** regras de negócio puras em `src/domain` (zero acoplamento com DOM/HTML), orquestração, persistência e porta multiplayer em `src/application`, e interface web em `src/ui`.
- **Encapsulamento estrito:** todos os atributos privados seguem o padrão `_nomeAtributo`; não existe `set vida` público (alterações ocorrem apenas via `receberDano()`, `recuperarVida()` e `descansarEntreAtos()` com invariantes protegidas).
- **Composição × Herança + Padrões de Projeto:**
  - **Composição (`RacaGato`):** as **6 Raças Reimaginadas** definem os **7 atributos iniciais** + uma **Peculiaridade Racial** (1 bônus real + 1 fraqueza cômica estilo Sakurai).
  - **Herança & Polimorfismo (`Gato`):** os **6 Jobs** + **`GatoChefe`** implementam comportamentos exclusivos (`override` + `super`) sem sobreposição mecânica.
  - **State Pattern:** `CicloDiaNoite` (`EstadoDia` ↔ `EstadoNoite`).
  - **Template Method:** `ElementoCenario` (`CarneNoVaral`, `LixeiraDoBeco`, `ArvoreDaPraca`, `MulherQueAlimentaGatos`).
  - **Strategy Pattern:** `EstrategiaIA` (`IAAgressiva`, `IATatica`, `IASuporte`) com previsão tática sabotável.
  - **Decorator Pattern:** `ModificadorCombateComposto` combinando `TerrenoCidade`, tensão crescente (*Hora da Ração*) e bônus de Relíquias.
  - **Factory & Port/Adapter:** `FabricaGatos`, `PersistenciaService` e `CanalPartida` (`CanalLocal` pronto para adaptador online).
- **Documentação Técnica Viva:**
  - [Game Design Document (docs/GDD.md)](docs/GDD.md)
  - [Registro de Decisões Técnicas — ADRs 001 a 015 (docs/decisoes-tecnicas.md)](docs/decisoes-tecnicas.md)
  - [Diário de Utilização de IA (docs/diario-ia.md)](docs/diario-ia.md)

---

## 3. Funcionalidades

### Status do Desenvolvimento (Incremental)
- [x] **Fase 0:** Repositório GitHub criado com código original da `Atividade Revisao 2` selado na tag `baseline`.
- [x] **Fase 1:** Infraestrutura web (`Vite + TypeScript strict + Vitest + GitHub Pages`) e hierarquia de exceções personalizadas (`DominioError`).
- [x] **Fase 2 (+ Refatoração 2.5):** Domínio completo de `Gato`, **6 Raças Reimaginadas** com trade-offs cômicos, **6 Jobs de Paródia JRPG + Chefão Don Bigode**, **4 Efeitos de Status**, **Pontos de Garra** e calibração de **lutas rápidas**.
- [x] **Fase 3 (Completa — Passos 3A, 3B, 3C + Blindagem Raça×Classe):** Formação 2×2 (`Esquadrao`), Ciclo Dia ↔ Noite, 4 Elementos Interativos, 5 Terrenos da Cidade, 6 Relíquias Passivas, IA Tática (com previsão para Lente Humana), **Pulo em Bando**, **Hora da Ração**, **4 Modos de Jogo** (`Duelo`, `Campanha Épica`, `5 Desafios Táticos` e `Multiplayer Solo/Equipe/Co-op`), `GerenciadorJogo`, `PersistenciaService`, `CanalPartida` e **matriz blindada de 13 combinações Raça×Classe** com `CombinacaoRacaClasseError` (**39 testes automatizados em 7 suítes**).
- [ ] **Fase 4 (Próxima):** Arte visual (13 variantes Raça+Classe + Don Bigode + 5 cenários + mapa), áudio retrô 8-bit (Web Audio API) e Interface Web completa (Offline-First + porta preparada para sala online).
- [ ] **Fase 5:** Polimento final, verificação E2E, revisão da documentação e selagem da tag `v1.0.0`.

### 3.1. As 6 Raças Reimaginadas (`RacaGato` — 7 Atributos, Trade-off e 13 Combinações Blindadas)
Calibradas para **batalhas rápidas** (`55–95 HP`, fórmula linear de Defesa `defesa × 0,35`), cada raça define sua lista **blindada no domínio** de classes permitidas (reduzindo de 36 para **13 combinações** de alta identidade; as 23 combinações proibidas lançam `CombinacaoRacaClasseError`):

| Raça | Vida | Garra | For | Def | Vel | Furt | Int | Classes Permitidas | Bônus Racial / Fraqueza Cômica |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- | :--- |
| **Vira-Lata (SRD)** | 72 | 2/5 | 18 | 10 | 13 | 13 | 13 | **Guerreiro**, **Fortaleza**, **Ninja** *(versátil — 3)* | **+20%** em curas / `Cochilo` dá `+2` pts (olho aberto) |
| **Bombaim (Gato Preto)** | 74 | 3/5 | 23 | 6 | 15 | 5 | 6 | **Cavaleiro Sombrio**, **Guerreiro** | Susto vira **Fúria** sem perder pts (*Coragem de Pantera*) / `Afiar` sem escudo |
| **Maine Coon** | 95 | 2/5 | 22 | 14 | 7 | 4 | 10 | **Fortaleza**, **Cavaleiro Sombrio** | **Imune** a empurrão de linha / `+15%` dano à distância |
| **Persa** | 80 | 2/6 | 13 | 16 | 6 | 8 | 17 | **Sacerdote**, **Mago Negro** | `Cochilo` cura **+12 HP** / `-10%` ataque básico (manicure) |
| **Siamês** | 60 | 2/5 | 16 | 6 | 20 | 19 | 15 | **Ninja**, **Mago Negro** | 1º ataque **+25%** dano / `+15%` dano corpo a corpo |
| **Sphynx** | 55 | 3/6 | 12 | 4 | 15 | 14 | 23 | **Mago Negro**, **Sacerdote** | **+20%** poder em Int / `+25%` Sangramento e `+15%` frio |

### 3.2. Os 6 Jobs de Paródia JRPG (Zero Sobreposição) + Chefão Final
| Classe (`src/domain/entities/`) | Paródia JRPG / Linha Ideal | Mecânica Exclusiva & Habilidade Especial |
| :--- | :--- | :--- |
| **`GuerreiroDaLuzDePoste`** | *Hero / Warrior of Light* (ex-`Guerreiro`) · Infantaria | **Quebra-Guarda:** `_bonusAtaque` via `super.atacar()` + *Corte da Espinha Sagrada* (2 pts) despedaça *Pelo Blindado* do alvo e ativa *Arrepiado*. |
| **`MagoNegroDeCaldeirao`** | *Black Mage / Hexer* (ex-`Mago`) · Retaguarda | **Superstição & Azar:** único especialista jogável em *Adoentado* (*Sexta-Feira 13* escala com Inteligência e ignora Defesa) + *Mau-Olhado* drena 1 Ponto de Garra + `afiarGarras` (+3 pts). |
| **`NinjaDoTelhado`** | *Ninja / Thief* · Furtivo | **Esquiva, Crítico & Inversão 180°:** esquiva e crítico escalando com Furtividade (+1 pt bônus *Press Turn* no crítico) + *Emboscada do Telhado* inverte `Infantaria ↔ Retaguarda` (respeitando *Peso Pesado*). |
| **`CavaleiroSombrioDoBeco`** | *Dark Knight / Berserker* · Infantaria | **Berserker Sanguinário:** único especialista jogável em *Arranhado* (`Sangramento` 10/turno) + força sobe até `+55%` conforme perde vida + dreno de vida respeitando `_vidaMaxima`. |
| **`SacerdoteDoSache`** | *White Mage / Cleric* · Retaguarda | **Curandeiro & Purificador:** único que cura aliados e remove debuffs com `_estoquePetiscos` (3 sachês, escala com Inteligência); no 1v1 lança *Miar Sagrado* (dano + auto-cura + 1 pt de retorno). |
| **`FortalezaDeLata`** | *Heavy Knight / Paladin* (na Lixeira!) · Infantaria | **Armadura de Lixeira & Susto:** *Tampa de Lata* com cargas (absorve 50%, recarregável em `afiarGarras`), **imune a sustos** (`override reagirAoSusto` fecha a tampa!) e único que **causa susto** jogando *Lata Sônica* (ou acha sardinha quando ferido). |
| **`GatoChefe` (Don Bigode)** | *Final Boss* (`Rei Demônio do Quarteirão`) · Infantaria | **2 Fases (`165 HP`):** desperta automaticamente a *Fase 2 (Fúria do Rei)* ao cair para `<= 50%` de vida, liberando *Miado do Rei Furioso* com sangramento e inversão de linha. |

### 3.3. Os 4 Modos de Jogo (`src/domain/modes/`)
1. **Duelo de Muro (`ModoDuelo` — 1v1 obrigatório no edital):** terreno da cidade + Dia/Noite + Cenário, suportando **vs IA**, **2 Jogadores Local** ou **Simulação IA vs IA** (estratégias configuráveis estilo *FFXII*).
2. **Campanha Épica — *A Jornada do Herói Felino* (`ModoCampanhaCidade` — 5 Atos):**
   - História melodramática em paródia de JRPG (diálogos curtos em **Olhar Felino** e **Olhar Humano**), **Recrutamento Progressivo** (`2 → 3 → 4` gatos), Draft `1 de 3` de **Relíquias Passivas** (`PetiscoReliquia`), **Soneca no Muro** (`50%`) entre atos, batalha final contra **Don Bigode (2 Fases)** e o **Epílogo do Dono chamando para comer**!
3. **Desafios Táticos — *5 Provas do Beco* (`ModoDesafiosTaticos`):**
   - 5 fases curadas de **Iniciante a Lendário** (*Quebra-Lata*, *Travessia do Perigo*, *Gelo e Sangue*, *A Arte da Sabotagem* e *O Despertar do Rei Demônio* com Don Bigode já em Fase 2 de Dia), com **Time Recomendado em 1 clique** ou time próprio e avaliação **Rank S / A / B**.
4. **Multiplayer (`ModoMultiplayer` + `CanalPartida`):**
   - **PvP Solo (1v1)**, **PvP em Equipe (Briga de Gangues 2×2)**, **Co-op em Equipe (2–4 jogadores dividindo o mesmo esquadrão contra IA/Chefão)** e **Simulação em Equipe**, mais hook de **Vizinhança Interativa** (`ContadorVotosVizinhanca` para até 40 espectadores).

### 3.4. Terrenos, Elementos Interativos, Status e Exceções
- **5 Terrenos (`src/domain/territories/`):** `RuaDasCasas` (sustos não-letais de trânsito ao cruzar corpo a corpo), `AreaGramada` (`+10` cura no Cochilo + bônus Infantaria), `TerrenoBaldio` (`+15%` furtivo/Retaguarda), `PequenoCorrego` (terreno frio que pune Sphynx, `-3` Velocidade na Infantaria, `+15%` distância e lava `Sangramento`) e `QuintalDoCachorro` (Rex late nas rodadas pares de Dia e dorme à Noite).
- **4 Elementos Disputáveis (`ElementoCenario`):** `CarneNoVaral`, `LixeiraDoBeco`, `ArvoreDaPraca` e `MulherQueAlimentaGatos` (*Dona Lurdes*, exclusiva do Dia).
- **4 Efeitos de Status (`EfeitoStatus`):** `SangramentoEffect` (*Arranhado*, 10 DoT direto), `DoenteEffect` (*Adoentado*, debuff puro sem DoT), `FuriaEffect` (*Arrepiado*, +30% atk) e `EscudoPeloEffect` (*Pelo Blindado*, -35% dano direto).
- **7 Exceções Personalizadas (`DominioError`):** `JogadorDuplicadoError`, `JogadorNaoEncontradoError`, `JogadorDerrotadoError`, `EnergiaInsuficienteError`, `BatalhaInvalidaError`, `AlvoInvalidoError` e `CombinacaoRacaClasseError`.

---

## 4. Diferenciais Criativos

1. **Paródia & Homenagem aos JRPGs (6 Raças × 6 Jobs + Jornada do Herói):** da *Sardinha Excalibur* à *Caixa de Papelão +1*, culminando na quebra épica do final da Campanha quando o dono chama os "inimigos mortais" para jantar!
2. **Economia Discreta de *Pontos de Garra* (`0–5` / `6`) + *Pulo em Bando* + *Hora da Ração*:** ritmo ágil com ataque de apoio automático na mesma fileira (`1x`/rodada), reposicionamento tático sem gastar turno (`1 pt`) e tensão crescente impedindo empates arrastados.
3. **Sistema Integrado de *Perspectiva do Bairro* (ADRs 008, 012 e 013):**
   - **Ciclo Dia ↔ Noite (2 rodadas):** altera curas, gatos noturnos, Dona Lurdes e o latido do cachorro Rex.
   - **Inversão de Flanco 180°:** habilidades viram `Infantaria ↔ Retaguarda` no meio da luta.
   - **Lente Felina ↔ Lente Humana:** alterna entre a saga épica e o humor cotidiano — revelando a **intenção exata sabotável da IA** (PvE) ou o **Radar do Bairro + Alerta de Ameaças Públicas** (PvP).
4. **Sustos do Bairro sem Violência (`reagirAoSusto()`):** carros/motos e latidos causam apenas sustos — evitáveis com `Furtividade`, bloqueados pela `FortalezaDeLata` ou convertidos em `Fúria` pelo gato `Bombaim (Gato Preto)`.
5. **Engenharia Documentada com ADRs:** 16 registros formais em [docs/decisoes-tecnicas.md](docs/decisoes-tecnicas.md) + arquitetura hexagonal pronta para sala online (`CanalPartida`).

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
    DominioError <|-- AlvoInvalidoError
    DominioError <|-- CombinacaoRacaClasseError

    class RacaGato {
        -_codigo: CodigoRacaGato
        -_vidaBase: number
        -_forcaBase: number
        -_defesaBase: number
        -_velocidadeBase: number
        -_furtividadeBase: number
        -_inteligenciaBase: number
        -_peculiaridade: PeculiaridadeRacial
        -_classesPermitidas: CodigoJobGato[]
        +permiteClasse(codigoJob)
        +validarClassePermitida(codigoJob)
    }

    class EfeitoStatus {
        <<abstract>>
        -_id: string
        -_tipo: TipoEfeitoStatus
        -_turnosRestantes: number
        +aoIniciarTurno(alvo: Gato)
        +modificarAtaque(valor: number)
        +modificarDanoRecebido(valor: number)
        +modificarCuraRecebida(valor: number)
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
        -_vida: number
        -_pontosHabilidade: number
        -_forca: number
        -_defesa: number
        -_velocidade: number
        -_furtividade: number
        -_inteligencia: number
        -_posicao: PosicaoFormacao
        +atacar(adversario: Gato)
        +executarApoioEmBando(alvo: Gato)
        +afiarGarras()
        +cochiloDaTarde(territorio)
        +reagirAoSusto(origem: string)
        +descansarEntreAtos(percentual: number)
        +receberDano(valor: number)
        +usarHabilidadeEspecial(alvo: Gato)*
    }

    Gato --> "1" RacaGato : possui
    Gato o-- "0..*" EfeitoStatus : sofre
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
        +validarAlvoParaAtacante(atacante, alvo)
        +reposicionarGato(gato, aliado?, gratis?)
        +obterParceiroDeLinha(gatoId)
    }
    Esquadrao o-- "1..4" Gato : organiza 2x2

    class CicloDiaNoite {
        -_estadoAtual: EstadoHorario
        +avancarRodada()
        +obterPrevisaoHumana()
    }
    class EstadoHorario {
        <<abstract>>
    }
    EstadoHorario <|-- EstadoDia
    EstadoHorario <|-- EstadoNoite
    CicloDiaNoite --> "1" EstadoHorario

    class ElementoCenario {
        <<abstract>>
        +interagir(gato, periodo, rng)
    }
    ElementoCenario <|-- CarneNoVaral
    ElementoCenario <|-- LixeiraDoBeco
    ElementoCenario <|-- ArvoreDaPraca
    ElementoCenario <|-- MulherQueAlimentaGatos

    class TerrenoCidade {
        <<abstract>>
        -_ciclo: CicloDiaNoite
        -_elementos: ElementoCenario[]
        +modificarDanoCausado(atacante, dano)
        +modificarVelocidadeTurno(gato)
        +aoRealizarAtaque(atacante, alvo)
        +processarFimDeRodada(gatos, rodada)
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

    class PetiscoReliquia {
        -_codigo: CodigoPetiscoReliquia
        -_bonusAtributos: BonusReliquia
        +aplicarEmGato(gato)
        +aplicarNoInicioDaBatalha(membros)
    }

    class ModoBatalha {
        <<abstract>>
        -_esquadraoA: Esquadrao
        -_esquadraoB: Esquadrao
        -_terreno: TerrenoCidade
        +executarComando(comando)
        +executarTurnoIA()
        +obterPainelLenteHumana(lado)
    }
    ModoBatalha --> "2" Esquadrao
    ModoBatalha --> "1" TerrenoCidade
    ModoBatalha --> "0..*" EstrategiaIA
    ModoBatalha --> "0..*" PetiscoReliquia
    ModoBatalha <|-- ModoDuelo
    ModoBatalha <|-- ModoMultiplayer
    ModoBatalha <|-- ModoDesafiosTaticos
    ModoBatalha <|-- BatalhaCampanha

    class ModoCampanhaCidade {
        -_esquadraoJogador: Esquadrao
        -_batalhaAtual: BatalhaCampanha
        +concluirAtoAtual()
        +escolherReliquia(codigo)
        +recrutarAliado(gato)
        +avancarParaProximoAto()
    }
    ModoCampanhaCidade *-- "1" BatalhaCampanha

    class GerenciadorJogo {
        -_gatos: Map
        -_persistencia: PersistenciaService
        +cadastrarGato(dados)
        +carregarElencoDemo()
        +obterRanking()
        +iniciarDuelo(id1, id2)
        +iniciarCampanha(ids)
        +iniciarDesafioTatico(codigo)
        +iniciarMultiplayer(subformato, idsA, idsB)
    }
    class CanalPartida {
        <<interface>>
        +conectar(sala, participante)
        +enviar(mensagem)
        +assinar(ouvinte)
    }
    CanalPartida <|.. CanalLocal
    GerenciadorJogo --> "1" PersistenciaService
    GerenciadorJogo ..> ModoBatalha : instancia
    GerenciadorJogo ..> ModoCampanhaCidade : instancia
```

---

## 6. Contribuições

Projeto desenvolvido individualmente com histórico progressivo no GitHub a partir da tag `baseline`:

| Integrante | GitHub | Responsabilidade | Principais Contribuições (Arquivos / Commits) |
| :--- | :--- | :--- | :--- |
| **Daniel Leite** | `@Daniel-Leite-hub` | Arquitetura, Mecânicas, Qualidade, Documentação & Publicação | **Baseline e CI/CD:** tag `baseline` (`6abeb1b`), setup Vite + TS strict (`noImplicitOverride`) + Vitest + GitHub Pages (`d77babd`).<br>**Exceções e Domínio 6×6:** `DominioError` + 6 exceções (`d2239d1`), classe abstrata `Gato`, 4 `EfeitoStatus`, 6 `RacaGato` com trade-offs e 6 Jobs JRPG + `GatoChefe` (`36c0bae` a `8691ae8`).<br>**Motor de Batalha e 4 Modos (Fase 3):** `Esquadrao` 2×2, `CicloDiaNoite`, 4 `ElementoCenario` e 5 `TerrenoCidade` (`7c22c7b`); `PetiscoReliquia`, `EstrategiaIA` (Lente Humana), **Pulo em Bando**, **Hora da Ração** e os 4 Modos incluindo **Campanha com Epílogo do Dono** e **5 Desafios Táticos** (`aed6fc1`); camada `src/application/` (`GerenciadorJogo`, `FabricaGatos`, `PersistenciaService`, `CanalPartida`) e limpeza do legado.<br>**Documentação Técnica:** `docs/GDD.md`, `docs/decisoes-tecnicas.md` (ADRs 001–014) e `docs/diario-ia.md`. |

---

## 7. Utilização de IA

Exemplos relevantes de uso incremental da IA com validação técnica (registro completo em [docs/diario-ia.md](docs/diario-ia.md)):

| Integrante | Prompt utilizado | Resultado e validação |
| :--- | :--- | :--- |
| **Daniel Leite** | *"Configure Vite + TypeScript strict + Vitest + GitHub Pages e crie uma hierarquia de exceções personalizadas seguindo o padrão `_nomeAtributo`."* | Criada `DominioError` com `Object.setPrototypeOf` (corrigindo `instanceof` em subclasses de `Error` no TS) e 6 exceções. Validado com `tsc --noEmit`, `vitest run` e `vite build`. |
| **Daniel Leite** | *"/grill-me: o jogo é paródia e homenagem aos JRPGs; enxugue para 6 raças reimaginadas com trade-offs únicos e 6 classes únicas adaptadas de clichês do gênero, calibrando para lutas rápidas."* | Definimos a ADR-011: 6 raças com `PeculiaridadeRacial` declarativa (bônus + fraqueza cômica estilo Sakurai), 6 Jobs JRPG renomeados 1:1 no código e calibração `55–95 HP` / Defesa `0,35×`. Validado com testes determinísticos (duelo de 3–5 turnos). |
| **Daniel Leite** | *"/grill-me sobre os modos de jogo: manter Duelo obrigatório, Campanha dramática com clichês da Jornada do Herói terminando com o dono chamando pra comer, fases com níveis de desafio e Multiplayer solo e em equipe."* | Definimos a ADR-013: `ModoDuelo`, `ModoCampanhaCidade` (5 atos + recrutamento progressivo + **Epílogo do Dono**), `ModoDesafiosTaticos` (5 provas com Rank S/A/B) e `ModoMultiplayer` (solo/equipe/co-op + Vizinhança Interativa), validados com testes determinísticos (incluindo correção de `-0` em `pontosDelta` no reposicionamento gratuito). |

---

## 8. Execução e Publicação

### Pré-requisitos
- Node.js `v20+` e npm.
- *(Nota para Windows PowerShell caso a política de scripts bloqueie `npm.ps1`: utilize `npm.cmd` no lugar de `npm`.)*

### Como executar localmente
```bash
# 1. Instalar dependências
npm install

# 2. Abrir o servidor de desenvolvimento web (Vite)
npm run dev

# 3. Verificar tipagem TypeScript (strict + noImplicitOverride)
npm run typecheck

# 4. Gerar build de produção
npm run build
```

### Como executar os testes automatizados
```bash
npm test
```

**Cenários automatizados atuais (39 testes em 7 suítes — Vitest):**
- `tests/excecoes.test.ts` (6 testes): herança, encapsulamento e captura polimórfica das 7 exceções em `DominioError` (incluindo `CombinacaoRacaClasseError`).
- `tests/gato-e-status.test.ts` (6 testes): 6 raças calibradas, todos os 6 pares de Bônus + Fraqueza Cômica racial, Defesa `0,35×`, Pontos de Garra, `reagirAoSusto`, exceções e diferenciação `Sangramento` × `Adoentado`.
- `tests/classes-base-evoluidas.test.ts` (3 testes): `GuerreiroDaLuzDePoste` (quebra de escudo + vantagem Infantaria) e `MagoNegroDeCaldeirao` (`Sexta-Feira 13`, bônus Sphynx `+20%` Inteligência e `Mau-Olhado`).
- `tests/classes-novas-e-chefe.test.ts` (6 testes): `NinjaDoTelhado` (incluindo imunidade *Peso Pesado* do Maine Coon), `CavaleiroSombrioDoBeco`, `SacerdoteDoSache`, `FortalezaDeLata`, simulação de ritmo rápido em duelo 1v1 e `GatoChefe` (**Don Bigode**, `165 HP` + Fase 2).
- `tests/formacao-ciclo-terrenos.test.ts` (5 testes): `Esquadrao` 2×2 (cobertura + `REPOSICIONAR` sem perder turno), `CicloDiaNoite` (virada a cada 2 rodadas), 4 `ElementoCenario` e regras específicas dos 5 `TerrenoCidade`.
- `tests/modos-e-ia.test.ts` (8 testes): Draft de `PetiscoReliquia`, previsão sabotável da `EstrategiaIA` na Lente Humana, **Pulo em Bando**, **Hora da Ração**, `ModoDuelo`, Campanha completa de 5 atos até o **Epílogo do Dono**, **5 Desafios Táticos** (incluindo Don Bigode Fase 2 e Rank S/A/B) e `ModoMultiplayer` Co-op + Vizinhança.
- `tests/gerenciador-e-persistencia.test.ts` (5 testes): `FabricaGatos` + Elenco Demo 6×6, **validação exaustiva dos 36 pares Raça×Classe (13 permitidos, 23 bloqueados por `CombinacaoRacaClasseError`)**, `GerenciadorJogo`, round-trip de `PersistenciaService` e `CanalLocal` + `ContadorVotosVizinhanca`.

### Publicação Online
- **URL publicada (GitHub Pages):** https://daniel-leite-hub.github.io/bolas-de-pelo/
- **Pipeline:** `.github/workflows/deploy.yml` executa automaticamente `npm test` e `npm run build` a cada push na branch `main` antes de publicar.
