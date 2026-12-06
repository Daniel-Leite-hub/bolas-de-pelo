# Módulo 14 — Multiplayer Online & Vizinhança Interativa

- **Núcleo:** D · Infraestrutura, Escopo & Entrega POO
- **Status:** `EM_PROGRESSO` *(modo Local/Co-op/Simulação e `CanalPartida`/`CanalLocal`/`ContadorVotosVizinhanca` já prontos; adaptador Online é plugável)*
- **Versão Alvo:** `v1.0.0` *(Local Hotseat, Co-op 2–4p, Simulação e Vizinhança Local)* · `v1.1+` *(Adaptador Online Remoto opcional)*
- **Depende de:** `01-sistema-batalha.md`, `02-arquitetura-outros-modos.md`
- **Alimenta:** `09-tela-batalha.md`, `13-ui-ux-menus-design-system.md`, `15-governanca-poo-escopo-qa.md`
- **Código Vinculado:** `src/domain/modes/ModoMultiplayer.ts`, `src/application/CanalPartida.ts`

---

## 1. O Que Já Existe Hoje (Baseline Implementado)

- **Arquitetura Hexagonal Offline-First:**
  - `CanalPartida` define a porta de transporte (`conectar`, `desconectar`, `enviar`, `assinar`) com mensagens 100% serializáveis (`ENTRAR_SALA`, `SAIR_SALA`, `COMANDO_TURNO`, `VOTO_PLATEIA`, `EVENTO_VIZINHANCA`).
  - `CanalLocal` implementa o modo offline padrão em memória (zero servidor necessário para jogar ou apresentar no IFPI!).
  - `ContadorVotosVizinhanca` apura deterministicamente votos de até 40+ espectadores nos 4 eventos do bairro (`soltar_cachorro`, `jogar_sardinha`, `pancada_chuva`, `virar_horario`).
- **4 Variantes em `ModoMultiplayer.ts`:** `pvp_solo` (1v1), `pvp_equipe` (2×2 vs 2×2), `coop_equipe` (2–4 jogadores dividindo o mesmo esquadrão contra IA/Chefe) e `simulacao_equipe` (IA vs IA).

---

## 2. Fronteira Limpa: `v1.0.0` vs Adaptador Online Plugável

- **Garantido na `v1.0.0` (100% offline, zero dependência externa — alinhado ao Módulo `02` APROVADO):**
  - PvP Solo, PvP Equipe, Co-op (2–4 jogadores locais) e Simulação IA vs IA rodando sobre `CanalLocal`, acoplados ao Lobby em 4 abas + grade `2×2` por slots (`J1–J4/IA`), `Preencher Rápido` (presets *Gangue do Beco* e *Corte de Don Bigode*) e faixa de turno colorida não-bloqueante (`J1`–`J4`) fechados em `02`.
  - Toggle **Vizinhança Interativa Local (Modo Festa)** no rodapé do Lobby habilitando o painel discreto da plateia na Arena (botões para disparar/votar nos 4 eventos durante a apresentação ao vivo!).
- **Módulo Online Plugável (caso Daniel opte por ativar na reta final ou `v1.1+`):**
  - Novo arquivo isolado `src/infrastructure/CanalSupabase.ts` ou `CanalFirebase.ts` implementando `CanalPartida` — **sem alterar 1 linha de `src/domain/`**.
  - Sala por código curto de 4–6 letras (ex.: `BECO-42`), link de espectador somente leitura + voto na Vizinhança Interativa, e fallback automático para `CanalLocal` se não houver internet ou chave configurada.

---

## 3. Decisões Pendentes para Chat Focado — Frente L7 (Escopo `14` + Otimização Lossless `15`)

- [ ] **Passo L7.1 — Fronteira Oficial `v1.0.0` vs `v1.1+`:** cravar se a `v1.0.0` fecha 100% offline-first sobre `CanalLocal` + Modo Festa (com ADR documentando a porta hexagonal `CanalPartida` pronta para `v1.1+`) ou se incluirá adaptador remoto Supabase/Firebase já na `v1.0.0`.
- [ ] **Passo L7.2 — Cooldown & Regras da Vizinhança Interativa:** definir o cooldown/cadência da **Vizinhança Interativa** (ex.: 1 evento da plateia a cada 2 rodadas ou limite por partida para não quebrar a estratégia dos jogadores) e validação pelo host.
- [ ] **Passo L7.3 — Pipeline de Compressão Lossless de PNGs (em conjunto com `15-governanca-poo-escopo-qa.md`):** definir script reprodutível de otimização lossless sem perda de nitidez/paleta pixel art para todos os PNGs de `public/assets/` (`65` atuais = `28,86 MB` + novos pacotes das Frentes `L1`, `L2`, `L4` e `L5`) garantindo carregamento rápido no GitHub Pages.

---

## 4. Critério de Pronto (DoD)

- [ ] Decisão sobre provedor online (ou escopo estritamente local para `v1.0.0`) fechada e documentada em ADR.
- [ ] Modo Local + Co-op + Vizinhança Interativa 100% funcional sem depender de internet.
- [ ] Status atualizado em `00-INDICE-MESTRE.md`.
