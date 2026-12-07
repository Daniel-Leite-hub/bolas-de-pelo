import "./styles/main.css";
import { AppShell } from "./ui/AppShell";

const root = document.querySelector<HTMLDivElement>("#app");
if (root) {
  new AppShell(root);
}
