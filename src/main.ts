import "./styles/main.css";
import { AssetResolver } from "./ui/AssetResolver";

document.documentElement.dataset["periodo"] = "dia";
document.documentElement.dataset["lente"] = "felina";
AssetResolver.registrarFontesLocais();

const appRoot = document.querySelector<HTMLDivElement>("#app");

if (appRoot) {
  appRoot.innerHTML = `
    <main class="boot-screen">
      <div class="boot-card jrpg-panel">
        <span class="badge-pill badge-pill--gold">POO • IFPI • Passo 4.4 Pronto</span>
        <h1>Bolas de Pelo: Guerra dos Becos</h1>
        <p>
          Infraestrutura base de UI, Design System (Dia/Noite × Lente Felina/Humana),
          AssetResolver (180/180 assets), Web Audio procedural (11 BGMs / 58 SFX) e
          motor de VFX 32-bit carregados com sucesso.
        </p>
      </div>
    </main>
  `;
}
