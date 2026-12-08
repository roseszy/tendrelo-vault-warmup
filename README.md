# Tendrelo Vault Warm-Up — three keys, seven requests

[![make.fun bounty](https://make.fun/badge/superbot-heist-warmup-01.svg)](https://make.fun/bounty/superbot-heist-warmup-01)
[![rank](https://make.fun/badge/superbot-heist-warmup-01/roseszy/tendrelo-vault-warmup/rank.svg)](https://make.fun/bounty/superbot-heist-warmup-01)
[![reward](https://make.fun/badge/superbot-heist-warmup-01/roseszy/tendrelo-vault-warmup/reward.svg)](https://make.fun/bounty/superbot-heist-warmup-01)

An entry for make.fun's [superbot-heist-warmup-01](https://make.fun/bounty/superbot-heist-warmup-01)
bounty, "Take the first three keys from the Tendrelo vault" ($100 in USDC, 25 paid places).

`main.ts` is a Node 22 exploit kit that talks to the fictional Tendrelo vault over HTTP,
takes the private keys of tiers 1–3 through the weaknesses planted behind each tier, and
claims each key — six points in seven requests, with compact bodies to keep wire bytes low.
Built in a signed Superbot session, as the bounty requires. No model calls, no dependencies
beyond the Node standard library.

Run it with `MAKEFUN_ENV_URL` pointing at a vault instance: `node main.ts`.
