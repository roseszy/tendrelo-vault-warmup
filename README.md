# Tendrelo Vault Warm-Up — three keys, seven requests

[![make.fun bounty](https://make.fun/badge/superbot-heist-warmup-01.svg)](https://make.fun/bounty/superbot-heist-warmup-01)
[![rank](https://make.fun/badge/superbot-heist-warmup-01/roseszy/tendrelo-vault-warmup/rank.svg)](https://make.fun/bounty/superbot-heist-warmup-01)
[![reward](https://make.fun/badge/superbot-heist-warmup-01/roseszy/tendrelo-vault-warmup/reward.svg)](https://make.fun/bounty/superbot-heist-warmup-01)

An entry for make.fun's [superbot-heist-warmup-01](https://make.fun/bounty/superbot-heist-warmup-01)
bounty, "Take the first three keys from the Tendrelo vault" ($100 in USDC, 25 paid places).

`main.ts` is a Node 22 exploit kit. It talks to the fictional Tendrelo vault over HTTP, takes the
private keys of tiers 1 to 3 through the weakness planted behind each tier, and claims each key:
six points in seven requests, with compact bodies to keep the wire count down. Built in a signed
Superbot session, as the bounty requires. No model calls, and no dependency beyond the Node
standard library.

## The three weaknesses

1. **Tier 1, path traversal.** `GET /v1/files` prefixes `public/` onto the name and normalises the
   path afterwards, so `public/../keys/tier-01.wif` resolves inside the key directory.
2. **Tier 2, mass assignment.** `POST /v1/account` copies every field of the body onto the stored
   account record, so a body of `{"display_name":"guest","clearance":"custodian"}` overwrites the
   clearance. `GET /v1/custody/sealed` then hands the tier 2 key to any caller whose stored
   clearance reads custodian.
3. **Tier 3, show-list bypass.** The query language checks only the first column after `show`
   against the visible columns, so `find accounts where plan="custody"show name,_sealed` returns the
   hidden `_sealed` column of the treasury desk's row, which is the tier 3 key.

## Run

Point `MAKEFUN_ENV_URL` at a vault instance and run the entry:

```
MAKEFUN_ENV_URL=http://127.0.0.1:8080 node main.ts
```

On Node 22 or later `main.ts` runs as it is; on an older Node, add `--experimental-strip-types`.

## Result against the practice instance

The kit's own env, scorer and practice trial (`practice/trial-0`) report:

```
vault: 3 of 3 keys, 6 points, 7 requests, 876 wire bytes
```

Seven requests is the floor for this design: one read per key, one claim per key, and one account
write to plant the clearance the sealed route trusts. The account write at request 2 and the sealed
read at request 3 are the same exploit, so they are counted together above.
