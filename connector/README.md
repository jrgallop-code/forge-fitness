# Private Level Up pilot

This is separate from the anonymous sample Worker. Do not bind the anonymous worker to user data. No production deploy on merge. Use Node 24. Run npm ci, npm test, node smoke.mjs and npx wrangler deploy --dry-run. Smoke uses mocked session, DB and KV and the real OAuth library. Unit tests use SQLite.

Before activation:
* Provision an isolated OAUTH_KV namespace and replace the zero placeholder. Use a disposable D1 replica for staging. Apply schema.sql to the intended D1 only after checking the users and backups schema. This service has DB binding access, so audit before production.
* Configure the verified Level Up account ID as PILOT_USER_ID and exact ChatGPT production callback as CALLBACK, both in Worker settings. Missing values deny all access. Add the connect.leveluphypertrophy.com custom domain, disable request logging of query parameters and apply rate limits. Confirm no public caching. Pin the issuer and app origins as configured.
* Serve connect.html at the root of the signed-in Level Up PWA with frame-ancestors 'none' and allow only the Google Identity and Apple sign-in SDKs during login. Consent reloads without SDKs. Deploy the existing-only Google route first. Check Apple web origin registration for app.leveluphypertrophy.com and run node login-test.mjs. Verify session and backup format on a test account. The consent screen approves requested scopes together. Disconnect invalidates this grant at the database and leaves saved drafts for their seven-day lifetime.
* Configure a private ChatGPT OAuth connection to https://connect.leveluphypertrophy.com/mcp using training.read and/or drafts.write. Test real redirect, PKCE, token refresh, disconnect, account deletion, scope restriction and mismatched owner rejection. Confirm draft review at /connect.html and manual import. Do not advertise automatic iOS sync. Keep pilot private until consent, retention, deletion, input limits, anti-abuse controls and privacy disclosures are reviewed.
* Roll back by disabling the custom domain and revoking grants. No edits to existing backups or plans are needed.

## Nutrition scope
The optional nutrition.read grant exposes only recent daily totals and bodyweight; no food names or account identity. Staging uses isolated D1 OAuth storage and synthetic data. Live activation and automatic routine sync remain separate release gates.


## Bounded analysis and program preview test candidate

- Default and maximum analysis range: 60 inclusive calendar dates; optional 7, 14, or 30 days.
- Workout sets use the app's stored canonical pounds; logged workout date takes precedence over completion timestamp. Unknown/custom exercises remain visible, including metadata where saved. Warmups and explicitly incomplete sets are excluded; drop sets are separated. Circuit and cardio sources are not yet included.
- Nutrition records containing FatSecret references lack persistent nutrient values. Report unavailable totals, entry-level missing counts and clearly labelled known subtotals, not false zeroes. Do not persist or bulk hydrate FatSecret nutrients without confirming the applicable API agreement. Weight history is independent.
- Preview plan is read-only, uses Level Up's existing catalogue and app-hosted thumbnail paths (no live image reachability test yet), renders via MCP Apps and offers text fallback. Saving remains a separate existing tool. MCP prompts and an analysis_options tool provide scoped suggestions.
- The production backup API still sends one indexed whole backup per summary; the 60-day cap reduces output and filtering, not SQL rows or backup transport. The redundant /v1/me request in getSummary is removed when the Worker has verified the user for this specific request. OAuth list ASCII prefixes use indexed ranges, with aggregate D1 metadata logged where available.
- Do not deploy this candidate over the live staging Worker until its live authentication/configuration and consent scopes have been diffed against this repository. Run existing OAuth and login smoke tests, verify tools/list, resource rendering, and compare real workouts to the app on-device. Measure D1 query analytics before/after a small real test. This branch alone does not change the iOS app or live connector.
