/**
 * Generates fresh testnet treasury + merchant keypairs, funds via Friendbot,
 * and writes them to ../.env. Idempotent: keeps existing .env if it already
 * has VITE_TREASURY_SECRET unless --force is passed.
 */

import { Keypair } from "@stellar/stellar-sdk";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ENV_PATH = path.resolve(__dirname, "..", ".env");
const force = process.argv.includes("--force");

async function friendbot(address) {
  const res = await fetch(`https://friendbot.stellar.org?addr=${address}`);
  if (!res.ok) throw new Error(`Friendbot failed for ${address}: ${res.status} ${res.statusText}`);
  return res.json();
}

function parseEnv(text) {
  const map = {};
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) map[m[1]] = m[2];
  }
  return map;
}

function serializeEnv(map) {
  return Object.entries(map)
    .map(([k, v]) => `${k}=${v}`)
    .join("\n") + "\n";
}

async function main() {
  let existing = {};
  if (fs.existsSync(ENV_PATH)) {
    existing = parseEnv(fs.readFileSync(ENV_PATH, "utf8"));
  }

  if (existing.VITE_TREASURY_SECRET && !force) {
    console.log(".env already has VITE_TREASURY_SECRET; skipping (use --force to regenerate).");
    console.log("Treasury :", existing.VITE_TREASURY_PUBLIC);
    console.log("Merchant :", existing.VITE_MERCHANT_PUBLIC);
    return;
  }

  const treasury = Keypair.random();
  const merchant = Keypair.random();

  console.log("Treasury public :", treasury.publicKey());
  console.log("Merchant public :", merchant.publicKey());
  console.log("Funding via Friendbot...");

  await friendbot(treasury.publicKey());
  await new Promise(r => setTimeout(r, 1500));
  await friendbot(merchant.publicKey());
  await new Promise(r => setTimeout(r, 1500));

  const merged = {
    ...existing,
    VITE_TREASURY_SECRET: treasury.secret(),
    VITE_TREASURY_PUBLIC: treasury.publicKey(),
    VITE_MERCHANT_PUBLIC: merchant.publicKey(),
  };
  fs.writeFileSync(ENV_PATH, serializeEnv(merged));
  console.log("\nWrote", ENV_PATH);
}

main().catch(err => {
  console.error("ERROR:", err.message);
  process.exit(1);
});
