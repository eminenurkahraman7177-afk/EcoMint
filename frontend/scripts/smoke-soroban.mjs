/**
 * Calls the deployed EcoMintContract.reward_recycle from the treasury keypair
 * directly (no Vite, no Freighter), verifying the Soroban migration end-to-end
 * against testnet.
 */

import {
  Address,
  BASE_FEE,
  Contract,
  Keypair,
  Networks,
  TransactionBuilder,
  nativeToScVal,
  scValToNative,
  rpc as StellarRpc,
} from "@stellar/stellar-sdk";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ENV_PATH = path.resolve(__dirname, "..", ".env");
const env = Object.fromEntries(
  fs.readFileSync(ENV_PATH, "utf8")
    .split(/\r?\n/)
    .map(l => l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/))
    .filter(Boolean)
    .map(m => [m[1], m[2]])
);

const RPC_URL = "https://soroban-testnet.stellar.org";
const PASSPHRASE = Networks.TESTNET;
const rpc = new StellarRpc.Server(RPC_URL);

const treasury = Keypair.fromSecret(env.VITE_TREASURY_SECRET);
const contract = new Contract(env.VITE_ECOMINT_CONTRACT_ID);

async function call(method, args, signer = treasury, sourcePublic = treasury.publicKey()) {
  const account = await rpc.getAccount(sourcePublic);
  const tx = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: PASSPHRASE,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(180)
    .build();

  const sim = await rpc.simulateTransaction(tx);
  if (StellarRpc.Api.isSimulationError(sim)) throw new Error(`sim ${method}: ${sim.error}`);
  const assembled = StellarRpc.assembleTransaction(tx, sim).build();
  assembled.sign(signer);

  const send = await rpc.sendTransaction(assembled);
  if (send.status === "ERROR") throw new Error(`send ${method} ERROR`);
  let res = await rpc.getTransaction(send.hash);
  while (res.status === "NOT_FOUND") {
    await new Promise(r => setTimeout(r, 1000));
    res = await rpc.getTransaction(send.hash);
  }
  if (res.status !== "SUCCESS") throw new Error(`tx ${method} ${res.status}`);
  return { hash: send.hash, retval: res.returnValue ? scValToNative(res.returnValue) : null };
}

async function simulate(method, args) {
  const account = await rpc.getAccount(treasury.publicKey());
  const tx = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: PASSPHRASE,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(60)
    .build();
  const sim = await rpc.simulateTransaction(tx);
  if (StellarRpc.Api.isSimulationError(sim)) throw new Error(sim.error);
  return scValToNative(sim.result.retval);
}

async function main() {
  console.log("Contract :", env.VITE_ECOMINT_CONTRACT_ID);
  console.log("Treasury :", treasury.publicKey());

  const studentAddr = env.VITE_MERCHANT_PUBLIC;

  console.log("\n[ pre-state ]");
  console.log(" total_rewarded :", await simulate("total_rewarded", []));
  console.log(" user.recycle   :", (await simulate("get_user_stats", [
    nativeToScVal(Address.fromString(studentAddr), { type: "address" }),
  ])).recycled_count);

  console.log("\n[ reward_recycle 0.05 XLM → student ]");
  const reward = await call("reward_recycle", [
    nativeToScVal(Address.fromString(studentAddr), { type: "address" }),
    nativeToScVal(BigInt(500_000), { type: "i128" }),
    nativeToScVal("smoke node", { type: "string" }),
  ]);
  console.log(" hash    :", reward.hash);
  console.log(" returned:", reward.retval);

  console.log("\n[ post-state ]");
  console.log(" total_rewarded :", await simulate("total_rewarded", []));
  const stats = await simulate("get_user_stats", [
    nativeToScVal(Address.fromString(studentAddr), { type: "address" }),
  ]);
  console.log(" user.recycle   :", stats.recycled_count, " total_earned:", stats.total_earned);

  console.log("\n✅ Soroban migration verified end-to-end");
}

main().catch(err => {
  console.error("ERROR:", err.message);
  process.exit(1);
});
