# Bolas de Pelo: Guerra dos Becos

> Jogo web de batalha tática por turnos em **TypeScript, HTML e CSS**, desenvolvido para a disciplina de **Programação Orientada a Objetos** (Curso de ADS — IFPI, Prof. Ely), evoluindo a partir da implementação original do exercício de revisão (`git tag baseline`).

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

**Bolas de Pelo: Guerra dos Becos** simula uma disputa territorial entre gatos de rua em uma cidade pequena (com casas, muros, árvores, área gramada, terreno baldio, pequeno córrego e uma casa com cachorro).

O design do jogo segue os princípios de **Masahiro Sakurai** (*Risk & Reward*, *Push & Pull* e clareza imediata) combinados a referências clássicas de RPG tático (*Unicorn Overlord*, *Shin Megami Tensei IV*, *Sora no Kiseki*, *FF Tactics Advance*, *Fire Emblem*, *Dragon Quest VIII*, *Dofus*, *FFXII*, *Yo-kai Watch* e *NieR Replicant*).

### Arquitetura e Princípios de POO
- **Separação rigorosa em camadas:** regras de negócio puras em `src/domain` (zero acoplamento com DOM/HTML), orquestração em `src/application` e interface web em `src/ui`.
- **Encapsulamento estrito:** todos os atributos privados seguem o padrão `_nomeAtributo`; não existe `set vida` público (alterações ocorrem apenas via `receberDano()` e `recuperarVida()` com invariantes protegidas).
- **Composição × Herança:** a **Raça (`RacaGato`)** define os **7 atributos iniciais**, enquanto cada **subclasse de `Gato`** define exclusivamente comportamentos, sobrescritas (`override` + `super`) e habilidades únicas — eliminando classes cosméticas.
- **Documentação Técnica Viva:**
  - [Game Design Document (docs/GDD.md)](docs/GDD.md)
  - [Registro de Decisões Técnicas — ADRs 001 a 010 (docs/decisoes-tecnicas.md)](docs/decisoes-tecnicas.md)
  - [Diário de Utilização de IA (docs/diario-ia.md)](docs/diario-ia.md)

---

## 3. Funcionalidades

### Status do Desenvolvimento (Incremental)
- [x] **Fase 0:** Repositório GitHub criado com código original da `Atividade Revisao 2` selado na tag `baseline`.
- [x] **Fase 1:** Infraestrutura web (`Vite + TypeScript strict + Vitest + GitHub Pages`) e hierarquia de **6 exceções personalizadas**.
- [x] **Fase 2:** Domínio completo de `Gato`, **7 Raças**, **7 Classes Jogáveis únicas + 1 Chefão**, **4 Efeitos de Status** e sistema de **Pontos de Garra** (`19` testes automatizados passando).
- [ ] **Fase 3 (Próxima):** Formação 2×2 (`Esquadrao`), Ciclo Dia ↔ Noite, Elementos Interativos (*Carne no Varal*, *Lixeira*, *Árvores*, *Mulher que Alimenta Gatos*), 5 Terrenos da Cidade, IA Tática e 4 Modos de Batalha.
- [ ] **Fase 4:** Pixel Art, ilustrações de cenário, áudio retrô (Web Audio API) e Interface Web completa (Offline-First + porta preparada para modo online).
- [ ] **Fase 5:** Polimento final, cobertura completa de testes, revisão da documentação e selagem da tag `v1.0.0`.

### 3.1. Os 7 Atributos e as 7 Raças (`RacaGato` — Composição)
A raça escolhida define diretamente os 7 atributos iniciais do gato (`Vida`, `Pontos de Garra`, `Força`, `Defesa`, `Velocidade`, `Furtividade` e `Inteligência`):

| Raça | Vida | Pontos de Garra | Força | Defesa | Velocidade | Furtividade | Inteligência | Perfil |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :--- |
| **Vira-Lata (SRD)** | 105 | 2 / 5 | 16 | 9 | 12 | 12 | 12 | Equilibrado em qualquer papel |
| **Laranja** | 110 | 3 / 5 | 20 | 7 | 14 | 6 | 7 | Caótico, forte, +1 pt inicial, distraído |
| **Siamês** | 90 | 2 / 5 | 15 | 6 | 18 | 17 | 14 | Altíssima velocidade e furtividade |
| **Maine Coon** | 135 | 2 / 5 | 21 | 13 | 7 | 5 | 10 | Gigante resistente e pesado |
| **Persa** | 115 | 2 / 6 | 13 | 14 | 7 | 8 | 16 | Alta defesa, inteligência e teto de 6 pts |
| **Bengal** | 98 | 2 / 5 | 19 | 7 | 16 | 18 | 9 | Predador ágil e muito furtivo |
| **Sphynx** | 85 | 3 / 6 | 12 | 5 | 14 | 13 | 21 | Frágil, porém gênio em habilidades |

### 3.2. As 7 Classes Jogáveis (Zero Sobreposição) + Chefão Final
| Classe | Origem / Linha Ideal | Mecânica Exclusiva & Habilidade Especial |
| :--- | :--- | :--- |
| **`BriguentoDeBeco`** | Evolução de `Guerreiro` · Infantaria | **Quebra-Guarda:** `_bonusAtaque` via `super.atacar()` + *Pata Pesada* (2 pts) despedaça *Pelo Blindado* do alvo e ativa *Arrepiado*. |
| **`GatoDeBruxa`** | Evolução de `Mago` · Retaguarda | **Superstição & Azar:** único especialista jogável em *Adoentado* (*Sexta-Feira 13* escala com Inteligência e ignora Defesa) + *Mau-Olhado* drena 1 Ponto de Garra do alvo + `afiarGarras` (+3 pts). |
| **`GatoSombra`** | Novo · Furtivo | **Esquiva, Crítico & Inversão 180°:** esquiva e crítico escalando com Furtividade (+1 pt bônus *Press Turn* no crítico) + *Emboscada do Telhado* inverte `Infantaria ↔ Retaguarda` do alvo. |
| **`GatoFeral`** | Novo · Infantaria | **Berserker Sanguinário:** único especialista jogável em *Arranhado* (`Sangramento`) + força sobe até `+50%` conforme perde vida + dreno de vida respeitando `_vidaMaxima`. |
| **`GatoDaVovo`** | Novo · Retaguarda | **Curandeiro & Purificador:** único que cura aliados e remove debuffs com `_estoquePetiscos` (escala com Inteligência); no 1v1 usa *Miar Fofo* (dano + auto-cura + 1 pt de retorno). |
| **`GatoViraLixo`** | Novo · Infantaria | **Fortaleza na Lixeira:** *Tampa de Lata* com cargas (absorve 50%, recarregável em `afiarGarras`), **imune a sustos** (`override reagirAoSusto` fecha a tampa!) e único que **causa susto** jogando *Lata Barulhenta* (ou acha sardinha quando ferido). |
| **`GatoGorducho`** | Novo · Infantaria | **Guarda-Corpo & Rebote:** devolve **Contra-Ataque Elástico** em golpes corpo a corpo + *Pulo de Pança* protege toda a gangue aliada com *Pelo Blindado*. |
| **`GatoChefe` (Don Bigode)** | Chefão Final · Infantaria | **2 Fases:** desperta automaticamente a *Fase 2 (Fúria do Rei)* ao cair para `<= 50%` de vida, liberando *Miado do Rei Furioso* com inversão de linha. |

### 3.3. Efeitos de Status Polimórficos (`EfeitoStatus`)
- **Arranhado (`SangramentoEffect`):** dano direto contínuo (`8`/turno) ignorando Defesa e Escudo.
- **Adoentado (`DoenteEffect`):** debuff puro de enfraquecimento (sem DoT) — `-20%` ataque, `-40%` cura recebida e `+15%` dano sofrido.
- **Arrepiado (`FuriaEffect`):** buff ofensivo de `+30%` de ataque.
- **Pelo Blindado (`EscudoPeloEffect`):** buff defensivo reduzindo dano direto em `35%`.

### 3.4. Tratamento de Exceções Personalizadas (`DominioError`)
Todas estendem a classe abstrata `DominioError` (`src/domain/exceptions/`):
- `JogadorDuplicadoError`, `JogadorNaoEncontradoError`, `JogadorDerrotadoError`, `EnergiaInsuficienteError`, `BatalhaInvalidaError` e `AlvoInvalidoError`.

---

## 4. Diferenciais Criativos

1. **Economia Discreta de *Pontos de Garra* (`0–5` / `6`):** substitui barras grandes de mana por um triângulo tático inspirado em Masahiro Sakurai: **Ataque Básico (`+1`)**, **Afiar Garras (`+2` + *Pelo Blindado*)** e **Cochilo da Tarde (`+3`, guarda aberta)**.
2. **Sistema Integrado de *Perspectiva do Bairro* (ADR-008):**
   - **Ciclo Dia ↔ Noite:** alterna a dinâmica dos terrenos e o comportamento de gatos noturnos e do cachorro.
   - **Inversão de Flanco 180°:** habilidades viram `Infantaria ↔ Retaguarda` no meio da luta.
   - **Lente Felina ↔ Lente Humana:** alterna entre a narrativa épica dos gatos e a visão bem-humorada de um vizinho na janela (que também revela previsões táticas).
3. **Sustos do Bairro sem Violência (`reagirAoSusto()`):** carros/motos na rua e latidos de cachorro causam apenas sustos (recuo para a Retaguarda e perda de 1 ponto) evitáveis com `Furtividade` — ou completamente ignorados pelo `GatoViraLixo` fechando a tampa da lixeira!
4. **Engenharia Documentada com ADRs:** 10 registros formais em [docs/decisoes-tecnicas.md](docs/decisoes-tecnicas.md) explicando cada trade-off de POO e Game Design.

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
        +receberDano(valor: number)
        +recuperarVida(valor: number)
        +usarHabilidadeEspecial(alvo: Gato)*
    }

    Gato --> "1" RacaGato : possui
    Gato o-- "0..*" EfeitoStatus : sofre

    Gato <|-- BriguentoDeBeco
    Gato <|-- GatoDeBruxa
    Gato <|-- GatoSombra
    Gato <|-- GatoGorducho
    Gato <|-- GatoFeral
    Gato <|-- GatoDaVovo
    Gato <|-- GatoViraLixo
    Gato <|-- GatoChefe
```

---

## 6. Contribuições

Projeto desenvolvido individualmente com histórico progressivo no GitHub a partir da tag `baseline`:

| Integrante | GitHub | Responsabilidade | Principais Contribuições (Arquivos / Commits) |
| :--- | :--- | :--- | :--- |
| **Daniel Leite** | `@Daniel-Leite-hub` | Arquitetura, Mecânicas, Qualidade, Documentação & Publicação | **Baseline e CI/CD:** selagem da tag `baseline` (`6abeb1b`), setup Vite + TS strict (`noImplicitOverride`) + Vitest + GitHub Pages (`d77babd`).<br>**Exceções e Testes:** hierarquia `DominioError` + 6 exceções (`d2239d1`, `src/domain/exceptions/`).<br>**Domínio POO:** classe abstrata `Gato`, Pontos de Garra, `afiarGarras()`, `cochiloDaTarde()`, `reagirAoSusto()`, 4 `EfeitoStatus` distintos (`36c0bae`, `d58e39b`), composição de 7 `RacaGato` como base dos 7 atributos e 7 classes jogáveis únicas + `GatoChefe` (`6a710e5`, `28a77a4`, `f27d94c`, `6f0473e`).<br>**Documentação Técnica:** `docs/GDD.md`, `docs/decisoes-tecnicas.md` (ADRs 001–010) e `docs/diario-ia.md` (`a011a6c`). |

---

## 7. Utilização de IA

Exemplos relevantes de uso incremental da IA com validação técnica (registro completo em [docs/diario-ia.md](docs/diario-ia.md)):

| Integrante | Prompt utilizado | Resultado e validação |
| :--- | :--- | :--- |
| **Daniel Leite** | *"Configure Vite + TypeScript strict + Vitest + GitHub Pages e crie uma hierarquia de exceções personalizadas seguindo o padrão `_nomeAtributo`."* | Criada `DominioError` com `Object.setPrototypeOf` (corrigindo `instanceof` em subclasses de `Error` no TS) e 6 exceções. Validado com `tsc --noEmit`, `vitest run` e `vite build`. |
| **Daniel Leite** | *"Simplifique a regeneração de energia para pontos de habilidade discretos adaptados ao tema de gatos e substitua veneno por um debuff `Doente` bem diferente de `Sangramento`."* | Criados os *Pontos de Garra* (`atacar +1`, `afiarGarras +2 + escudo`, `cochiloDaTarde +3`) e `DoenteEffect` (debuff puro sem DoT). Na revisão, verificamos que `Sangramento` deve ignorar defesa e escudo para não perder utilidade contra tanques. |
| **Daniel Leite** | *"A raça dos gatos deve refletir os atributos iniciais, adicione Defesa e torne todas as classes únicas (incluindo `GatoViraLixo` dentro de uma lixeira)."* | Refatoramos `RacaGato` para definir os 7 atributos iniciais (ADR-010) e eliminamos sobreposições mecânicas (ex.: `GatoGorducho` ganhou Contra-Ataque Elástico; `GatoViraLixo` ganhou Tampa de Lata por cargas, imunidade a sustos e Lata Barulhenta que causa susto). Validado com 19 testes determinísticos no Vitest. |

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

**Cenários automatizados atuais (19 testes em 4 suítes — Vitest):**
- `tests/excecoes.test.ts` (5 testes): herança, encapsulamento e captura polimórfica das 6 exceções em `DominioError`.
- `tests/gato-e-status.test.ts` (5 testes): 7 atributos herdados da `RacaGato`, fórmula linear de Defesa, Pontos de Garra (`afiarGarras`, `cochiloDaTarde`), `reagirAoSusto`, exceções em ações ilegais e diferenciação `Sangramento` × `Adoentado`.
- `tests/classes-base-evoluidas.test.ts` (3 testes): raça `Laranja`, `BriguentoDeBeco` (quebra de escudo + vantagem de Infantaria) e `GatoDeBruxa` (Retaguarda, `Sexta-Feira 13` ignorando Defesa e `Mau-Olhado` drenando ponto).
- `tests/classes-novas-e-chefe.test.ts` (6 testes): mecânicas exclusivas de `GatoSombra`, `GatoGorducho`, `GatoFeral`, `GatoDaVovo`, `GatoViraLixo` e transição de Fase 2 de `GatoChefe` (**Don Bigode**).

### Publicação Online
- **URL publicada (GitHub Pages):** https://daniel-leite-hub.github.io/bolas-de-pelo/
- **Pipeline:** `.github/workflows/deploy.yml` executa automaticamente `npm test` e `npm run build` a cada push na branch `main` antes de publicar.
