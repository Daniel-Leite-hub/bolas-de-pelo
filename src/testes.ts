import assert from "node:assert";
import { Guerreiro } from "./guerreiro.js";
import { Jogador } from "./jogador.js";
import { Jogo } from "./jogo.js";
import { Mago } from "./mago.js";

function testarRoteiroPrincipal(): void {
  const jogo = new Jogo();

  const arthur = new Jogador(1, "Arthur", 100, 15);
  const thor = new Guerreiro(2, "Thor", 100, 20, 10);
  const merlin = new Mago(3, "Merlin", 100, 15, 20);

  assert.strictEqual(jogo.incluir(arthur), true);
  assert.strictEqual(jogo.incluir(thor), true);
  assert.strictEqual(jogo.incluir(merlin), true);

  // 1. Arthur ataca Thor -> Thor fica com 85 de vida
  jogo.batalhar(1, 2);
  assert.strictEqual(thor.vida, 85);

  // 2. Thor ataca Merlin -> Merlin fica com 70 de vida
  jogo.batalhar(2, 3);
  assert.strictEqual(merlin.vida, 70);

  // 3. Merlin ataca Arthur -> Arthur fica com 70 de vida (usa 10 de mana)
  jogo.batalhar(3, 1);
  assert.strictEqual(arthur.vida, 70);
  assert.strictEqual(merlin.mana, 10);

  // 4. Merlin ataca Arthur novamente -> Arthur fica com 40 de vida (usa 10 de mana)
  jogo.batalhar(3, 1);
  assert.strictEqual(arthur.vida, 40);
  assert.strictEqual(merlin.mana, 0);

  // 5. Merlin ataca Arthur pela terceira vez -> Arthur fica com 25 de vida (sem mana)
  jogo.batalhar(3, 1);
  assert.strictEqual(arthur.vida, 25);
  assert.strictEqual(merlin.mana, 0);

  // 6. Thor ataca Arthur -> Arthur fica com 0 de vida
  jogo.batalhar(2, 1);
  assert.strictEqual(arthur.vida, 0);
  assert.strictEqual(arthur.estaVivo(), false);

  // 7. Arthur tenta atacar Thor -> ataque não realizado
  jogo.batalhar(1, 2);
  assert.strictEqual(thor.vida, 85);

  // 8. Contar jogadores vivos -> 2 jogadores
  assert.strictEqual(jogo.contarJogadoresVivos(), 2);

  // 9. Listar jogadores vivos -> Thor e Merlin
  const vivos = jogo.listarJogadoresVivos();
  assert.deepStrictEqual(
    vivos.map((j) => j.nome),
    ["Thor", "Merlin"]
  );

  // 10. Recuperar 30 de mana de Merlin -> Merlin fica com 30 de mana
  jogo.recuperarMana(3, 30);
  assert.strictEqual(merlin.mana, 30);

  // 11. Consultar jogador mais forte -> Thor
  const maisForte = jogo.consultarMaisForte();
  assert.strictEqual(maisForte?.nome, "Thor");

  // 12. Incluir outro jogador com ID 2 -> inclusão não realizada
  const duplicado = new Jogador(2, "Outro", 100, 10);
  assert.strictEqual(jogo.incluir(duplicado), false);

  // 13. Recuperar 50 de mana de Thor -> operação não realizada
  jogo.recuperarMana(2, 50);
  assert.strictEqual(thor.vida, 85);

  console.log("Roteiro principal (Seção 7): OK");
}

function testarRegrasExtrasEDesafio(): void {
  // Limites de vida, força, bônus e mana
  const j = new Jogador(10, "Teste", 150, -5);
  assert.strictEqual(j.vida, 100);
  assert.strictEqual(j.forcaAtaque, 1);

  j.receberDano(-10);
  assert.strictEqual(j.vida, 100);
  j.receberDano(30);
  assert.strictEqual(j.vida, 70);
  j.recuperarVida(-20);
  assert.strictEqual(j.vida, 70);
  j.recuperarVida(50);
  assert.strictEqual(j.vida, 100);
  j.nome = "Teste Renomeado";
  assert.strictEqual(j.nome, "Teste Renomeado");

  const g = new Guerreiro(11, "Guts", 100, 20, -10);
  assert.strictEqual(g.bonusAtaque, 0);
  g.bonusAtaque = -5;
  assert.strictEqual(g.bonusAtaque, 0);
  g.bonusAtaque = 10;
  assert.strictEqual(g.bonusAtaque, 10);

  const m = new Mago(12, "Gandalf", 100, 15, 120);
  assert.strictEqual(m.mana, 100);
  m.recuperarMana(-15);
  assert.strictEqual(m.mana, 100);

  // Exclusão, auto-ataque, empate em consultarMaisForte e duelo (Seção 9)
  const arena = new Jogo();
  const guerreiro = new Guerreiro(1, "Thor", 100, 20, 10);
  const mago = new Mago(2, "Merlin", 100, 20, 20);

  arena.incluir(guerreiro);
  arena.incluir(mago);

  // Auto-ataque ignorado
  arena.batalhar(1, 1);
  assert.strictEqual(guerreiro.vida, 100);

  // Empate de forcaAtaque -> retorna o primeiro encontrado
  assert.strictEqual(arena.consultarMaisForte()?.id, 1);

  // Duelo entre Thor (dano 30) e Merlin (forca 20 -> dano 40 com mana, 20 sem mana)
  // Turno 1: Thor -> Merlin (70), Merlin -> Thor (60, mana 10)
  // Turno 2: Thor -> Merlin (40), Merlin -> Thor (20, mana 0)
  // Turno 3: Thor -> Merlin (10), Merlin -> Thor (0, mana 0) -> Merlin vence!
  const vencedor = arena.duelar(1, 2);
  assert.strictEqual(vencedor?.nome, "Merlin");
  assert.strictEqual(guerreiro.estaVivo(), false);
  assert.strictEqual(mago.vida, 10);

  // Duelo com jogador derrotado ou consigo mesmo retorna null
  assert.strictEqual(arena.duelar(1, 2), null);
  assert.strictEqual(arena.duelar(1, 1), null);

  // Exclusão
  assert.strictEqual(arena.excluir(2), true);
  assert.strictEqual(arena.excluir(99), false);
  assert.strictEqual(arena.consultar(2), null);

  console.log("Regras extras e desafio duelar() (Seção 9): OK");
}

testarRoteiroPrincipal();
testarRegrasExtrasEDesafio();
console.log("Todos os testes passaram!");
