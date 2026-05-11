/**
 * EcoMint Soroban transaction helpers.
 *
 * earnXLM         — treasury → user (geri dönüşüm ödülü, treasury imzalar)
 * purchaseWithXLM — user → merchant (satın alma, Freighter imzalar)
 *
 * Both helpers route through the EcoMintContract on Stellar testnet:
 *   reward_recycle(student, amount, reason)  — treasury auths
 *   purchase(student, merchant, amount, item) — student auths
 *
 * The contract internally calls the native XLM Stellar Asset Contract for the
 * actual on-chain transfer, so balances still settle in real XLM and per-user
 * / per-merchant stats are kept on-chain.
 */

import {
  Address,
  BASE_FEE,
  Contract,
  Keypair,
  TransactionBuilder,
  nativeToScVal,
  rpc as StellarRpc,
} from "@stellar/stellar-sdk";
import { signTransaction } from "@stellar/freighter-api";
import { config, rpc, explorerTxLink } from "./stellar";

const TREASURY_SECRET = import.meta.env.VITE_TREASURY_SECRET;
const TREASURY_PUBLIC = import.meta.env.VITE_TREASURY_PUBLIC;
const MERCHANT_PUBLIC = import.meta.env.VITE_MERCHANT_PUBLIC;
const ECOMINT_CONTRACT_ID = import.meta.env.VITE_ECOMINT_CONTRACT_ID;

/** XLM (decimal) → contract stroops (i128). */
function xlmToStroops(amount) {
  const stroops = Math.round(parseFloat(amount) * 10_000_000);
  return BigInt(stroops);
}

function requireContract() {
  if (!ECOMINT_CONTRACT_ID) {
    throw new Error("VITE_ECOMINT_CONTRACT_ID set değil");
  }
}

async function buildContractTx(sourceAddress, method, args) {
  requireContract();
  const account = await rpc.getAccount(sourceAddress);
  const contract = new Contract(ECOMINT_CONTRACT_ID);
  return new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: config.networkPassphrase,
  })
    .addOperation(contract.call(method, ...args))
    .setTimeout(180)
    .build();
}

async function waitForTx(hash) {
  let result = await rpc.getTransaction(hash);
  let attempts = 0;
  while (result.status === "NOT_FOUND" && attempts < 30) {
    await new Promise((r) => setTimeout(r, 1000));
    result = await rpc.getTransaction(hash);
    attempts += 1;
  }
  if (result.status !== "SUCCESS") {
    throw new Error(`İşlem başarısız oldu: ${result.status}`);
  }
  return result;
}

/**
 * Treasury → recipient: Soroban kontratı üzerinden geri dönüşüm ödülü.
 * Treasury keypair işlemi imzalar; öğrenci wallet'ından imza istenmez.
 */
export async function earnXLM(recipientAddress, amount, memo = "EcoMint recycle reward") {
  if (!TREASURY_SECRET) throw new Error("VITE_TREASURY_SECRET set değil");
  const keypair = Keypair.fromSecret(TREASURY_SECRET);

  const args = [
    nativeToScVal(Address.fromString(recipientAddress), { type: "address" }),
    nativeToScVal(xlmToStroops(amount), { type: "i128" }),
    nativeToScVal(memo.slice(0, 56), { type: "string" }),
  ];

  const tx = await buildContractTx(keypair.publicKey(), "reward_recycle", args);

  const sim = await rpc.simulateTransaction(tx);
  if (StellarRpc.Api.isSimulationError(sim)) {
    throw new Error(sim.error);
  }

  const assembled = StellarRpc.assembleTransaction(tx, sim).build();
  assembled.sign(keypair);

  const send = await rpc.sendTransaction(assembled);
  if (send.status === "ERROR") {
    throw new Error("İşlem ağ tarafından reddedildi");
  }
  await waitForTx(send.hash);

  return { hash: send.hash, explorerLink: explorerTxLink(send.hash) };
}

/**
 * User (Freighter) → merchant: Soroban kontratı üzerinden satın alma.
 * Öğrenci Freighter ile imzalar; treasury imzasız.
 */
export async function purchaseWithXLM(fromAddress, amount, itemName) {
  if (!MERCHANT_PUBLIC) throw new Error("VITE_MERCHANT_PUBLIC set değil");

  const args = [
    nativeToScVal(Address.fromString(fromAddress), { type: "address" }),
    nativeToScVal(Address.fromString(MERCHANT_PUBLIC), { type: "address" }),
    nativeToScVal(xlmToStroops(amount), { type: "i128" }),
    nativeToScVal(itemName.slice(0, 56), { type: "string" }),
  ];

  const tx = await buildContractTx(fromAddress, "purchase", args);

  const sim = await rpc.simulateTransaction(tx);
  if (StellarRpc.Api.isSimulationError(sim)) {
    throw new Error(sim.error);
  }
  const assembled = StellarRpc.assembleTransaction(tx, sim).build();

  const { signedTxXdr, error } = await signTransaction(assembled.toXDR(), {
    networkPassphrase: config.networkPassphrase,
  });
  if (error) throw new Error(error);

  const signed = TransactionBuilder.fromXDR(signedTxXdr, config.networkPassphrase);
  const send = await rpc.sendTransaction(signed);
  if (send.status === "ERROR") {
    throw new Error("İşlem ağ tarafından reddedildi");
  }
  await waitForTx(send.hash);

  return { hash: send.hash, explorerLink: explorerTxLink(send.hash) };
}

export const ECOMINT_TREASURY_PUBLIC = TREASURY_PUBLIC;
export const ECOMINT_MERCHANT_PUBLIC = MERCHANT_PUBLIC;
