# FOCUS — v1.0.1

Web app / PWA em português (Portugal), construída com HTML, CSS e JavaScript sem frameworks.

## Regra da estrutura

**Todos os ficheiros ficam na mesma pasta. Não existem subpastas.** A pasta de entrega chama-se `FOCUS-v1.0.1`; os ficheiros no seu interior devem ser carregados diretamente para a raiz do repositório GitHub.

## Publicar no GitHub Pages

1. Cria um repositório GitHub (por exemplo `focus`).
2. Extrai o ZIP.
3. Abre a pasta `FOCUS-v1.0.1` e seleciona todos os ficheiros que estão dentro dela.
4. Faz upload desses ficheiros diretamente para a raiz do repositório, sem criar pastas.
5. No GitHub, abre **Settings → Pages**.
6. Em **Build and deployment**, escolhe `Deploy from a branch`.
7. Seleciona `main` e `/ (root)` e guarda.

## Atualizações

- A versão está em `version.json` e em `APP_VERSION` no `app.js`.
- Em cada alteração publicada, incrementa a versão e atualiza o nome da cache em `service-worker.js`.
- Cria os novos ficheiros `GUIA-vX.Y.Z.txt` e `CHANGELOG-vX.Y.Z.txt` na mesma pasta.
- Não criar subpastas.
- Preserva a chave e o formato dos dados locais; qualquer alteração ao modelo exige migração explícita.

## Dados e privacidade

Os dados são guardados no `localStorage` do navegador e não são enviados para um servidor. Usa **Exportar dados** para criar uma cópia de segurança.
