# 心海獸開發指引

## 專案
Traditional Chinese psychology-exploration website. Preserve the gentle watercolor character identity, eight families, three stages and private local progress.

## Commands
- Node.js 20 or newer. No runtime dependencies or API keys.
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

## Preserve
- Storage keys mindsea-v2 and mindsea-garden-v3; keep old four-family backups compatible.
- Growth thresholds: beast 0, chibi 80, human 200. Gender shares family growth; families grow independently. No decay.
- Gender is fictional character appearance/story and never affects a user's personality score.
- Original exploratory questionnaires, not clinical diagnosis or validated psychometric scales. Preserve tied types.
- Start with present feelings and needs before deeper exploration. Reflection summaries use the user's own words; never infer diagnoses, fixed identities, relationship types or career aptitude from free text. No progress rewards or streak penalties for disclosing feelings.
- Reflection storage uses mindsea-reflection-v1 separately from garden saves. Keep backup import validated, drafts resumable, and all private text escaped in HTML.
- Test history uses mindsea-test-history-v1 separately from current answers. Retakes append; viewing/importing history never grants growth rewards. Preserve unknown legacy dates and frozen question/answer/result snapshots. History backup merges; garden/reflection backups retain their existing behavior.
- Journal/answers remain browser-local. Do not claim account sync or cloud player saves.
- Do not place credentials, user backups, journals or .env files in Git.
- The character atlas always displays the final human form with no form selector. Family and gender selection remain available; actual garden growth still starts as a beast.
- Do not replace illustrated characters with emoji or CSS placeholders.
- Keep the page usable on mobile; family picker scrolls horizontally.

## Working across devices
Commit finished source and assets to the repository. A cloud task's uncommitted files are not automatically shared into every other task. This repository is the source of truth. The development preview is a running-task preview, not an always-on published website.
