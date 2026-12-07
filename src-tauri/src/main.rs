// Impede abertura de janela de console extra no Windows em builds release.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() {
    bolas_de_pelo_lib::run();
}
