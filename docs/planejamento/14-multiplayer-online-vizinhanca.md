# Módulo 14 — Multiplayer Online & Vizinhança Interativa

- **Núcleo:** D · Infraestrutura, Escopo & Entrega POO
- **Status:** `APROVADO` *(Frente L7 — `L7.1` & `L7.2` fechados e registrados em `ADR-017`: `v1.0.0` 100% Offline-First sobre `CanalLocal` + Modo Festa com cadência balanceada e validação no domínio/Host; adaptador remoto plugável sobre `CanalPartida` oficializado para `v1.1+`)*
- **Versão Alvo:** `v1.0.0` *(Local Hotseat, Co-op 2–4p, Simulação e Vizinhança Interativa Local)* · `v1.1+` *(Adaptador Online Remoto opcional sobre `CanalPartida`)*
- **Depende de:** `01-sistema-batalha.md`, `02-arquitetura-outros-modos.md`
- **Alimenta:** `09-tela-batalha.md`, `13-ui-ux-menus-design-system.md`, `15-governanca-poo-escopo-qa.md`
- **Código Vinculado:** `src/domain/modes/ModoMultiplayer.ts`, `src/application/CanalPartida.ts`

---

## 1. O Que Já Existe Hoje (Baseline Implementado)

- **Arquitetura Hexagonal Offline-First:**
  - `CanalPartida` define a porta de transporte (`conectar`, `desconectar`, `enviar`, `assinar`) com mensagens 100% serializáveis (`ENTRAR_SALA`, `SAIR_SALA`, `COMANDO_TURNO`, `VOTO_PLATEIA`, `EVENTO_VIZINHANCA`).
  - `CanalLocal` implementa o modo offline padrão em memória (zero servidor necessário para jogar no GitHub Pages, apresentar no IFPI ou rodar no app Windows 11).
  - `ContadorVotosVizinhanca` apura deterministicamente votos de até 40+ espectadores nos 4 eventos do bairro (`soltar_cachorro`, `jogar_sardinha`, `pancada_chuva`, `virar_horario`), garantindo 1 voto mutável por `espectadorId`.
- **4 Variantes em `ModoMultiplayer.ts`:** `pvp_solo` (1v1), `pvp_equipe` (2×2 vs 2×2), `coop_equipe` (2–4 jogadores dividindo o mesmo esquadrão contra IA/Chefe) e `simulacao_equipe` (IA vs IA).

---

## 2. Decisões Fechadas (`Frente L7` — `ADR-017`)

### 2.1 Passo L7.1 — Fronteira Oficial `v1.0.0` vs `v1.1+` (`ADR-017`)

- **Decisão Cravada (Opção A — 100% Offline-First na `v1.0.0`):**
  - **`v1.0.0` (Escopo Obrigatório Web + Windows 11):**
    - Todos os 4 subformatos (`pvp_solo`, `pvp_equipe`, `coop_equipe` 2–4P, `simulacao_equipe`) rodando integralmente sobre `CanalLocal`, acoplados ao Lobby em 4 abas + grade `2×2` por slots (`J1–J4/IA`), `Preencher Rápido` (presets *Gangue do Beco* e *Corte de Don Bigode*) e faixa de turno colorida não-bloqueante (`J1`–`J4`) aprovados no Módulo `02`.
    - Toggle **Vizinhança Interativa Local (Modo Festa)** no rodapé do Lobby (`OFF` por padrão), habilitando o botão discreto `🎉 Vizinhança` na Arena `09` para disparo em 1 clique via `CanalLocal` (ideal para apresentação ao vivo em sala de aula sem depender de internet nem cadastrar 40 espectadores).
    - **Zero dependência de rede, backend, WebSocket ou credenciais** — garantindo estabilidade total na banca do IFPI, no GitHub Pages e no aplicativo desktop Windows 11.
  - **`v1.1+` (Adaptador Remoto Plugável — Zero Mudança em `src/domain/`):**
    - A porta hexagonal `CanalPartida` (`src/application/CanalPartida.ts`) e o contrato de mensagens permanecem congelados como ponto de extensão (demonstração explícita de *Ports & Adapters* / Inversão de Dependência no Diagrama de Classes da `v1.0.0`).
    - Na `v1.1+`, um adaptador isolado em `src/infrastructure/CanalSupabase.ts` ou `src/infrastructure/CanalFirebase.ts` implementa `CanalPartida` suportando sala por código curto de 4–6 letras (ex.: `BECO-42`), link de espectador somente leitura com envio de `VOTO_PLATEIA`, e **fallback automático para `CanalLocal`** se não houver internet ou chave configurada.

### 2.2 Passo L7.2 — Cooldown, Teto & Validação da Vizinhança Interativa (`ADR-017`)

Calibrada para o ritmo rápido Sakurai (`3–5` rodadas em `pvp_solo`; `4–6` rodadas em equipe antes da *Hora da Ração* na rodada `6`/`8`), impedindo spam de cura (`jogar_sardinha`) ou alternância infinita de horário (`virar_horario`):

| Parâmetro | Valor Oficial (`v1.0.0` & `v1.1+`) | Justificativa de Design |
| :--- | :---: | :--- |
| **Ativação no Lobby (`02`)** | `ativa: false` *(padrão)* · `true` no **Modo Festa** | Preserva partidas `PvP`/`Co-op` competitivas limpas quando desligado. |
| **Rodada de Liberação Inicial** | **Rodada `2`** | Protege a abertura tática da Rodada `1` (janelas típicas: Rodadas `2`, `4` e `6`). |
| **Cooldown entre Disparos** | **`2` rodadas** (`rodadaAtual - ultimaRodadaEvento >= 2`) | Mantém tensão estratégica entre eventos sem travar lutas curtas. |
| **Teto Máximo por Partida** | **`3` eventos por partida** | Evita prolongamento artificial e oferece leitura instantânea (`🎉 3/3`). |
| **Anti-Repetição Consecutiva** | **Ativada** (`evento !== ultimoEvento`) | Proíbe 2× `jogar_sardinha` ou 2× `soltar_cachorro` seguidos; força variedade cômica nos 4 eventos. |

#### Contrato POO Cirúrgico em `src/domain/modes/ModoMultiplayer.ts` *(para Onda 4 — zero DOM)*
- Estender `OpcoesModoMultiplayer` com propriedade opcional:
  ```ts
  export interface OpcoesVizinhanca {
    readonly ativa: boolean;
    readonly rodadaInicial?: number; // padrão: 2
    readonly cooldownRodadas?: number; // padrão: 2
    readonly limiteEventosPorPartida?: number; // padrão: 3
    readonly proibirRepeticaoConsecutiva?: boolean; // padrão: true
  }
  ```
- Encapsular em atributos privados (`_vizinhancaAtiva`, `_rodadaInicialVizinhanca`, `_cooldownRodadasVizinhanca`, `_limiteEventosVizinhanca`, `_proibirRepeticaoConsecutiva`, `_ultimaRodadaVizinhanca: number | null`, `_eventosVizinhancaUsados: number`, `_ultimoEventoVizinhanca: EventoVizinhanca | null`).
- Expor snapshot imutável de leitura `obterStatusVizinhanca(): StatusVizinhanca`:
  ```ts
  export interface StatusVizinhanca {
    readonly ativa: boolean;
    readonly disponivelAgora: boolean;
    readonly motivoIndisponivel:
      | "desativada"
      | "batalha_encerrada"
      | "rodada_inicial"
      | "cooldown"
      | "limite_atingido"
      | null;
    readonly rodadasRestantes: number;
    readonly eventosUsados: number;
    readonly limiteEventos: number;
    readonly ultimoEvento: EventoVizinhanca | null;
  }
  ```
- **Validação estrita em `aplicarEventoVizinhanca(evento: EventoVizinhanca)`:** lança **`BatalhaInvalidaError`** com mensagem clara sempre que:
  1. a batalha já estiver encerrada;
  2. o Modo Festa não estiver ativo (`!_vizinhancaAtiva`);
  3. `this.rodadaAtual < _rodadaInicialVizinhanca` (antes da Rodada 2);
  4. `_eventosVizinhancaUsados >= _limiteEventosVizinhanca` (teto `3/3` atingido);
  5. `_ultimaRodadaVizinhanca !== null && (this.rodadaAtual - _ultimaRodadaVizinhanca) < _cooldownRodadasVizinhanca` (em cooldown);
  6. `_proibirRepeticaoConsecutiva && _ultimoEventoVizinhanca === evento` (repetição consecutiva bloqueada).
- **Validação pelo Host (`CanalPartida` — Local e Remoto `v1.1+`):**
  - Somente o **Host** (dono da sala que detém a instância autoritativa de `ModoMultiplayer`) chama `encerrarVotacaoVizinhanca()`, valida `obterStatusVizinhanca().disponivelAgora` e difunde `EVENTO_VIZINHANCA`.
  - No fluxo local (`v1.0.0`), o botão da Arena dispara via callback `onEventoVizinhanca` injetado em `BatalhaView` (zero `instanceof ModoMultiplayer`, conforme `09-tela-batalha.md` `3.5`), passando por `CanalLocal.enviar({ tipo: "EVENTO_VIZINHANCA", evento, totalVotos: 1 })` → `modo.aplicarEventoVizinhanca(evento)`.
  - Na `v1.1+` remota, mensagens `VOTO_PLATEIA` recebidas fora da janela aberta ou contra o `ultimoEvento` bloqueado são rejeitadas/filtradas pelo Host antes da apuração em `ContadorVotosVizinhanca`.

#### Integração Visual Zero-Poluição na Arena (`09`)
- Preserva integralmente o botão discreto **`🎉 Vizinhança`** no canto superior esquerdo da Arena `09` (`3.3`), visível **apenas** quando `statusVizinhanca.ativa === true`:
  - **Disponível:** **`🎉 3/3`** *(ou `2/3`, `1/3` — destaque suave)*.
  - **Aguardando Rodada 2 / Cooldown:** **`🎉 ⏳ 1r`** *(opacidade reduzida; tooltip informa a rodada de liberação)*.
  - **Esgotado:** **`🎉 0/3`** *(esmaecido)*.
- Dentro do micro-popover horizontal com os 4 botões (`🐕 Soltar Cachorro`, `🐟 Jogar Sardinha`, `🌧️ Pancada de Chuva`, `☀️🌙 Virar Horário`), o `ultimoEvento` exibe selo discreto **`Último`** (mantendo o clique ativo para demonstrar o disparo real de `BatalhaInvalidaError` → `ToastService` na banca POO, em paridade com `09` e `13`).

---

## 3. Checklist da Frente L7 (`14` & `15`)

- [x] **Passo L7.1 — Fronteira Oficial `v1.0.0` vs `v1.1+`:** fechado em `2.1` e formalizado na `ADR-017` (`v1.0.0` 100% Offline-First sobre `CanalLocal` + Modo Festa; adaptador remoto `CanalPartida` reservado para `v1.1+`).
- [x] **Passo L7.2 — Cooldown & Regras da Vizinhança Interativa:** fechado em `2.2` e formalizado na `ADR-017` (`rodadaInicial: 2`, `cooldownRodadas: 2`, `limiteEventosPorPartida: 3`, anti-repetição consecutiva, validação no domínio via `BatalhaInvalidaError` + Host e micro-badge discreto na Arena `09`).
- [x] **Passo L7.3 — Arquitetura Dual Web (GitHub Pages) + Windows 11:** fechado em `ADR-018` (`docs/decisoes-tecnicas.md`) e Módulo `15` (Tauri v2 + WebView2, `base: "/"` no modo desktop, janela `1280×720` + `F11`, ícone de Arthur de Poste em `src-tauri/icons/`, Portável `.zip` + Instalador NSIS `.exe` via GitHub Releases).
- [x] **Passo L7.4 — Pipeline Reprodutível de Compressão Lossless dos `180/180` PNGs:** criado e executado [scripts/otimizar_pngs_lossless.py](../../scripts/otimizar_pngs_lossless.py) (`pyoxipng` 10 filtros + `libdeflater(12)` + `zopfli(5)` com fallback Pillow) reduzindo **`180/180` PNGs** de `41,85 MB` → **`40,16 MB`** (`-1.731,7 KB` / `-4,04%`) com prova matemática `100%` pixel-a-pixel (`SHA-256` de `img.tobytes()`, dimensões e modo `RGB`/`RGBA` idênticos) e `manifest.json` intacto (registrado no Módulo `15`).

---

## 4. Critério de Pronto (DoD)

- [x] Decisão sobre provedor online vs escopo estritamente local para `v1.0.0` fechada e documentada na `ADR-017` (`docs/decisoes-tecnicas.md`).
- [x] Regras de cooldown, teto, anti-repetição, contrato `obterStatusVizinhanca()` e validação no domínio (`BatalhaInvalidaError`) + Host fechadas sem poluir a Arena `09`.
- [x] Modo Local + Co-op + Vizinhança Interativa 100% especificável e testável sem depender de internet (compatível com GitHub Pages e Windows 11).
- [x] Status atualizado para `APROVADO` em `00-INDICE-MESTRE.md` (Frente `L7 ✅` encerrada).
