# 心海獸開發指引

## 專案
Traditional Chinese psychology-exploration website. Preserve the gentle watercolor character identity, eight families, three stages and private local progress.

## Commands
- Node.js 22.13 or newer. The pinned Supabase Auth SDK is bundled locally; local checks require no service credentials. Runtime Google/Email configuration is documented separately.
- npm test — pure scoring, migration, asset and HTTP checks.
- npm run check — source compilation, asset checks and supported CSS/HTML structure.
- npm run dev — serves dist/ on 0.0.0.0:5173 with automatic browser refresh on saved file changes. PORT and HOST may be overridden.

## Files
- dist/data.js: three legacy exploration questionnaires.
- dist/main.js, dist/v2.css: legacy routes, analysis and PNG cards.
- dist/growth-core.js: eight families, eight spectrum types, twelve questions, growth thresholds, rewards and backup validation. Pure logic, exposed as MindseaGrowth.
- dist/growth-ui.js, dist/growth.css: centered companion homepage, corner quiz companion, garden, personality routes, character gallery.
- dist/assets/growth/: 40 transparent WebP assets. The selected tiger beast file is tiger-beast-v2.webp.
- docs/DESIGN.md: character personalities, sources and growth design.

- dist/reflection-core.js and dist/reflection-ui.js: emotion-first check-ins, six guided reflection themes, browser-local drafts, self-map and separate validated backups.

- dist/test-history-core.js, dist/test-history-ui.js and dist/test-history.css: immutable completed-test snapshots, local history browsing and separate validated merge backups.

- dist/atelier-ui.js and dist/atelier.css apply the approved Xiyu watercolor art direction. Keep typography and live controls separate from the illustration; preserve emotion-first entry and mobile layout.
- dist/atelier-polish.css and dist/atelier-motion.js refine the integrated scene, gold ornaments and motion. Respect reduced-motion preference, keep actions immediate, preserve reading position and focus on same-route refreshes, and do not replay entrances for autosaves.
- dist/assets/atelier/ contains the approved hero and result portrait; growth/kun-human-female.webp is the new Xiyu full-body art. Do not revert her lantern-keeper outfit to the older heroine.

- dist/atelier-header.css is the final header refinement layer: light ivory surface, muted lavender navigation, contained original logo, centered desktop links and separate primary action. Keep the existing menu and action elements when rearranging so their handlers remain attached.
- dist/atelier-frames.css owns panel frames using rococo-panel-frame.svg (slice 96); side-card portraits end before full-width actions and mobile portals stack.
- Per the 2026-12-08 request, dist/atelier-buttons.css loads last and owns ALL button/control skins. Use scroll-corner-{primary,secondary,selected}.svg: rectangular fine gold double lines with mirrored four-corner scrolls and small leaf sprigs, based on the user's latest reference. One 40-unit nine-slice frame is shared by primary/secondary actions, choices, tabs, header navigation, menu and close controls. Do not restore the superseded logo-button star/blossom or acanthus button art. Keep real border space, fixed square corners, no outset, no oval underlay and no pseudo-frame. Centre controls within their own cards and forms; centre flex action groups as a unit and on wrapped rows. Mixed text/action cards give the button its own centred row. Keep the header/menu/close utility positions and existing handlers, selected/disabled/focus/reduced-motion/forced-color states. Panel framing is unchanged.
- dist/atelier-responsive.css loads after the other styles and owns the homepage layout: one wide hero with its own a-hero-visual surface, no desktop sidebar, related cards below. Desktop shows the original 3:2 artwork at natural ratio; at 1100px and below copy follows the image, and at 700px and below the approved portrait crop is preserved. Never restore the illustration as a cover background for the whole hero-plus-portals scene.
- Keep the homepage header sticky and in normal flow so its actual height reserves space above Xiyu's artwork on mobile and desktop; do not restore a fixed overlay.
- The official logo is the user-supplied circular Heartsea Beasts / 拾光修燈所 mark in dist/assets/brand/. Keep the full design and transparency intact. Original PNG and provenance are in docs/brand/. Do not replace it with a beast avatar or generated wordmark.

## Preserve
- Storage keys mindsea-v2 and mindsea-garden-v3; keep old four-family backups compatible.
- Growth thresholds: beast 0, chibi 80, human 200. The legacy journal reward event now means a self-care action with an optional note; never restore minimum text disclosure for points. Gender shares family growth; families grow independently. No decay.
- Gender is fictional character appearance/story and never affects a user's personality score.
- Original exploratory questionnaires, not clinical diagnosis or validated psychometric scales. Preserve tied types.
- Latest product direction is quiz-first: the first main exploration after login should be the heartsource assessment, followed by reflection/practice branches. dist/heartsource-core.js now defines an ORIGINAL 36-item, 12-direction values exploration grounded in Schwartz constructs, not a validated personality instrument. It uses its own heartsource test ID and immutable release. The old soul test remains twelve questions/eight types and its old snapshots must never be rescored. See docs/PSYCHOLOGY-IMPLEMENTATION.md. Keep immediate calming/support options available without completing a quiz.
- Reflection summaries use the user's own words; never infer diagnoses, fixed identities, relationship types or career aptitude from free text. No progress rewards or streak penalties for disclosing feelings. Do not infer true hidden motives, dangerousness or a numeric overload/“blackening” threshold from heartsource labels.
- Reflection storage uses mindsea-reflection-v1 separately from garden saves. Keep backup import validated, drafts resumable, and all private text escaped in HTML.
- Test history uses mindsea-test-history-v1 separately from current answers. Retakes append; viewing/importing history never grants growth rewards. Preserve unknown legacy dates and frozen question/answer/result snapshots. History backup merges; garden/reflection backups retain their existing behavior.
- Per the 2026-12-09 user request, authenticated accounts default to automatic backup of all domains (garden, journal, reflection, drafts, learning and test history). Remove the initial enable/upload consent button; disclose the default and scope at login and in privacy copy. This is a service setting, never fabricate an explicit consent record. Keep anonymous progress local and honor existing pauses and deletion. Statistical participation is independently opt-in, off for new accounts. Use verified server identity, never an owner ID from the browser. Keep statistical consent separate and never analyze private text.
- server/member-auth.mjs verifies Supabase Google/Email bearer tokens when explicitly configured; otherwise retain Sites identity for the current private testing site. Never put passwords or service-role keys in Sites, browsers, or source. The Supabase Edge API uses only the platform-injected server role key. Incomplete external settings fail closed; do not fall back to Sites after an external token fails.
- On 2026-12-04 the user selected Supabase Free for authentication AND all application data. This supersedes the earlier Auth-only plan, Remote PostgreSQL schema, five published result sets (including the 36-item heartsource), v2 setting-read RPC and JWT-protected Edge API are provisioned; transactions/RLS were verified on 2026-12-05. Edge API version 8 implements the 2026-12-09 default automatic backup behavior, with no schema change. The v2 RPC delegates unchanged operations to v1 inside one transaction; keep both functions. On 2026-12-06 the owner confirmed redirect settings and continued with default Email links because they have no SMTP/domain. The owner-private test release uses Supabase for auth/data with MEMBER_EMAIL_MODE=link, MEMBER_EMAIL_TEST_ONLY=true, SUPABASE_GOOGLE_ENABLED=true. Keep the D1 binding for rollback. Google Auth login was observed, while full application and cross-device acceptance remain unverified; do not call this a public-ready release. See docs/SUPABASE-MIGRATION.md. Do not claim a remote project was provisioned without a confirmed provider result, auto-upgrade to a paid plan, or merge accounts by email.
- dist/learning-core.js and learning-content.js provide optional practice progress, heartsource drafts and at most 60 self-reported emotion points; discovery-ui.js owns the new routes. All skills stay unlocked, use no paid AI and never derive hidden motives or pressure thresholds. Automatic backup uses setting notice 2026-12-09-auto-backup-v1; preserve explicit paused settings. Do not revive the superseded per-attempt opt-in checkbox.
- dist/member-ui.js manages account-scoped device binding and conflict-aware full snapshots. Keep revision compare-and-swap on the server. Automatically configure a new account and back up device progress only after account ownership checks. Automatically hydrate empty or unchanged devices; preserve both versions and require a choice for conflicting changes, including unsaved form input. Never automatically adopt another account’s content. Keep pause/delete controls; full deletion retains only identity and paused settings to prevent silent recreation. Full snapshot history is unverified and never counted in statistics.
- server/worker.mjs exposes same-origin APIs with verified identity and D1. Published questionnaire/template rows are immutable. Keep imported local history outside statistics, preserve all ties, and never accept client-computed scores for new attempts.
- Admin sees only opted-in aggregate statistics with minimum ten distinct accounts and whole-distribution suppression for small cells. Never expose raw user answers through an admin endpoint.
- db/schema.ts and drizzle/ define migration-owned tables. Generate append-only migrations using npm run db:generate; no runtime schema changes.
- npm run build packages dist/ frontend and server/ API into outputs/deploy. Keep outputs, local databases and real user data out of Git.
- Do not place credentials, user backups, journals or .env files in Git.
- Cloudflare compatibility_date 2026-12-01 rejects fetch redirect:error before sending any request. All server-side Supabase requests use redirect:manual and reject non-success/3xx without following or forwarding credentials. Preserve the authenticated-path regression test; anonymous health alone does not exercise the proxy.
- server/postgres-db.mjs maps fixed server operations to service-only atomic RPCs. Supabase statistics are computed on demand; its three cache operations are local no-ops. Keep the Supabase data/auth provider flags together and fail closed for incomplete configuration.
- Supabase administrator grants require an explicitly designated Email; the user explicitly designated their statistics administrator and it has been added; inspect actual remote state, never infer grants from the Site owner. Never auto-promote the owner or first signup.
- Default Email links need no template edit; custom OTP templates now require custom SMTP in the owner's dashboard. Google was configured and enabled in runtime revision 3; real Auth login events were observed on 2026-12-07. Keep it enabled. PKCE links must open in the requesting browser. Keep the current private Site audience. See docs/MEMBERSHIP-SETUP.md; do not claim actual provider sign-in was tested using mocks.
- The character atlas always displays the final human form with no form selector. Family and gender selection remain available; actual garden growth still starts as a beast.
- Do not replace illustrated characters with emoji or CSS placeholders.
- Keep the page usable on mobile; family picker scrolls horizontally.

## Working across devices
Commit finished source and assets to the repository. A cloud task's uncommitted files are not automatically shared into every other task. This repository is the source of truth. The development preview is a running-task preview, not an always-on published website.
