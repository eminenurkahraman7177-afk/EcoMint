/**
 * EcoMint demo transaction script
 * Generates treasury + merchant accounts, funds via Friendbot,
 * then sends a real XLM payment on Stellar testnet.
 */

import {
  Keypair,
  Horizon,
  TransactionBuilder,
  Networks,
  Operation,
  Asset,
  Memo,
} from "@stellar/stellar-sdk";

const HORIZON_URL = "https://horizon-testnet.stellar.org";
const EXPLORER   = "https://stellar.expert/explorer/testnet";
const horizon    = new Horizon.Server(HORIZON_URL);

async function friendbot(address) {
  const res = await fetch(`https://friendbot.stellar.org?addr=${address}`);
  if (!res.ok) throw new Error(`Friendbot failed for ${address}: ${res.statusText}`);
  return res.json();
}

async function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

async function main() {
  console.log("=== EcoMint Demo Transaction ===\n");

  // 1. Generate keypairs
  const treasury = Keypair.random();
  const merchant  = Keypair.random();

  console.log("Treasury  public :", treasury.publicKey());
  console.log("Merchant  public :", merchant.publicKey());
  console.log("\nFunding via Friendbot...");

  await friendbot(treasury.publicKey());
  await sleep(2000);
  await friendbot(merchant.publicKey());
  await sleep(2000);

  // Verify balances
  const treasuryAcc = await horizon.loadAccount(treasury.publicKey());
  const xlm = treasuryAcc.balances.find(b => b.asset_type === "native");
  console.log(`Treasury funded: ${xlm.balance} XLM\n`);

  // 2. Build payment: treasury → merchant (1 XLM — demo purchase)
  const AMOUNT = "1.0000000";
  const txAccount = await horizon.loadAccount(treasury.publicKey());

  const tx = new TransactionBuilder(txAccount, {
    fee: "100",
    networkPassphrase: Networks.TESTNET,
  })
    .addOperation(
      Operation.payment({
        destination: merchant.publicKey(),
        asset: Asset.native(),
        amount: AMOUNT,
      })
    )
    .addMemo(Memo.text("EcoMint purchase demo"))
    .setTimeout(30)
    .build();

  tx.sign(treasury);

  console.log("Submitting transaction...");
  const result = await horizon.submitTransaction(tx);

  const txHash = result.hash;
  const explorerLink = `${EXPLORER}/tx/${txHash}`;

  console.log("\n✅ Transaction SUCCESS");
  console.log("──────────────────────────────────────────");
  console.log("Hash    :", txHash);
  console.log("Amount  :", AMOUNT, "XLM");
  console.log("From    :", treasury.publicKey());
  console.log("To      :", merchant.publicKey());
  console.log("Explorer:", explorerLink);
  console.log("──────────────────────────────────────────");

  // 3. Print keys for frontend config
  console.log("\n--- Frontend Config (TESTNET ONLY) ---");
  console.log(`VITE_TREASURY_SECRET=${treasury.secret()}`);
  console.log(`VITE_TREASURY_PUBLIC=${treasury.publicKey()}`);
  console.log(`VITE_MERCHANT_PUBLIC=${merchant.publicKey()}`);
}

main().catch(err => {
  console.error("ERROR:", err.message);
  process.exit(1);
});
