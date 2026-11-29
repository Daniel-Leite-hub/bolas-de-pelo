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

**Bolas de Pelo: Guerra dos Becos** reimagina os clichês mais icônicos dos JRPGs (*Warrior of Light*, *Black Mage*, *Ninja*, *Dark Knight*, *White Mage*, *Armored Paladin* e o *Final Boss* de duas fases) no cotidiano bem-humorado de gatos disputando territórios em uma cidade pequena (casas, muros, árvores, área gramada, terreno baldio, pequeno córrego e a temida casa com cachorro).

O design do jogo segue os ensinamentos de **Masahiro Sakurai** (*Risk & Reward*, *Push & Pull*, clareza imediata e lutas rápidas de 3–5 turnos) combinados a referências como *Final Fantasy Tactics Advance*, *Dragon Quest VIII*, *Sora no Kiseki*, *Fire Emblem*, *Shin Megami Tensei IV*, *NieR Replicant*, *Dofus*, *FFXII*, *Yo-kai Watch* e *Unicorn Overlord*.

### Arquitetura e Princípios de POO
- **Separação rigorosa em camadas:** regras de negócio puras em `src/domain` (zero acoplamento com DOM/HTML), orquestração em `src/application` e interface web em `src/ui`.
- **Encapsulamento estrito:** todos os atributos privados seguem o padrão `_nomeAtributo`; não existe `set vida` público (alterações ocorrem apenas via `receberDano()` e `recuperarVida()` com invariantes protegidas).
- **Composição × Herança (Elenco 6×6):** as **6 Raças Reimaginadas (`RacaGato`)** definem os **7 atributos iniciais** + uma **Peculiaridade Racial** (1 bônus real + 1 fraqueza cômica estilo Sakurai), enquanto os **6 Jobs (subclasses de `Gato`)** implementam exclusivamente comportamentos polimórficos (`override` + `super`) e habilidades únicas — zero sobreposição mecânica.
- **Documentação Técnica Viva:**
  - [Game Design Document (docs/GDD.md)](docs/GDD.md)
  - [Registro de Decisões Técnicas — ADRs 001 a 011 (docs/decisoes-tecnicas.md)](docs/decisoes-tecnicas.md)
  - [Diário de Utilização de IA (docs/diario-ia.md)](docs/diario-ia.md)

---

## 3. Funcionalidades

### Status do Desenvolvimento (Incremental)
- [x] **Fase 0:** Repositório GitHub criado com código original da `Atividade Revisao 2` selado na tag `baseline`.
- [x] **Fase 1:** Infraestrutura web (`Vite + TypeScript strict + Vitest + GitHub Pages`) e hierarquia de **6 exceções personalizadas**.
- [x] **Fase 2 (+ Refatoração 2.5):** Domínio completo de `Gato`, **6 Raças Reimaginadas** com trade-offs cômicos, **6 Jobs de Paródia JRPG + Chefão Don Bigode**, **4 Efeitos de Status**, **Pontos de Garra** e calibração de **lutas rápidas** (`20` testes automatizados passando).
- [ ] **Fase 3 (Próxima):** Formação 2×2 (`Esquadrao`), Ciclo Dia ↔ Noite, Elementos Interativos (*Carne no Varal*, *Lixeira*, *Árvores*, *Mulher que Alimenta Gatos*), 5 Terrenos da Cidade, IA Tática e 4 Modos de Batalha.
- [ ] **Fase 4:** Pixel Art, ilustrações de cenário, áudio retrô (Web Audio API) e Interface Web completa (Offline-First + porta preparada para modo online).
- [ ] **Fase 5:** Polimento final, cobertura completa de testes, revisão da documentação e selagem da tag `v1.0.0`.

### 3.1. As 6 Raças Reimaginadas (`RacaGato` — 7 Atributos + Trade-off Sakurai)
Calibradas para **batalhas rápidas** (`55–95 HP`, fórmula linear de Defesa `defesa × 0,35`), com traços felinos reais transformados em status e trade-offs cômicos:

| Raça | Vida | Garra | For | Def | Vel | Furt | Int | Bônus Racial | Fraqueza Cômica |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- | :--- |
| **Vira-Lata (SRD)** | 72 | 2/5 | 18 | 10 | 13 | 13 | 13 | **Estômago de Ferro:** `+20%` em qualquer cura recebida | **Olho Aberto:** `Cochilo da Tarde` dá `+2` pts (em vez de `+3`) |
| **Laranja** | 74 | 3/5 | 23 | 6 | 15 | 5 | 6 | **Um Neurônio Só:** no susto não perde pontos e ganha `Fúria` (1 turno) | **Borboleta:** `Afiar Garras` não concede `Pelo Blindado` |
| **Maine Coon** | 95 | 2/5 | 22 | 14 | 7 | 4 | 10 | **Peso Pesado:** imune a empurrão/inversão forçada de linha | **Alvo Gigante:** sofre `+15%` de dano à distância |
| **Persa** | 80 | 2/6 | 13 | 16 | 6 | 8 | 17 | **Soneca Real:** `Cochilo da Tarde` também cura `+12` HP | **Manicure:** `-10%` de dano em ataques básicos |
| **Siamês** | 60 | 2/5 | 16 | 6 | 20 | 19 | 15 | **Bote Acrobático:** 1º ataque da luta causa `+25%` de dano | **Corpo Esguio:** sofre `+15%` de dano corpo a corpo |
| **Sphynx** | 55 | 3/6 | 12 | 4 | 15 | 14 | 23 | **Mente Psiônica:** `+20%` em habilidades de Inteligência | **Sem Pelo:** `+25%` em `Sangramento` e `+15%` no frio do Córrego |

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

### 3.3. Efeitos de Status Polimórficos (`EfeitoStatus`)
- **Arranhado (`SangramentoEffect`):** dano direto contínuo (`10`/turno) ignorando Defesa e Escudo (`+25%` contra Sphynx).
- **Adoentado (`DoenteEffect`):** debuff puro de enfraquecimento (sem DoT) — `-20%` ataque, `-40%` cura recebida e `+15%` dano sofrido.
- **Arrepiado (`FuriaEffect`):** buff ofensivo de `+30%` de ataque.
- **Pelo Blindado (`EscudoPeloEffect`):** buff defensivo reduzindo dano direto em `35%`.

### 3.4. Tratamento de Exceções Personalizadas (`DominioError`)
Todas estendem a classe abstrata `DominioError` (`src/domain/exceptions/`):
- `JogadorDuplicadoError`, `JogadorNaoEncontradoError`, `JogadorDerrotadoError`, `EnergiaInsuficienteError`, `BatalhaInvalidaError` e `AlvoInvalidoError`.

---

## 4. Diferenciais Criativos

1. **Paródia & Homenagem aos JRPGs (6 Raças × 6 Jobs):** combinações hilárias e taticamente válidas (como um *Sphynx Fortaleza de Lata* que usa a lixeira porque não tem pelo, ou um *Maine Coon Ninja do Telhado* imune a empurrões).
2. **Economia Discreta de *Pontos de Garra* (`0–5` / `6`) & Ritmo Rápido:** substitui barras grandes de mana por um triângulo Sakurai (**Ataque Básico `+1`**, **Afiar Garras `+2` + Escudo**, **Cochilo da Tarde `+3` guarda aberta**) calibrado para lutas intensas de **3–5 turnos**.
3. **Sistema Integrado de *Perspectiva do Bairro* (ADR-008):**
   - **Ciclo Dia ↔ Noite:** alterna a dinâmica dos terrenos e o comportamento de gatos noturnos e do cachorro.
   - **Inversão de Flanco 180°:** habilidades viram `Infantaria ↔ Retaguarda` no meio da luta.
   - **Lente Felina ↔ Lente Humana:** alterna entre o épico JRPG dos gatos e a visão bem-humorada de um vizinho na janela (que também revela previsões táticas).
4. **Sustos do Bairro sem Violência (`reagirAoSusto()`):** carros/motos na rua e latidos de cachorro causam apenas sustos — evitáveis com `Furtividade`, ignorados pela `FortalezaDeLata` fechando a tampa ou transformados em `Fúria` pelo gato `Laranja`!
5. **Engenharia Documentada com ADRs:** 11 registros formais em [docs/decisoes-tecnicas.md](docs/decisoes-tecnicas.md) explicando cada trade-off de POO e Game Design.

---

## 5. Diagrama de Classes (Domínio Atual)

```mermaid
classDiagram
    class DominioError {
        <<abstract>>
        -_codigo: string
        -_titulo: string
        +codigo: string
        +titulo: string
    }
    DominioError <|-- JogadorDuplicadoError
    DominioError <|-- JogadorNaoEncontradoError
    DominioError <|-- JogadorDerrotadoError
    DominioError <|-- EnergiaInsuficienteError
    DominioError <|-- BatalhaInvalidaError
    DominioError <|-- AlvoInvalidoError

    class RacaGato {
        -_codigo: CodigoRacaGato
        -_nome: string
        -_vidaBase: number
        -_forcaBase: number
        -_defesaBase: number
        -_velocidadeBase: number
        -_furtividadeBase: number
        -_inteligenciaBase: number
        -_pontosIniciais: number
        -_pontosMaximos: number
        -_peculiaridade: PeculiaridadeRacial
    }

    class EfeitoStatus {
        <<abstract>>
        -_id: string
        -_nome: string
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
        -_vidaMaxima: number
        -_pontosHabilidade: number
        -_pontosHabilidadeMaximos: number
        -_forca: number
        -_defesa: number
        -_velocidade: number
        -_furtividade: number
        -_inteligencia: number
        -_posicao: PosicaoFormacao
        -_alcance: AlcanceAtaque
        -_efeitos: EfeitoStatus[]
        +atacar(adversario: Gato)
        +afiarGarras()
        +cochiloDaTarde()
        +reagirAoSusto(origem: string)
        +moverPosicaoForcada(posicao: PosicaoFormacao)
        +receberDano(valor: number)
        +recuperarVida(valor: number)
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
```

---

## 6. Contribuições

Projeto desenvolvido individualmente com histórico progressivo no GitHub a partir da tag `baseline`:

| Integrante | GitHub | Responsabilidade | Principais Contribuições (Arquivos / Commits) |
| :--- | :--- | :--- | :--- |
| **Daniel Leite** | `@Daniel-Leite-hub` | Arquitetura, Mecânicas, Qualidade, Documentação & Publicação | **Baseline e CI/CD:** selagem da tag `baseline` (`6abeb1b`), setup Vite + TS strict (`noImplicitOverride`) + Vitest + GitHub Pages (`d77babd`).<br>**Exceções e Testes:** hierarquia `DominioError` + 6 exceções (`d2239d1`, `src/domain/exceptions/`).<br>**Domínio POO (6×6 JRPG):** classe abstrata `Gato`, Pontos de Garra, `afiarGarras()`, `cochiloDaTarde()`, `reagirAoSusto()`, 4 `EfeitoStatus` distintos (`36c0bae`, `d58e39b`), composição de 6 `RacaGato` reimaginadas com trade-offs cômicos e 6 Jobs de paródia JRPG + `GatoChefe` calibrados para lutas rápidas (`6a710e5`, `28a77a4`, `f27d94c`, `6f0473e` e Refatoração 2.5).<br>**Documentação Técnica:** `docs/GDD.md`, `docs/decisoes-tecnicas.md` (ADRs 001–011) e `docs/diario-ia.md` (`a011a6c`, `37332b3`). |

---

## 7. Utilização de IA

Exemplos relevantes de uso incremental da IA com validação técnica (registro completo em [docs/diario-ia.md](docs/diario-ia.md)):

| Integrante | Prompt utilizado | Resultado e validação |
| :--- | :--- | :--- |
| **Daniel Leite** | *"Configure Vite + TypeScript strict + Vitest + GitHub Pages e crie uma hierarquia de exceções personalizadas seguindo o padrão `_nomeAtributo`."* | Criada `DominioError` com `Object.setPrototypeOf` (corrigindo `instanceof` em subclasses de `Error` no TS) e 6 exceções. Validado com `tsc --noEmit`, `vitest run` e `vite build`. |
| **Daniel Leite** | *"Simplifique a regeneração de energia para pontos de habilidade discretos adaptados ao tema de gatos e substitua veneno por um debuff `Doente` bem diferente de `Sangramento`."* | Criados os *Pontos de Garra* (`atacar +1`, `afiarGarras +2 + escudo`, `cochiloDaTarde +3`) e `DoenteEffect` (debuff puro sem DoT). Na revisão, garantimos que `Sangramento` ignora defesa e escudo. |
| **Daniel Leite** | *"/grill-me: o jogo é paródia e homenagem aos JRPGs; enxugue para 6 raças reimaginadas com trade-offs únicos e 6 classes únicas adaptadas de clichês do gênero, calibrando para lutas rápidas."* | Definimos via entrevista a ADR-011: 6 raças com `PeculiaridadeRacial` declarativa (bônus + fraqueza cômica estilo Sakurai), 6 Jobs JRPG renomeados 1:1 no código (`GuerreiroDaLuzDePoste` a `FortalezaDeLata`) e calibração `55–95 HP` / Defesa `0,35×`. Validado com 20 testes determinísticos (incluindo simulação real de duelo terminando em 3–5 turnos). |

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

**Cenários automatizados atuais (20 testes em 4 suítes — Vitest):**
- `tests/excecoes.test.ts` (5 testes): herança, encapsulamento e captura polimórfica das 6 exceções em `DominioError`.
- `tests/gato-e-status.test.ts` (6 testes): 6 raças calibradas, todos os 6 pares de Bônus + Fraqueza Cômica racial, Defesa `0,35×`, Pontos de Garra, `reagirAoSusto`, exceções e diferenciação `Sangramento` × `Adoentado`.
- `tests/classes-base-evoluidas.test.ts` (3 testes): `GuerreiroDaLuzDePoste` (quebra de escudo + vantagem Infantaria) e `MagoNegroDeCaldeirao` (`Sexta-Feira 13`, bônus Sphynx `+20%` Inteligência e `Mau-Olhado`).
- `tests/classes-novas-e-chefe.test.ts` (6 testes): `NinjaDoTelhado` (incluindo imunidade *Peso Pesado* do Maine Coon), `CavaleiroSombrioDoBeco`, `SacerdoteDoSache`, `FortalezaDeLata`, simulação de ritmo rápido em duelo 1v1 (2–5 turnos) e `GatoChefe` (**Don Bigode**, `165 HP` + Fase 2).

### Publicação Online
- **URL publicada (GitHub Pages):** https://daniel-leite-hub.github.io/bolas-de-pelo/
- **Pipeline:** `.github/workflows/deploy.yml` executa automaticamente `npm test` e `npm run build` a cada push na branch `main` antes de publicar.
