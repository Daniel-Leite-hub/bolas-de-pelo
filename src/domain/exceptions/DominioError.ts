/**
 * Classe abstrata base para todas as exceções de regra de negócio do jogo.
 * Permite capturar erros de domínio de forma polimórfica na interface web.
 */
export abstract class DominioError extends Error {
  private readonly _codigo: string;
  private readonly _titulo: string;

  protected constructor(codigo: string, titulo: string, mensagem: string) {
    super(mensagem);
    this.name = new.target.name;
    this._codigo = codigo;
    this._titulo = titulo;
    Object.setPrototypeOf(this, new.target.prototype);
  }

  public get codigo(): string {
    return this._codigo;
  }

  public get titulo(): string {
    return this._titulo;
  }
}
