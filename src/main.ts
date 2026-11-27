import "./styles/main.css";

const appRoot = document.querySelector<HTMLDivElement>("#app");

if (appRoot) {
  appRoot.innerHTML = `
    <main class="boot-screen">
      <div class="boot-card">
        <span class="badge">POO • IFPI • Em Desenvolvimento</span>
        <h1>Bolas de Pelo: Guerra dos Becos</h1>
        <p>
          Fundação web (Vite + TypeScript strict + Vitest) e sistema de exceções
          personalizadas configurados. Em breve, a guerra territorial dos gatos começa aqui!
        </p>
      </div>
    </main>
  `;
}
