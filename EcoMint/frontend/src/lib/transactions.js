/**
 * EcoMint Stellar transaction helpers.
 *
 * earnXLM    — treasury → user  (geri dönüşüm ödülü, treasury imzalar)
 * purchaseWithXLM — user → merchant  (satın alma, Freighter imzalar)
 */

import {
  Keypair,
  TransactionBuilder,
  BASE_FEE,
  Networks,
  Operation,
  Asset,
  Memo,
} from "@stellar/stellar-sdk";
import { signTransaction } from "@stellar/freighter-api";
import { horizon, config, explorerTxLink } from "./stellar";

const TREASURY_SECRET  = import.meta.env.VITE_TREASURY_SECRET;
const MERCHANT_PUBLIC  = import.meta.env.VITE_MERCHANT_PUBLIC;

function xlmString(amount) {
  return parseFloat(amount).toFixed(7);
}

/** Treasury → recipient: geri dönüşüm ödülü olarak XLM gönderir. */
export async function earnXLM(recipientAddress, amount, memo = "EcoMint recycle reward") {
  const keypair = Keypair.fromSecret(TREASURY_SECRET);
  const account = await horizon.loadAccount(keypair.publicKey());

  const tx = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: config.networkPassphrase,
  })
    .addOperation(
      Operation.payment({
        destination: recipientAddress,
        asset: Asset.native(),
        amount: xlmString(amount),
      })
    )
    .addMemo(Memo.text(memo.slice(0, 28)))
    .setTimeout(30)
    .build();

  tx.sign(keypair);
  const result = await horizon.submitTransaction(tx);
  return { hash: result.hash, explorerLink: explorerTxLink(result.hash) };
}

/** User (Freighter) → merchant: satın alma ödemesi. */
export async function purchaseWithXLM(fromAddress, amount, itemName) {
  const account = await horizon.loadAccount(fromAddress);

  const tx = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: config.networkPassphrase,
  })
    .addOperation(
      Operation.payment({
        destination: MERCHANT_PUBLIC,
        asset: Asset.native(),
        amount: xlmString(amount),
      })
    )
    .addMemo(Memo.text(itemName.slice(0, 28)))
    .setTimeout(30)
    .build();

  const { signedTxXdr, error } = await signTransaction(tx.toXDR(), {
    networkPassphrase: config.networkPassphrase,
  });

  if (error) throw new Error(error);

  const signed = TransactionBuilder.fromXDR(signedTxXdr, config.networkPassphrase);
  const result = await horizon.submitTransaction(signed);
  return { hash: result.hash, explorerLink: explorerTxLink(result.hash) };
}
