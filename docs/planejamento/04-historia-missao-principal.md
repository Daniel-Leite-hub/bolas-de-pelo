# Módulo 04 — História & Design da Missão Principal (Campanha)

- **Núcleo:** B · Narrativa & Mundo Vivo
- **Status:** `EM_PROGRESSO` *(estrutura dos 5 Atos + Epílogo do Dono já existe em código; pronta para aprofundamento narrativo e ritmo)*
- **Versão Alvo:** `v1.0.0`
- **Depende de:** `01-sistema-batalha.md`
- **Alimenta:** `05-missoes-secundarias.md`, `06-npcs-retratos-dialogos.md`, `08-mapa-mundi.md`, `11-chefe-final-don-bigode.md`, `12-direcao-audio.md`
- **Código Vinculado:** `src/domain/modes/ModoCampanhaCidade.ts`

---

## 1. O Que Já Existe Hoje (Baseline Implementado)

- **Premissa:** Paródia melodramática da *Jornada do Herói* de JRPG clássico (profecia, vila ameaçada, relíquias lendárias, rival sombrio redimido, travessia impossível e Rei Demônio de 2 fases) — culminando na **virada cômica do Epílogo**, quando a porta da cozinha abre e o dono chama os gatos para comer!
- **Progressão dos 5 Atos já codificada em `ATOS_CAMPANHA`:**
  1. **Ato I — *O Chamado do Poste Sagrado*** (`rua_das_casas`, Dia, `2v2`): Dona Lurdes (*A Oráculo da Calçada*) alerta sobre o Sachê Dourado selado por Don Bigode. Inimigos: *Patrulha da Calçada* (`Bolinha da Esquina`, `Fumaça Agourenta`). Após vitória: Draft de Relíquia + **Recrutamento do 3º aliado**.
  2. **Ato II — *A Floresta da Sombra Eterna*** (`area_gramada`, Dia, `3v3`): disputa pela Carne no Varal contra *Guarda do Varal* (`Capitão Lata-Velha`, `Sussurro da Copa`, `Irmã Mingau`). Após vitória: Draft de Relíquia + **Recrutamento do 4º aliado**.
  3. **Ato III — *As Ruínas do Rival Sombrio*** (`terreno_baldio`, Noite, `4v4`): duelo melodramático contra `Sombra de Veludo` (*"Vocês jamais conheceram a dor de ver o fundo da tigela com ração só nas bordas!"*) + *Legião do Mato Alto*.
  4. **Ato IV — *A Travessia do Rio da Perdição*** (`pequeno_corrego`, Noite, `4v4`): o terror felino de molhar as patas num riacho raso de 20 cm contra `General Paçoca` e a *Guarda Real do Córrego*.
  5. **Ato V — *O Trono de Cérbero e o Rei Demônio*** (`quintal_do_cachorro`, Dia, `4v3`): confronto final contra **Don Bigode (2 Fases)** + `Guarda Real Latão` + `Mordomo do Rei` sob os latidos de Rex → encerrado imediatamente por `EPILOGO_DONO_CAMPANHA`.
- **Ciclo entre atos:** Soneca no Muro (`50%` HP perdido + revive caídos com `50%` + recarrega cargas) + Draft `1 de 3` Relíquias (`PetiscoReliquia`) + Recrutamento flexível (cadastro próprio OU 2 errantes sorteados).

---

## 2. Contratos Que Este Módulo Consome e Produz

- **Consome:** terrenos (`01`), 13 combinações blindadas (`01`), relíquias (`01`), minigames (`03`), planejamento VIP da batalha final (`11`).
- **Produz:**
  - **Bíblia da Jornada do Herói (5 Atos):** escalada emocional, clichês homenageados em cada ato, ganchos de transição no Mapa-Múndi (`08`) e momento exato em que cada **Missão Secundária (`05`)** e **Minigame (`03`)** abre no bairro.
  - **Roteiro de Cenas (`CenaNarrativa`):** sempre com versão **Lente Felina** + versão **Lente Humana** + expressão de retrato do falante (contrato com `06`).
  - **Arco dos Heróis & Rivais:** personalidade dos membros do Elenco Demo (`101–106`) e dos chefes intermediários (`Capitão Lata-Velha`, `Sombra de Veludo`, `General Paçoca`).

---

## 3. Decisões Pendentes para Chat Focado

- [ ] **Protagonista & Equipe Inicial:** o jogador começa escolhendo 2 gatos do cadastro (ou o duo padrão `Arthur de Poste` + `Morgana Caldeirão`), mas como os diálogos reagem quando o jogador usa gatos customizados? (Falas baseadas no `CodigoJobGato` ou `CodigoRacaGato`?)
- [ ] **Clichês Heroicos por Ato:** quais cenas curtas (2–4 falas, rápidas e divertidas, sempre puláveis) entram na abertura, meio (interlúdio no mapa) e fechamento de cada Ato?
- [ ] **Integração com Missões Secundárias (`05`) e Minigames (`03`):** entre um Ato e outro no Mapa-Múndi (`08`), o jogador pode caminhar livremente pelo bairro para fazer side quests/minigames antes de iniciar o próximo Ato?
- [ ] **Conexão com o Módulo VIP (`11`):** qual o clímax exato da transição Ato IV → Ato V e o foreshadowing (pistas cômicas) do Dono e da hora do jantar espalhados pelos Atos I–IV?

---

## 4. Critério de Pronto (DoD)

- [ ] Escaleta completa dos 5 Atos + Interlúdios + ganchos para `05`, `06` e `11` aprovados.
- [ ] Todos os inimigos/recrutas respeitam estritamente as **13 combinações blindadas** (`00-INDICE-MESTRE.md`).
- [ ] Status atualizado em `00-INDICE-MESTRE.md`.
