import {
  criarGato,
  LISTA_JOBS_GATO,
  type CodigoJobGato,
} from "../../application/FabricaGatos";
import type { GerenciadorJogo } from "../../application/GerenciadorJogo";
import {
  LISTA_RACAS_GATO,
  obterRacaPorCodigo,
  type CodigoRacaGato,
} from "../../domain/entities/RacaGato";
import type { PosicaoFormacao } from "../../domain/types/CombateTypes";
import type { IControladorAudio } from "../audio/AudioTypes";
import { criarCardGato } from "../components/CardGato";
import { criarBotao, criarEl } from "../components/DomUtils";
import { abrirModalBase, confirmarModal } from "../components/ModalBase";
import type { ToastService } from "../components/ToastService";

export interface OpcoesMeusGatosView {
  readonly jogo: GerenciadorJogo;
  readonly audio: IControladorAudio;
  readonly toast: ToastService;
  readonly idsEmUsoCampanha?: ReadonlySet<number>;
}

/**
 * Tela **Meus Gatos** (2 colunas — Módulo `13`):
 * - Esquerda: elenco cadastrado, busca/filtro por raça, busca por ID (dispara `JogadorNaoEncontradoError`),
 *   edição rápida (`atualizarGato`), exclusão com `confirmarModal()` e botão 1-clique Elenco Demo;
 * - Direita: formulário de cadastro com **matriz 6×6 Raça × Classe** (13 válidas / 23 cadeados clicáveis
 *   que invocam `RacaGato.validarClassePermitida` → `CombinacaoRacaClasseError` real!) e prévia expandida.
 */
export function criarMeusGatosView(opcoes: OpcoesMeusGatosView): {
  readonly elemento: HTMLElement;
  readonly destruir: () => void;
} {
  const { jogo, audio, toast } = opcoes;
  const cleanups: (() => void)[] = [];

  let filtroTexto = "";
  let filtroRaca: CodigoRacaGato | "todas" = "todas";
  let racaSel: CodigoRacaGato = "vira_lata";
  let jobSel: CodigoJobGato = "guerreiro_luz_poste";
  let posSel: PosicaoFormacao = "infantaria";
  let nomeDigitado = "";
  let apelidoDigitado = "Gatos Sem Coleira";
  let idDigitado = String(jogo.proximoIdDisponivel());

  const root = criarEl("section", { classe: "view-container" });
  const listaCol = criarEl("div", {
    classe: "jrpg-panel",
    attrs: { style: "padding:0.9rem;display:flex;flex-direction:column;gap:0.75rem;" },
  });
  const formCol = criarEl("div", {
    classe: "jrpg-panel",
    attrs: { style: "padding:0.9rem;display:flex;flex-direction:column;gap:0.75rem;" },
  });

  const limparCards = (): void => {
    while (cleanups.length > 0) cleanups.pop()?.();
  };

  const abrirEdicao = (id: number): void => {
    try {
      const gato = jogo.consultarGato(id);
      const inpNome = criarEl("input", {
        classe: "input-field",
        attrs: { type: "text", value: gato.nome, maxlength: "32" },
      });
      const inpApelido = criarEl("input", {
        classe: "input-field",
        attrs: { type: "text", value: gato.apelidoGangue, maxlength: "40" },
      });
      const selPos = criarEl("select", {
        classe: "select-field",
        filhos: [
          criarEl("option", { texto: "🛡️ Infantaria (frente)", attrs: { value: "infantaria" } }),
          criarEl("option", { texto: "🏹 Retaguarda (fundo)", attrs: { value: "retaguarda" } }),
        ],
      });
      selPos.value = gato.posicao;

      const modal = abrirModalBase({
        titulo: `Editar #${gato.id} — ${gato.raca.nome}`,
        subtitulo: `${gato.classeNome} (Raça, Job e vitórias são preservados)`,
        tamanho: "sm",
        conteudo: [
          criarEl("label", { texto: "Nome do gato:", filhos: [inpNome] }),
          criarEl("label", { texto: "Apelido da gangue:", filhos: [inpApelido] }),
          criarEl("label", { texto: "Formação preferida:", filhos: [selPos] }),
        ],
        rodape: [
          criarBotao("Cancelar", "btn btn-secondary", () => modal.fechar()),
          criarBotao("Salvar Alterações", "btn btn-primary", () => {
            try {
              jogo.atualizarGato(id, {
                nome: inpNome.value,
                apelidoGangue: inpApelido.value,
                posicaoInicial: selPos.value as PosicaoFormacao,
              });
              audio.tocarSfx("sfx_ui_confirmar");
              toast.sucesso("Ficha atualizada!", `${inpNome.value.trim()} foi salvo no elenco.`);
              modal.fechar();
              renderLista();
            } catch (err) {
              toast.exibirErro(err);
            }
          }),
        ],
      });
    } catch (err) {
      toast.exibirErro(err);
    }
  };

  const renderLista = (): void => {
    limparCards();
    listaCol.replaceChildren();

    const inpBusca = criarEl("input", {
      classe: "input-field",
      attrs: {
        type: "search",
        placeholder: "Filtrar por nome, gangue ou #ID...",
        value: filtroTexto,
      },
    });
    inpBusca.addEventListener("input", () => {
      filtroTexto = inpBusca.value;
      atualizarGridCards();
    });

    const inpConsultaId = criarEl("input", {
      classe: "input-field",
      attrs: {
        type: "number",
        placeholder: "Consultar #ID exato",
        style: "max-width:155px;",
      },
    });
    const btnConsultar = criarBotao("🔎 Buscar ID", "btn btn-secondary btn-sm", () => {
      try {
        const g = jogo.consultarGato(Number(inpConsultaId.value));
        audio.tocarSfx("sfx_ui_clique");
        toast.info(
          `Gato #${g.id} encontrado`,
          `${g.nome} · ${g.raca.nome} · ${g.classeNome} · 🏆 ${g.vitorias} vitória(s).`
        );
      } catch (err) {
        toast.exibirErro(err);
      }
    });

    const selFiltroRaca = criarEl("select", {
      classe: "select-field",
      attrs: { style: "max-width:190px;" },
      filhos: [
        criarEl("option", { texto: "Todas as raças", attrs: { value: "todas" } }),
        ...LISTA_RACAS_GATO.map((r) =>
          criarEl("option", { texto: r.nome, attrs: { value: r.codigo } })
        ),
      ],
    });
    selFiltroRaca.value = filtroRaca;
    selFiltroRaca.addEventListener("change", () => {
      filtroRaca = selFiltroRaca.value as CodigoRacaGato | "todas";
      atualizarGridCards();
    });

    const grid = criarEl("div", { classe: "gatos-lista" });

    const atualizarGridCards = (): void => {
      grid.replaceChildren();
      const termo = filtroTexto.trim().toLowerCase();
      const gatos = jogo.listarGatos().filter((g) => {
        if (filtroRaca !== "todas" && g.raca.codigo !== filtroRaca) return false;
        if (!termo) return true;
        return (
          g.nome.toLowerCase().includes(termo) ||
          g.apelidoGangue.toLowerCase().includes(termo) ||
          g.classeNome.toLowerCase().includes(termo) ||
          String(g.id).includes(termo)
        );
      });

      if (gatos.length === 0) {
        grid.appendChild(
          criarEl("p", {
            texto: "Nenhum gato encontrado. Cadastre ao lado ou carregue o Elenco Demo!",
            attrs: { style: "font-size:0.86rem;color:var(--text-secondary);" },
          })
        );
        return;
      }

      for (const g of gatos) {
        const res = criarCardGato(g, {
          variante: "compacto",
          emUso: Boolean(opcoes.idsEmUsoCampanha?.has(g.id)),
          acoes: [
            criarBotao("👁 Ficha", "btn btn-ghost btn-sm", () => {
              const exp = criarCardGato(g, { variante: "expandido" });
              const modal = abrirModalBase({
                titulo: g.nome,
                subtitulo: `${g.raca.nome} · ${g.classeNome}`,
                tamanho: "md",
                conteudo: exp.elemento,
                rodape: [criarBotao("Fechar", "btn btn-primary", () => modal.fechar())],
                onFechar: () => exp.destruir(),
              });
            }),
            criarBotao("✏ Editar", "btn btn-secondary btn-sm", () => abrirEdicao(g.id)),
            criarBotao("🗑", "btn btn-danger btn-sm", async () => {
              const ok = await confirmarModal({
                titulo: "Excluir gato do elenco?",
                mensagem: `Tem certeza que deseja remover ${g.nome} (#${g.id})? (Se ele estiver em uma campanha ativa, o clone da campanha continua seguro.)`,
                textoConfirmar: "Excluir",
                perigoso: true,
              });
              if (!ok) return;
              try {
                jogo.excluirGato(g.id);
                audio.tocarSfx("sfx_ui_cancelar");
                toast.info("Gato removido", `${g.nome} saiu do cadastro.`);
                idDigitado = String(jogo.proximoIdDisponivel());
                renderLista();
                renderForm();
              } catch (err) {
                toast.exibirErro(err);
              }
            }, { ariaLabel: `Excluir ${g.nome}` }),
          ],
        });
        cleanups.push(res.destruir);
        grid.appendChild(res.elemento);
      }
    };

    listaCol.append(
      criarEl("div", {
        attrs: {
          style: "display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:0.4rem;",
        },
        filhos: [
          criarEl("h2", {
            classe: "font-display",
            texto: `Elenco (${jogo.listarGatos().length})`,
            attrs: { style: "font-size:0.95rem;color:var(--gold-jrpg);" },
          }),
          criarBotao("✨ Carregar Demo (6×6)", "btn btn-heal btn-sm", () => {
            const add = jogo.carregarElencoDemo();
            audio.tocarSfx("sfx_ui_confirmar");
            toast.sucesso(
              "Elenco Demo",
              add.length > 0
                ? `${add.length} gato(s) adicionados!`
                : "Todos os 6 gatos demo já estão cadastrados."
            );
            idDigitado = String(jogo.proximoIdDisponivel());
            renderLista();
            renderForm();
          }),
        ],
      }),
      criarEl("div", {
        attrs: { style: "display:flex;gap:0.4rem;flex-wrap:wrap;" },
        filhos: [inpBusca, selFiltroRaca],
      }),
      criarEl("div", {
        attrs: { style: "display:flex;gap:0.4rem;align-items:center;flex-wrap:wrap;" },
        filhos: [inpConsultaId, btnConsultar],
      }),
      grid
    );

    atualizarGridCards();
  };

  let previewCleanup: (() => void) | null = null;
  const renderForm = (): void => {
    previewCleanup?.();
    previewCleanup = null;
    formCol.replaceChildren();

    const racaAtual = obterRacaPorCodigo(racaSel);
    if (!racaAtual.permiteClasse(jobSel)) {
      jobSel = racaAtual.classesPermitidas[0]!;
    }

    const inpId = criarEl("input", {
      classe: "input-field",
      attrs: { type: "number", min: "1", value: idDigitado, required: "true" },
    });
    inpId.addEventListener("input", () => {
      idDigitado = inpId.value;
    });

    const inpNome = criarEl("input", {
      classe: "input-field",
      attrs: {
        type: "text",
        placeholder: "Ex.: Mingau Relâmpago",
        value: nomeDigitado,
        maxlength: "32",
      },
    });
    inpNome.addEventListener("input", () => {
      nomeDigitado = inpNome.value;
    });

    const inpApelido = criarEl("input", {
      classe: "input-field",
      attrs: { type: "text", value: apelidoDigitado, maxlength: "40" },
    });
    inpApelido.addEventListener("input", () => {
      apelidoDigitado = inpApelido.value;
    });

    const selPos = criarEl("select", {
      classe: "select-field",
      filhos: [
        criarEl("option", { texto: "🛡️ Infantaria (frente)", attrs: { value: "infantaria" } }),
        criarEl("option", { texto: "🏹 Retaguarda (fundo)", attrs: { value: "retaguarda" } }),
      ],
    });
    selPos.value = posSel;
    selPos.addEventListener("change", () => {
      posSel = selPos.value as PosicaoFormacao;
    });

    // Grade de 6 Raças
    const gradeRacas = criarEl("div", {
      classe: "matriz-selecao",
      filhos: LISTA_RACAS_GATO.map((r) => {
        const btn = criarEl("button", {
          classe: `matriz-opcao${r.codigo === racaSel ? " selecionada" : ""}`,
          attrs: { type: "button" },
          filhos: [
            criarEl("strong", { texto: r.nome }),
            criarEl("span", {
              texto: `${r.classesPermitidas.length} Jobs · VID ${r.vidaBase}`,
              attrs: { style: "font-size:0.68rem;color:var(--text-secondary);" },
            }),
          ],
        });
        btn.addEventListener("click", () => {
          racaSel = r.codigo;
          if (!r.permiteClasse(jobSel)) {
            jobSel = r.classesPermitidas[0]!;
          }
          audio.tocarSfx("sfx_ui_clique");
          renderForm();
        });
        return btn;
      }),
    });

    // Grade de 6 Jobs (combinações bloqueadas são CLICÁVEIS e disparam CombinacaoRacaClasseError!)
    const gradeJobs = criarEl("div", {
      classe: "matriz-selecao",
      filhos: LISTA_JOBS_GATO.map((job) => {
        const permitida = racaAtual.permiteClasse(job.codigo);
        const btn = criarEl("button", {
          classe: `matriz-opcao${job.codigo === jobSel && permitida ? " selecionada" : ""}${!permitida ? " bloqueada" : ""}`,
          attrs: {
            type: "button",
            title: permitida
              ? job.resumoMecanica
              : `Combinação proibida para ${racaAtual.nome} — clique para disparar CombinacaoRacaClasseError!`,
          },
          filhos: [
            criarEl("strong", { texto: `${permitida ? "" : "🔒 "}${job.nome}` }),
            criarEl("span", {
              texto: permitida ? job.papel : "Bloqueada p/ esta raça",
              attrs: { style: "font-size:0.68rem;color:var(--text-secondary);" },
            }),
          ],
        });
        btn.addEventListener("click", () => {
          try {
            racaAtual.validarClassePermitida(job.codigo);
            jobSel = job.codigo;
            posSel = job.linhaIdeal;
            audio.tocarSfx("sfx_ui_clique");
            renderForm();
          } catch (err) {
            toast.exibirErro(err);
          }
        });
        return btn;
      }),
    });

    // Prévia viva do gato (CardGato expandido com idle animado!)
    const gatoPreview = criarGato({
      id: Math.max(1, Number(idDigitado) || 999),
      nome: nomeDigitado.trim() || `Novo ${racaAtual.nome.split(" ")[0]}`,
      codigoRaca: racaSel,
      codigoJob: jobSel,
      apelidoGangue: apelidoDigitado.trim() || "Gatos Sem Coleira",
      posicaoInicial: posSel,
    });
    const cardPrev = criarCardGato(gatoPreview, {
      variante: "expandido",
      badgeExtra: "Prévia ao vivo",
    });
    previewCleanup = cardPrev.destruir;

    const btnCadastrar = criarBotao("➕ Cadastrar Gato no Elenco", "btn btn-primary", () => {
      try {
        const criado = jogo.cadastrarGato({
          id: Number(idDigitado),
          nome: nomeDigitado,
          codigoRaca: racaSel,
          codigoJob: jobSel,
          apelidoGangue: apelidoDigitado,
          posicaoInicial: posSel,
        });
        audio.tocarSfx("sfx_ui_confirmar");
        toast.sucesso(
          "Gato cadastrado!",
          `${criado.nome} (#${criado.id} · ${criado.raca.nome} · ${criado.classeNome}) pronto para a briga!`
        );
        nomeDigitado = "";
        idDigitado = String(jogo.proximoIdDisponivel());
        renderLista();
        renderForm();
      } catch (err) {
        toast.exibirErro(err);
      }
    });

    formCol.append(
      criarEl("h2", {
        classe: "font-display",
        texto: "Cadastrar Novo Gato",
        attrs: { style: "font-size:0.95rem;color:var(--gold-jrpg);" },
      }),
      criarEl("div", {
        attrs: { style: "display:grid;grid-template-columns:110px 1fr;gap:0.5rem;" },
        filhos: [
          criarEl("label", {
            attrs: { style: "font-size:0.78rem;font-weight:700;" },
            texto: "ID único",
            filhos: [inpId],
          }),
          criarEl("label", {
            attrs: { style: "font-size:0.78rem;font-weight:700;" },
            texto: "Nome",
            filhos: [inpNome],
          }),
        ],
      }),
      criarEl("div", {
        attrs: { style: "display:grid;grid-template-columns:1fr 1fr;gap:0.5rem;" },
        filhos: [
          criarEl("label", {
            attrs: { style: "font-size:0.78rem;font-weight:700;" },
            texto: "Gangue / Apelido",
            filhos: [inpApelido],
          }),
          criarEl("label", {
            attrs: { style: "font-size:0.78rem;font-weight:700;" },
            texto: "Linha inicial",
            filhos: [selPos],
          }),
        ],
      }),
      criarEl("div", {
        filhos: [
          criarEl("div", {
            texto: "1. Escolha a Raça (6 raças · peculiaridade Sakurai):",
            attrs: { style: "font-size:0.78rem;font-weight:700;margin-bottom:0.3rem;" },
          }),
          gradeRacas,
        ],
      }),
      criarEl("div", {
        filhos: [
          criarEl("div", {
            texto: "2. Escolha o Job (13 combinações válidas · cadeados testam exceção POO):",
            attrs: { style: "font-size:0.78rem;font-weight:700;margin-bottom:0.3rem;" },
          }),
          gradeJobs,
        ],
      }),
      cardPrev.elemento,
      btnCadastrar
    );
  };

  root.append(
    criarEl("div", {
      classe: "view-header",
      filhos: [
        criarEl("div", {
          filhos: [
            criarEl("h1", { classe: "view-header__title", texto: "🐱 Meus Gatos" }),
            criarEl("p", {
              classe: "view-header__subtitle",
              texto:
                "Gerencie seu elenco persistente (CRUD completo, matriz 6×6 blindada e exceções POO reais).",
            }),
          ],
        }),
      ],
    }),
    criarEl("div", { classe: "meus-gatos-grid", filhos: [listaCol, formCol] })
  );

  renderLista();
  renderForm();

  return {
    elemento: root,
    destruir: () => {
      limparCards();
      previewCleanup?.();
      root.remove();
    },
  };
}
