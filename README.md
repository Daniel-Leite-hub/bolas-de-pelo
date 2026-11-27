# Exercício de Revisão – Herança, Polimorfismo e Sobrescrita

Disciplina: Programação Orientada a Objetos (ADS — IFPI)  
Professor: Ely

Sistema simplificado de gerenciamento de um jogo de batalha em TypeScript, revisando encapsulamento, herança, sobrescrita de métodos e polimorfismo.

## Estrutura do Projeto

- `src/jogador.ts` — Classe base `Jogador` com atributos privados (`_id`, `_nome`, `_vida`, `_forcaAtaque`), getters/setter permitidos e regras de ataque, dano, vida e recuperação.
- `src/guerreiro.ts` — Subclasse `Guerreiro` (`extends Jogador`) com `_bonusAtaque` e sobrescrita de `atacar()` reaproveitando `super.atacar()`.
- `src/mago.ts` — Subclasse `Mago` (`extends Jogador`) com `_mana`, sobrescrita de `atacar()` (dano dobrado com consumo de mana) e `recuperarMana()`.
- `src/jogo.ts` — Classe `Jogo` que gerencia o array polimórfico `_jogadores: Jogador[]`, batalhas, consultas, recuperação de mana (`instanceof Mago`) e o desafio `duelar()`.
- `src/app.ts` — Menu interativo no terminal (`prompt-sync`) para cadastrar jogadores, batalhar, duelar e testar o jogo manualmente.
- `src/testes.ts` — Testes automatizados executando o roteiro completo da Seção 7, validações de regras de negócio e o desafio da Seção 9.

## Como Executar

```bash
npm install
npm start   # abre o menu interativo para jogar no terminal
npm test    # executa os testes automatizados da Seção 7 e 9
```

---

## Respostas das Questões Conceituais (Seção 8)

1. **Por que não foi necessário declarar novamente os atributos `_id`, `_nome`, `_vida` e `_forcaAtaque` nas classes `Guerreiro` e `Mago`?**  
   Porque `Guerreiro` e `Mago` herdam de `Jogador` usando `extends`. Assim, eles já recebem toda a estrutura e os métodos da superclasse sem precisar duplicar código.

2. **A classe `Guerreiro` pode acessar diretamente o atributo `_forcaAtaque` da superclasse? Justifique.**  
   Não. Como `_forcaAtaque` é `private` em `Jogador`, ele só pode ser acessado diretamente dentro da própria classe `Jogador`. Nas subclasses, o acesso deve ser feito por meio do getter público `this.forcaAtaque` ou chamando métodos públicos/herdados como `super.atacar()`.

3. **Qual a diferença entre acessar `this._forcaAtaque` e `this.forcaAtaque`?**  
   `this._forcaAtaque` acessa diretamente o atributo privado (só permitido dentro da classe `Jogador`). Já `this.forcaAtaque` chama o método `get forcaAtaque()`, que é público e pode ser usado tanto pelas subclasses quanto por código externo.

4. **Por que não foi implementado um método `set` para a propriedade `vida`?**  
   Para proteger o encapsulamento e garantir as regras de negócio. Se houvesse um `set vida`, qualquer código poderia colocar valores inválidos (como negativos ou maiores que 100). Alterar a vida apenas por `receberDano()` e `recuperarVida()` garante que os limites de `0` a `100` sejam sempre respeitados.

5. **Qual a finalidade da palavra reservada `super()` nos construtores das subclasses?**  
   `super()` chama o construtor da superclasse (`Jogador`) para inicializar os atributos herdados (`_id`, `_nome`, `_vida` e `_forcaAtaque`) com as validações já definidas lá, antes de a subclasse inicializar seus próprios atributos.

6. **Qual a diferença entre utilizar `super()` e `super.atacar()`?**  
   `super()` é usado dentro do construtor da subclasse para chamar o construtor da superclasse. Já `super.atacar()` é usado dentro de um método sobrescrito para reaproveitar a implementação do método `atacar()` definida na superclasse.

7. **Por que foi possível armazenar objetos das três classes em um único array do tipo `Jogador[]`?**  
   Por causa do polimorfismo de herança: como `Guerreiro` e `Mago` estendem `Jogador`, todo `Guerreiro` e todo `Mago` também "é um" `Jogador`, podendo ser armazenado e manipulado por uma referência do tipo da superclasse.

8. **Onde ocorre a sobrescrita de métodos no exercício?**  
   No método `atacar(adversario: Jogador)` das subclasses `Guerreiro` e `Mago`, que redefinem o comportamento do ataque herdado de `Jogador` para incluir o bônus de ataque do guerreiro e o ataque mágico com mana do mago.

9. **Por que foi necessário utilizar `instanceof` no método `recuperarMana()`, mas não no método `batalhar()`?**  
   Porque `atacar()` existe na superclasse `Jogador` e está disponível para todos os tipos de jogadores, então o polimorfismo resolve automaticamente qual versão executar em `batalhar()`. Já `recuperarMana()` existe apenas em `Mago`, então é preciso verificar com `instanceof Mago` antes de chamar o método.

10. **O que precisaria ser alterado na classe `Jogo` caso fosse criada uma nova subclasse chamada `Arqueiro`, que também sobrescrevesse `atacar()`?**  
    Nada precisaria ser alterado na classe `Jogo`. Como ela trabalha com a superclasse `Jogador` e usa polimorfismo em `incluir()`, `batalhar()`, `duelar()` e nas consultas, o `Arqueiro` funcionaria automaticamente.
