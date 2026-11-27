import promptSync from "prompt-sync";
import { Guerreiro } from "./guerreiro.js";
import { Jogador } from "./jogador.js";
import { Jogo } from "./jogo.js";
import { Mago } from "./mago.js";

const input = promptSync();

class App {
  private _jogo: Jogo = new Jogo();

  constructor() {
    this.carregarJogadoresIniciais();
  }

  private carregarJogadoresIniciais(): void {
    this._jogo.incluir(new Jogador(1, "Arthur", 100, 15));
    this._jogo.incluir(new Guerreiro(2, "Thor", 100, 20, 10));
    this._jogo.incluir(new Mago(3, "Merlin", 100, 15, 20));
  }

  private formatarJogador(j: Jogador): string {
    const status = j.estaVivo() ? "Vivo" : "Derrotado";

    if (j instanceof Guerreiro) {
      return `[ID ${j.id}] ${j.nome} (Guerreiro) | Vida: ${j.vida} | Ataque: ${j.forcaAtaque} | Bônus: ${j.bonusAtaque} | ${status}`;
    }

    if (j instanceof Mago) {
      return `[ID ${j.id}] ${j.nome} (Mago) | Vida: ${j.vida} | Ataque: ${j.forcaAtaque} | Mana: ${j.mana} | ${status}`;
    }

    return `[ID ${j.id}] ${j.nome} (Jogador) | Vida: ${j.vida} | Ataque: ${j.forcaAtaque} | ${status}`;
  }

  private lerNumero(mensagem: string): number {
    return Number(input(mensagem));
  }

  private cadastrarJogador(): void {
    console.log("\n--- Cadastrar Jogador ---");
    console.log("1 - Jogador comum | 2 - Guerreiro | 3 - Mago");
    const tipo = input("Tipo: ");
    const id = this.lerNumero("ID: ");
    const nome = input("Nome: ");
    const vida = this.lerNumero("Vida inicial (0 a 100): ");
    const forcaAtaque = this.lerNumero("Força de ataque: ");

    let jogador: Jogador;

    if (tipo === "2") {
      const bonus = this.lerNumero("Bônus de ataque: ");
      jogador = new Guerreiro(id, nome, vida, forcaAtaque, bonus);
    } else if (tipo === "3") {
      const mana = this.lerNumero("Mana inicial (0 a 100): ");
      jogador = new Mago(id, nome, vida, forcaAtaque, mana);
    } else {
      jogador = new Jogador(id, nome, vida, forcaAtaque);
    }

    const incluido = this._jogo.incluir(jogador);
    console.log(incluido ? "Jogador cadastrado!" : "Erro: já existe jogador com esse ID.");
  }

  private listarVivos(): void {
    console.log("\n--- Jogadores Vivos ---");
    const vivos = this._jogo.listarJogadoresVivos();

    if (vivos.length === 0) {
      console.log("Nenhum jogador vivo.");
      return;
    }

    for (const j of vivos) {
      console.log(this.formatarJogador(j));
    }
    console.log(`Total de vivos: ${this._jogo.contarJogadoresVivos()}`);
  }

  private consultarJogador(): void {
    const id = this.lerNumero("\nID do jogador: ");
    const jogador = this._jogo.consultar(id);

    if (jogador === null) {
      console.log("Jogador não encontrado.");
      return;
    }

    console.log(this.formatarJogador(jogador));
  }

  private batalhar(): void {
    console.log("\n--- Batalhar (1 ataque) ---");
    const idAtacante = this.lerNumero("ID do atacante: ");
    const idAdversario = this.lerNumero("ID do adversário: ");

    const atacante = this._jogo.consultar(idAtacante);
    const adversario = this._jogo.consultar(idAdversario);

    if (atacante === null || adversario === null) {
      console.log("Um dos jogadores não foi encontrado.");
      return;
    }

    if (idAtacante === idAdversario) {
      console.log("Um jogador não pode atacar a si mesmo.");
      return;
    }

    if (!atacante.estaVivo() || !adversario.estaVivo()) {
      console.log("Ambos os jogadores precisam estar vivos para batalhar.");
      return;
    }

    const vidaAntes = adversario.vida;
    this._jogo.batalhar(idAtacante, idAdversario);
    const dano = vidaAntes - adversario.vida;

    console.log(`${atacante.nome} atacou ${adversario.nome} e causou ${dano} de dano!`);
    console.log(this.formatarJogador(adversario));
  }

  private duelar(): void {
    console.log("\n--- Duelar (até derrotar) ---");
    const id1 = this.lerNumero("ID do 1º jogador: ");
    const id2 = this.lerNumero("ID do 2º jogador: ");

    const vencedor = this._jogo.duelar(id1, id2);

    if (vencedor === null) {
      console.log("Não foi possível realizar o duelo.");
      return;
    }

    console.log(`Vencedor do duelo: ${vencedor.nome}!`);
    console.log(this.formatarJogador(vencedor));
  }

  private recuperarVida(): void {
    const id = this.lerNumero("\nID do jogador: ");
    const valor = this.lerNumero("Quantidade de vida para recuperar: ");
    const jogador = this._jogo.consultar(id);

    if (jogador === null) {
      console.log("Jogador não encontrado.");
      return;
    }

    jogador.recuperarVida(valor);
    console.log(this.formatarJogador(jogador));
  }

  private recuperarMana(): void {
    const id = this.lerNumero("\nID do mago: ");
    const valor = this.lerNumero("Quantidade de mana para recuperar: ");
    const jogador = this._jogo.consultar(id);

    if (jogador === null) {
      console.log("Jogador não encontrado.");
      return;
    }

    if (!(jogador instanceof Mago)) {
      console.log(`${jogador.nome} não é um Mago. Operação não realizada.`);
      return;
    }

    this._jogo.recuperarMana(id, valor);
    console.log(this.formatarJogador(jogador));
  }

  private consultarMaisForte(): void {
    const maisForte = this._jogo.consultarMaisForte();

    if (maisForte === null) {
      console.log("\nNenhum jogador vivo.");
      return;
    }

    console.log("\n--- Jogador Mais Forte ---");
    console.log(this.formatarJogador(maisForte));
  }

  private excluirJogador(): void {
    const id = this.lerNumero("\nID do jogador para excluir: ");
    const excluido = this._jogo.excluir(id);
    console.log(excluido ? "Jogador excluído." : "Jogador não encontrado.");
  }

  public executar(): void {
    console.log("=== Jogo de Batalha (POO) ===");
    console.log("Jogadores iniciais carregados: Arthur (1), Thor (2) e Merlin (3).");

    let opcao = "";
    do {
      console.log("\n===== MENU =====");
      console.log("1 - Cadastrar jogador");
      console.log("2 - Listar jogadores vivos");
      console.log("3 - Consultar jogador");
      console.log("4 - Batalhar (1 ataque)");
      console.log("5 - Duelar (até a derrota)");
      console.log("6 - Recuperar vida");
      console.log("7 - Recuperar mana (Mago)");
      console.log("8 - Consultar mais forte");
      console.log("9 - Excluir jogador");
      console.log("0 - Sair");

      opcao = input("Escolha uma opção: ");

      switch (opcao) {
        case "1":
          this.cadastrarJogador();
          break;
        case "2":
          this.listarVivos();
          break;
        case "3":
          this.consultarJogador();
          break;
        case "4":
          this.batalhar();
          break;
        case "5":
          this.duelar();
          break;
        case "6":
          this.recuperarVida();
          break;
        case "7":
          this.recuperarMana();
          break;
        case "8":
          this.consultarMaisForte();
          break;
        case "9":
          this.excluirJogador();
          break;
        case "0":
          console.log("Encerrando o jogo...");
          break;
        default:
          console.log("Opção inválida.");
      }
    } while (opcao !== "0");
  }
}

const app = new App();
app.executar();
