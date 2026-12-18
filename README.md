# Casa Shilp website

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

## Design Studio AI & Email Setup (Optional for local dev, required for live AI/email)

Copy `.env.example` to `.env.local` and fill in your credentials:

- **Cloudflare Workers AI** (`CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`) — Uses `FLUX.1 Schnell` for text prompts and `FLUX.2 Klein 4B` when a reference image is uploaded (covered by Cloudflare's 10,000 neurons/day free tier).
- **Resend** (`RESEND_API_KEY`, `STUDIO_EMAIL_TO`, `STUDIO_EMAIL_FROM`) — Emails submitted Design Studio briefs (with concept & reference images attached) and enquiries to your studio (3,000 emails/month free tier).

Without these keys set, the Design Studio runs in local illustrative preview mode and falls back to email/WhatsApp links.

## Deploy to Vercel

The repository includes `vercel.json` configured for a Vite static build. The production domain is <https://casashilp.com/>. DNS is managed at the domain registrar and must point to the Vercel records shown by `vercel domains verify casashilp.com`. From this folder, install the Vercel CLI and deploy:

```sh
npm install --global vercel
vercel login
vercel --prod
```

Follow the CLI prompts to link this folder to your Vercel account. The final production deployment URL can be shared with visitors. Vercel's CLI deployment flow is documented at <https://vercel.com/docs/projects/deploy-from-cli>.

Enquiry submission and design concept generation are frontend demonstrations; no API/backend is connected. Images and fonts are loaded from external providers.
