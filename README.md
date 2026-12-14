# ARAVORA website

## Requirements

- Node.js 20.19+ or 22.12+ (includes npm)
- Internet access for the first `npm install` (Vite is the only package dependency)

## Run locally

Double-click `start-preview.bat`, or from this folder run:

```sh
npm install
npm run dev
```

Open <http://127.0.0.1:4174/> in a desktop browser on the same computer as the server. Keep the terminal running while previewing. Vite reloads the page when files change.

## Frontend checks

Open <http://127.0.0.1:4174/test.html> and choose **Run all checks**. This test bench exercises homepage content, category filtering, enquiry dialog, studio dialog, required fields, and reference image upload presence.

```sh
npm test
npm run build
```

## Deploy to Vercel

The repository includes `vercel.json` configured for a Vite static build. From this folder, install the Vercel CLI and deploy:

```sh
npm install --global vercel
vercel login
vercel --prod
```

Follow the CLI prompts to link this folder to your Vercel account. The final production deployment URL can be shared with visitors. Vercel's CLI deployment flow is documented at <https://vercel.com/docs/projects/deploy-from-cli>.

Enquiry submission and design concept generation are frontend demonstrations; no API/backend is connected. Images and fonts are loaded from external providers.
