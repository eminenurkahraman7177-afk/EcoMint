<div align="center">

# 🌿 EcoMint

### Campus Green Payment Platform on Stellar

**Students pay with XLM. Merchants receive TRY settlements. Every payment rewards recycling.**

[![Stellar Testnet](https://img.shields.io/badge/Stellar-Testnet-6C63FF?style=for-the-badge&logo=stellar&logoColor=white)](https://stellar.expert/explorer/testnet)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev)
[![Freighter](https://img.shields.io/badge/Freighter-Wallet-6C63FF?style=for-the-badge)](https://www.freighter.app)
[![License: MIT](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

</div>

---

## 📋 Table of Contents

1. [What is EcoMint?](#-what-is-ecomint)
2. [Live Demo Transaction](#-live-demo-transaction)
3. [How It Works](#-how-it-works)
4. [Architecture](#-architecture)
5. [Tech Stack](#-tech-stack)
6. [Project Structure](#-project-structure)
7. [Stellar Accounts (Testnet)](#-stellar-accounts-testnet)
8. [Getting Started](#-getting-started)
9. [Smart Contract](#-smart-contract)
10. [Project Screenshots](#-project-screenshots)
11. [Stellar Concepts Explained](#-stellar-concepts-explained)
12. [API Reference](#-api-reference)
13. [FAQ](#-faq)
14. [Resources](#-resources)

---

## 🌿 What is EcoMint?

EcoMint is a **Web3 campus payment platform** built on the **Stellar blockchain**. It connects students, campus canteens, and recycling infrastructure through real on-chain XLM (Lumen) transactions.

### The Problem It Solves

| Pain Point | EcoMint Solution |
|---|---|
| Campus payments are cash-only or require proprietary cards | Pay with your Stellar wallet (Freighter) from any device |
| Recycling has no tangible incentive | Earn real XLM rewards sent on-chain by the EcoMint treasury |
| Merchants wait days for settlements | Every QR payment records on Stellar in ~5 seconds |
| Token economies are siloed & fake | All balances are real XLM, verifiable on any explorer |

### Core Loop

```
Student recycles plastic bottle
         ↓
Treasury sends 0.08 XLM on-chain (Stellar testnet)
         ↓
Student uses XLM balance to buy lunch at campus canteen
         ↓
Freighter signs payment → 0.28 XLM → Merchant wallet
         ↓
Every transaction is immutably recorded on Stellar
```

---

## 🔗 Live Demo Transaction

> A real purchase transaction from a student's Freighter wallet to the EcoMint merchant account, recorded on Stellar Testnet.

### Transaction Details

| Field | Value |
|---|---|
| **Transaction Hash** | `b9070df5181b05e10cda16ab458133e376111bd3c71df9dfa726cf4463432e3e` |
| **Operation ID** | `10143870939566081` |
| **Ledger** | `2,361,804` |
| **Date** | `2026-05-03 · 13:51:33 UTC` |
| **Type** | `Payment · Native XLM` |
| **Amount** | **`0.2800000 XLM`** |
| **Fee** | `100 stroops (0.00001 XLM)` |
| **Memo** | `Akdeniz Salata Bowl` |
| **Network** | `Stellar Testnet` |
| **Status** | ✅ `SUCCESS` |

### Accounts Involved

| Role | Address |
|---|---|
| **From** (Student · Freighter) | [`GCGLJK...UMQSKB`](https://stellar.expert/explorer/testnet/account/GCGLJKOIQGOX3WGJ4UQYZYJYEEDL4OEYXPROA5Z7AYHYPYBXYWUMQSKB) |
| **To** (Merchant) | [`GA3KTY...TTDHF`](https://stellar.expert/explorer/testnet/account/GA3KTYWNTVNCD2WYBQD4OPXO3BK27V6RXDD6FBO2VMBMNK6PYGLTTDHF) |

### 🌐 Explorer Links

```
Full transaction:
https://stellar.expert/explorer/testnet/tx/b9070df5181b05e10cda16ab458133e376111bd3c71df9dfa726cf4463432e3e

Operation record:
https://stellar.expert/explorer/testnet/tx/10143870939566080#10143870939566081
```

> **What this proves:** The student connected their Freighter wallet, selected *"Akdeniz Salata Bowl"* (0.28 XLM = ~28 TRY), confirmed in Freighter, and the signed payment landed on-chain within seconds — no backend, no database row, no intermediary.

---

### Demo Setup Transaction

During deployment setup, a treasury-to-merchant smoke test was also recorded:

| Field | Value |
|---|---|
| **Hash** | `a3c2aa13d9593d5658dce7b648198f1284319026452010865073118f793340a6` |
| **Amount** | `1.0000000 XLM` |
| **Memo** | `EcoMint purchase demo` |
| **Explorer** | [View →](https://stellar.expert/explorer/testnet/tx/a3c2aa13d9593d5658dce7b648198f1284319026452010865073118f793340a6) |

---

## ⚙️ How It Works

### 1 · Wallet Connection

```
Student opens EcoMint → clicks "Connect with Freighter"
           ↓
Freighter extension prompts for permission
           ↓
App receives public key (G-address) — never the secret key
           ↓
XLM balance fetched from Stellar Horizon API in real time
```

### 2 · Earning XLM (Recycling Reward)

```
Student submits recycling proof (QR / camera / photo)
           ↓
EcoMint Treasury signs & broadcasts payment: Treasury → Student
           ↓
Reward lands in student's wallet on-chain (~5 seconds)
           ↓
Balance updates automatically from Stellar Horizon
```

| Recycling Action | XLM Reward |
|---|---|
| QR scan confirmation | 0.1000 XLM |
| Camera photo upload | 0.1400 XLM |
| Photo file upload | 0.1200 XLM |
| Plastic bottles (×5) | 0.0800 XLM |
| Paper / cardboard (1 kg) | 0.1800 XLM |
| Reusable cup purchase | 0.0600 XLM |
| E-waste (battery / cable) | 0.4000 XLM |

### 3 · Paying at the Canteen (XLM → Merchant)

```
Student selects item → clicks "Pay with QR"
           ↓
App builds Stellar payment transaction (student → merchant)
with item name as memo
           ↓
Freighter opens → user reviews amount & destination → confirms
           ↓
Signed XDR submitted to Stellar Horizon
           ↓
Transaction hash returned → explorer link shown in history
```

| Campus Item | XLM Price | TRY Equivalent |
|---|---|---|
| Hot Club Sandwich | 0.34 XLM | 34 TRY |
| Mediterranean Salad Bowl | 0.28 XLM | 28 TRY |
| Filter Coffee | 0.16 XLM | 16 TRY |
| Green Smoothie | 0.22 XLM | 22 TRY |
| Baked Pasta | 0.30 XLM | 30 TRY |
| Mini Pizza Slice | 0.26 XLM | 26 TRY |
| Cafeteria Voucher | 0.42 XLM | 42 TRY |
| Stationery Discount | 0.18 XLM | 18 TRY |

> Rate: **1 XLM = 100 TRY** (fixed testnet rate). On mainnet this would use a live oracle.

---

## 🏗 Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Student Browser                          │
│                                                             │
│   ┌──────────────────┐        ┌───────────────────────┐    │
│   │  EcoMint React   │◄──────►│  Freighter Extension  │    │
│   │  (Vite · :3000)  │        │  (signs transactions) │    │
│   └────────┬─────────┘        └───────────────────────┘    │
│            │                                                │
└────────────┼────────────────────────────────────────────────┘
             │
     ┌───────┴────────────────────────────────┐
     │           Stellar Testnet              │
     │                                        │
     │  ┌──────────────┐  ┌───────────────┐  │
     │  │ Horizon API  │  │  Soroban RPC  │  │
     │  │ (payments,   │  │  (smart       │  │
     │  │  balances)   │  │   contracts)  │  │
     │  └──────────────┘  └───────────────┘  │
     └────────────────────────────────────────┘
             │
     ┌───────┴────────┐
     │ Backend :4000  │  ← optional · catalog & history only
     │  (Node/Express)│
     └────────────────┘
```

### Key Design Decisions

- **No backend for payments** — all XLM transfers happen directly on Stellar, signed by Freighter or the treasury keypair. The backend is optional and only serves catalog data and history.
- **Treasury signs earn transactions** — recycling rewards are funded from the EcoMint treasury account without requiring user interaction.
- **User signs purchase transactions** — every purchase is signed by the student's Freighter wallet, giving full custody of funds.
- **Balance is always live** — XLM balance is fetched from Stellar Horizon on every wallet connect and after every transaction, never cached in a database.

---

## 🛠 Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Frontend** | React 18 + Vite 8 | SPA UI |
| **Animations** | Motion (Framer Motion) | Card hover effects, transitions |
| **Icons** | Lucide React | UI iconography |
| **Stellar SDK** | `@stellar/stellar-sdk ^13` | Build & submit transactions, Horizon API |
| **Wallet** | `@stellar/freighter-api ^4` | Connect wallet, sign transactions |
| **Smart Contract** | Rust + `soroban-sdk` | On-chain counter contract |
| **Backend** *(optional)* | Node.js + Express | Catalog & transaction history |
| **Network** | Stellar Testnet | Horizon + Soroban RPC |

---

## 📁 Project Structure

```
EcoMint/
│
├── contracts/                        ← Soroban smart contract (Rust)
│   └── counter/
│       ├── Cargo.toml
│       └── src/
│           └── lib.rs                ← Counter with admin reset
│
├── frontend/                         ← Main EcoMint React app
│   ├── src/
│   │   ├── App.jsx                   ← Full app (wallet + payments + recycling)
│   │   ├── App.css                   ← All styles
│   │   ├── hooks/
│   │   │   └── useFreighter.js       ← Wallet state machine hook
│   │   ├── components/
│   │   │   ├── ConnectButton.jsx     ← Standalone connect button
│   │   │   └── WalletInfo.jsx        ← XLM balance + explorer link
│   │   └── lib/
│   │       ├── stellar.js            ← Horizon client, account helpers
│   │       ├── transactions.js       ← earnXLM() + purchaseWithXLM()
│   │       └── contract.js           ← Soroban contract calls
│   ├── .env                          ← Treasury & merchant keys (testnet)
│   ├── package.json
│   └── vite.config.js
│
├── frontend2/                        ← Reference demo (TypeScript, minimal)
│   └── src/                          ← useFreighter pattern reference
│
├── backend/                          ← Optional catalog & history API
│   ├── server.js
│   └── package.json
│
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

| Tool | Version | Install |
|---|---|---|
| Node.js | 18 LTS or higher | [nodejs.org](https://nodejs.org) |
| Freighter browser extension | Latest | [freighter.app](https://www.freighter.app) |
| Git | Any | [git-scm.com](https://git-scm.com) |
| Rust + Cargo *(contracts only)* | Stable | [rustup.rs](https://rustup.rs) |

### 1 · Clone and install

```bash
git clone https://github.com/YOUR_USERNAME/EcoMint.git
cd EcoMint/frontend
npm install
```

### 2 · Configure environment

The `.env` file is already included for testnet. If you want to use your own accounts:

```bash
# frontend/.env
VITE_TREASURY_SECRET=S...   # Signs recycling reward payments
VITE_TREASURY_PUBLIC=G...   # Treasury public key
VITE_MERCHANT_PUBLIC=G...   # Merchant destination for purchases
```

To generate and fund new testnet accounts, run the demo script:

```bash
node scripts/demo-tx.mjs
```

This creates two keypairs, funds them via Friendbot, executes a test payment, and prints the explorer link.

### 3 · Start the frontend

```bash
npm run dev
# → http://localhost:3000
```

### 4 · Fund your Freighter wallet (testnet XLM)

Open your Freighter wallet, set the network to **Testnet**, copy your public key, then visit:

```
https://friendbot.stellar.org?addr=YOUR_PUBLIC_KEY
```

Your wallet receives 10,000 testnet XLM in seconds.

### 5 · (Optional) Start the backend

```bash
cd ../backend
npm install
npm run dev
# → http://localhost:4000
```

The app works fully without the backend — it only adds catalog data and history persistence.

---

## 📜 Smart Contract

> **Deployed Contract (Stellar Testnet):** `CABVSCKMJ6AWJ76HLQXPBNNTE654UQWSAOZWNRPFT56UVB3PWPPJ55KI`

Located in `contracts/counter/src/lib.rs` — a Soroban contract deployed on Stellar Testnet.

### Functions

| Function | Auth Required | Description |
|---|---|---|
| `initialize(admin)` | None | Sets admin, initializes counter to 0. One-time only. |
| `increment()` | None | Counter + 1, returns new value |
| `decrement()` | None | Counter − 1 (min 0), returns new value |
| `reset()` | Admin (Freighter) | Resets counter to 0 |
| `get_count()` | None | Read current value (free simulation, no fee) |

### Build & Deploy

```bash
# Install Stellar CLI
cargo install --locked stellar-cli

# Generate a funded testnet identity
stellar keys generate --global deployer --network testnet --fund

# Build the contract
cd contracts/counter
stellar contract build

# Deploy to Stellar Testnet
stellar contract deploy \
  --wasm target/wasm32-unknown-unknown/release/counter.wasm \
  --source deployer \
  --network testnet \
  -- \
  --admin deployer

# Returns: CXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
```

Add the returned Contract ID to `frontend/.env`:

```bash
VITE_COUNTER_CONTRACT_ID=CXXXXX...
```

### Run Contract Tests

```bash
cd contracts/counter
cargo test
```

---

## 🖼️ Project Screenshots

### Wallet Gate — Connect Screen
> Shown when no Freighter wallet is connected. Guides users through the 3-step setup process.

![Wallet Gate](docs/screenshots/wallet-gate.png)

---

### Balance Card — Student View
> Displays real-time XLM balance fetched from Stellar Horizon. Shows shortened wallet address linked to stellar.expert.

![Balance Card](docs/screenshots/balance-card.png)

---

### Campus Market — Product Grid
> All prices in XLM with TRY equivalent shown for the merchant. Products disabled when balance is insufficient.

![Campus Market](docs/screenshots/campus-market.png)


---

### Recycling Reward — Earn XLM
> Three recycling submission methods (QR, Camera, Photo Upload). On confirmation, the treasury sends XLM to the student's wallet via a signed Stellar payment.

![Recycling Earn](docs/screenshots/recycle-earn.png)

---

### Admin Panel — Merchant Settlement View
> Shows total XLM collected and TRY equivalent for the merchant. Lists all student purchase transactions.

![Admin Panel](docs/screenshots/admin-panel.png)

---


---

## 🔭 Stellar Concepts Explained

### What is Stellar?

Stellar is an open-source, decentralized payment network founded in 2014 by Jed McCaleb and Joyce Kim. Its purpose is to enable fast, low-cost cross-border transfers.

| Feature | Stellar | Traditional Bank Transfer |
|---|---|---|
| Confirmation time | ~5 seconds | 1–5 business days |
| Fee | ~0.00001 XLM (≈ $0.000003) | $5–50 |
| Availability | 24/7 | Business hours |
| Geographic limits | None | Varies by country |
| Intermediary | None (decentralized) | Bank, SWIFT |

### What is XLM (Lumen)?

XLM is Stellar's native currency. It serves three roles:
1. **Transaction fees** — every operation costs 0.00001 XLM (spam prevention)
2. **Minimum balance** — accounts must hold at least 1 XLM to remain active
3. **Bridge currency** — path payments can route through XLM automatically

### Stellar Consensus Protocol (SCP)

Stellar uses SCP instead of mining. Trusted validator nodes vote to confirm transactions. This makes Stellar extremely fast and energy-efficient compared to proof-of-work chains.

### What is Freighter?

Freighter is a browser extension wallet for Stellar — the equivalent of MetaMask for Ethereum. When a web app requests a transaction signature:

```
EcoMint App         Freighter          Stellar Network
    │                   │                     │
    │── "Sign TX" ──►   │                     │
    │                   │  Shows user:         │
    │                   │  amount, destination │
    │                   │  [Approve] [Reject]  │
    │  ◄── signed XDR ──│                     │
    │                   │                     │
    │──────────── submit signed TX ──────────►│
```

The app **never** accesses your secret key. Freighter only returns the signed transaction.

### What is Soroban?

Soroban is Stellar's smart contract platform, introduced in 2023. Contracts are written in **Rust**, compiled to **WebAssembly**, and deployed on-chain.

```
Rust source (.rs)
      ↓  cargo build --target wasm32-unknown-unknown
WebAssembly (.wasm)
      ↓  stellar contract deploy
Stellar Network
      ↓  stellar contract invoke
Result (return value)
```

### Testnet vs Mainnet

| | Testnet | Mainnet |
|---|---|---|
| XLM value | Worthless (test only) | Real market value |
| Free funding | Friendbot | Must buy on exchange |
| Explorer | stellar.expert/testnet | stellar.expert/public |
| Risk | Zero | Real financial loss possible |

> This project runs entirely on **Testnet**. No real money is involved.

---

## 📡 API Reference

### Backend Endpoints (optional, `localhost:4000`)

#### `GET /api/health`
```json
{ "ok": true, "network": "testnet", "timestamp": "2026-05-03T00:00:00.000Z" }
```

#### `GET /api/ecomint/session/:walletAddress`
Returns catalog items, reward actions, and transaction history for a wallet address.

```json
{
  "wallet": { "history": [], "recyclingCount": 0 },
  "merchant": { "settlements": [] },
  "catalog": {
    "items": [{ "id": "filtre-kahve", "name": "Filter Coffee", "price": 0.16 }],
    "rewards": [{ "id": "plastic-bottle", "label": "Bottle Return", "amount": 0.08 }]
  }
}
```

#### `POST /api/ecomint/purchase`
```json
{ "studentId": "G...", "itemId": "filtre-kahve" }
```

### Stellar SDK Functions (`src/lib/transactions.js`)

#### `earnXLM(recipientAddress, amount, memo)`
Treasury signs and broadcasts a payment to the student wallet. No Freighter interaction.

```js
const { hash, explorerLink } = await earnXLM(walletAddress, 0.10, "EcoMint recycle qr");
// hash: "abc123..."
// explorerLink: "https://stellar.expert/explorer/testnet/tx/abc123..."
```

#### `purchaseWithXLM(fromAddress, amount, itemName)`
Builds a payment transaction, sends it to Freighter for signing, then submits to Horizon.

```js
const { hash, explorerLink } = await purchaseWithXLM(walletAddress, 0.28, "Akdeniz Salata Bowl");
```

### Smart Contract Functions (`src/lib/contract.js`)

```js
import { getCount, increment, decrement } from "./lib/contract";

const count = await getCount(walletAddress);        // free, no signature
const { count, txHash } = await increment(walletAddress); // Freighter signs
const { count, txHash } = await decrement(walletAddress); // Freighter signs
```

---

## ❓ FAQ

**Q: I can't connect Freighter. What should I check?**

1. Is the Freighter extension installed and enabled in your browser?
2. Is **Testnet** selected in Freighter? (Settings → Network → Testnet)
3. Have you created or imported a Stellar account in Freighter?
4. Try restarting the browser.

---

**Q: My balance shows `—` after connecting.**

Your account may not be funded yet. Use Friendbot:
```
https://friendbot.stellar.org?addr=YOUR_PUBLIC_KEY
```

---

**Q: The payment modal appears but nothing happens when I confirm.**

Make sure Freighter is unlocked and the Testnet popup is not blocked by your browser. Check the browser console for any error messages.

---

**Q: Can I run this on Mainnet?**

Technically yes, but you must:
1. Move the treasury secret key to a secure backend (never in a browser `.env` on mainnet)
2. Change `NETWORK = "testnet"` to `"mainnet"` in `src/lib/stellar.js`
3. Update `horizonUrl` and `rpcUrl` to mainnet endpoints
4. Fund all accounts with real XLM

---

**Q: Do I need to know Rust?**

Only if you want to modify or write new Soroban smart contracts. The frontend and backend are pure JavaScript.

---

**Q: Why is the treasury secret key in `.env`?**

This is acceptable **for testnet only** — testnet XLM has no real value. For production, the treasury signing must happen server-side with the key stored in a secrets manager (e.g., AWS Secrets Manager, HashiCorp Vault). Never expose a mainnet secret key in browser code.

---

## 📚 Resources

| Resource | URL |
|---|---|
| Stellar Developer Docs | https://developers.stellar.org |
| Soroban Smart Contracts | https://developers.stellar.org/docs/smart-contracts |
| Stellar JavaScript SDK | https://stellar.github.io/js-stellar-sdk |
| Soroban Rust SDK | https://docs.rs/soroban-sdk |
| Stellar Testnet Explorer | https://stellar.expert/explorer/testnet |
| Friendbot (Free Testnet XLM) | https://friendbot.stellar.org |
| Freighter Wallet | https://www.freighter.app |
| Rust Programming Language | https://www.rust-lang.org |
| The Rust Book | https://doc.rust-lang.org/book |

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m "Add your feature"`
4. Push: `git push origin feature/your-feature`
5. Open a Pull Request

---

## 📄 License

This project is licensed under the **MIT License**.

---

<div align="center">

**Built on Stellar Testnet · All transactions are on-chain and verifiable**

[Live Transaction ↗](https://stellar.expert/explorer/testnet/tx/b9070df5181b05e10cda16ab458133e376111bd3c71df9dfa726cf4463432e3e) · [Treasury Account ↗](https://stellar.expert/explorer/testnet/account/GCNUT6AXBTY33YXHRJOIW7AIJFP6HTFFKF6LFWGHEN6OHHDBL2PHQEX2) · [Merchant Account ↗](https://stellar.expert/explorer/testnet/account/GA3KTYWNTVNCD2WYBQD4OPXO3BK27V6RXDD6FBO2VMBMNK6PYGLTTDHF)

</div>
