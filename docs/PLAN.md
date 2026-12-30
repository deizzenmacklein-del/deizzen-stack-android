## Execution rule (updated)
"SAVE TOKENS": build, run tests, commit and push without waiting for approval. If backend tests pass, merge to `main` and push. Publish app updates and the APK without asking. Fix errors and push again. Keep reports short: commit, result, what to do.

Hard limits still apply:
- No secrets in code or chat.
- No changes to ports 80, 443, or tunnelling.
- Do not break the bot.
- No push to `deizzen-stack` from Freebuff unless write access is confirmed for the acting identity. If Freebuff cannot push the backend, DEIZZEN or a backend admin applies the `app-api` patch and the VPS command below.

## Access (as of this plan update)
- Mobile repo `deizzenmacklein-del/deizzen-stack-android`: Freebuff CAN push to `preview`. Latest mobile commit: 378d339.
- Backend repo `deizzenmacklein-del/deizzen-stack`: Freebuff CANNOT push (no write access confirmed). Branch `app-api` does not exist yet on the server. Backend builds run locally and ship as a patch + VPS command for a backend admin.
