# Diário de Utilização de IA — *Bolas de Pelo: Guerra dos Becos*

Registro incremental de consultas relevantes feitas à Inteligência Artificial durante o desenvolvimento, destacando o **prompt utilizado**, o **resultado** e a **validação crítica realizada** (base para a Seção 7 do `README.md`).

| Fase | Prompt / Solicitação Utilizada | Resultado e Validação Crítica |
| :--- | :--- | :--- |
| **Fase 0 — Concepção e Arquitetura** | *"Desenvolva o corpo do projeto para servir de base como roteiro para nossas decisões de design (sistemas, classes, tema, arte, ferramentas e escopo) a partir do edital e do exercício de revisão no GitHub."* | A IA inspecionou o repositório `Atividade Revisao 2` e conduziu uma entrevista de decisões passo a passo (`/grill-me` + `/plan`). Validamos a necessidade de selar a tag `baseline` antes da migração para Vite e definimos o escopo realista para projeto individual (6 classes jogáveis + 1 chefe, 5 territórios, 4 status e 4 modos). |
| **Fase 1 — Infraestrutura e Exceções** | *"Configure Vite + TypeScript strict + Vitest + GitHub Pages e crie uma hierarquia de exceções personalizadas seguindo o padrão `_nomeAtributo`."* | Foi criada a superclasse abstrata `DominioError` com `Object.setPrototypeOf` (evitando quebra do `instanceof` em subclasses de `Error` no TypeScript) e 6 exceções específicas. Validado com `tsc --noEmit`, `vitest run` e `vite build`. |
