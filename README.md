<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/195b03eb-b9b3-43ad-ae40-7528afda3a95

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Admin (editar conteúdo)

```
npm run admin
```

Abre `http://localhost:3000/admin.html` — um editor local para projetos, capas, galerias, case studies, créditos e a página Motion.

- Os textos ficam em `src/data/projects.json`, `caseStudies.json` e `motion.json`; uploads vão direto para `public/`.
- **Salvar** (ou Ctrl+S) grava os JSONs; o site aberto em `localhost:3000` atualiza na hora.
- Para publicar: commit + push, como sempre.
- O admin só existe no `npm run dev`/`npm run admin` — não vai para o build de produção.
