# Project Architecture

- Keep Danique HQ in `src/components/hq`, protected routes in `_authenticated/admin` and authenticated RPCs in `hq.functions.ts`; enforce the pinned owner role and MFA in database policies and every RPC, because public pages must stay unchanged and private access must never rely on UI checks.

- Keep traject total prices and promotion deadlines in shared browser-safe data reused by price displays and service schema, because all website price references must stay consistent.
- Derive the promotion countdown from shared price data, ending after the full final Dutch calendar day; keep the mobile menu outside the translated header wrapper so viewport overlays remain correctly positioned.

- Store uploaded page photography as optimized WebP files behind Lovable Assets pointers, because this keeps binary media out of the repository while preserving stable imports.
- Keep optional photo-specific alt text in recipe data and reuse it in list, detail and related recipes, because each view must describe the same photograph consistently.
- Keep recipe search metadata and schema construction in a browser-safe SEO helper separate from recipe content; this preserves supplied wording and prevents invented servings, times or nutrition facts.
- Dienstpagina's (1:1 hormoon- en bloedsuikertraject) gebruiken het blauw van de site als accent — `--primary-deep` voor kleine labeltjes en de lead, `bg-primary-dark` met witte tekst voor de volle band, `bg-secondary/20` voor de zachte FAQ-band en standaard blauwe knoppen met een witte knop op de band — omdat de gebruiker de bloedsuikerpagina als referentie noemde; groen komt alleen voor als `--olive` zelf (`#C9C07D`, hue 53), zonder afgeleide tinten.
- Old free e-book URLs are server routes returning 301 to /e-book-weekmenu (relative Location), so links keep working in preview and live.
- Keep the page security policy in `__root.tsx` allowing the Lovable Cloud host (`*.lovable.cloud`, https and wss) in connect-src, because sign-in, password reset and HQ access checks call it from the browser.
- Keep scheduled HQ work as App Workflows in `src/lib/workflows`, with each step calling an idempotent database function through the server-only admin client, because scheduled runs have no signed-in user and a repeated run must not move tasks or save a week twice.
- Keep every Plug&Pay call in `src/lib/plugpay.server.ts` and every MailBlue call in `src/lib/mailblue.server.ts`, both GET-only, with their math and mapping in browser-safe `hq-finance.ts` and `hq-leads.ts`; the signed webhook at `/api/public/plugpay` only names what changed and idempotent database functions (`hq_pp_link`, `hq_leads_import`) do the linking, because HQ must never change data in those services and a repeated sync must not create a client, purchase or lead twice.
- Keep every Instagram call in `src/lib/instagram.server.ts`, read-only apart from Meta's token renewal, with its math in browser-safe `hq-instagram.ts`; the access token lives in a table only the server-only admin client can read and is sent as a header (Meta's renewal call alone takes it as a parameter), because it must never reach the browser or a log.
