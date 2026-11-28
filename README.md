# x402-guard-ink — x402 payment guard for AI agents on Ink

**Live demo (planned):** https://ixuxoinzo.github.io/x402-guard-ink/
**Track:** Ink Builder Program — Spark ($500–$20k USDC)

An AI agent that pays for APIs with [x402](https://www.x402.org/) has to sign an
EIP-3009 authorization. A malicious or misconfigured server can answer with a 402
challenge that names the wrong network, the wrong token contract, an inflated
amount, a stranger's address, or an absurd payment window — and an agent that
signs blindly loses funds. Existing x402 tooling is server-side (facilitators,
AgentKit action providers). Nothing checks the challenge *before* the agent signs.

x402-guard-ink is that check. It is a 100% client-side static web app (no backend, no
server, no keys) that runs on Ink Sepolia testnet. It is a port of
[x402-guard](https://ixuxoinzo.github.io/x402-guard/) (built for Base) to Ink;
the guard logic is identical — only the network configuration changed.

## What it does — 2 core features

### 1. Challenge Inspector
Paste any x402 v1 `paymentRequired` payload. The guard parses it and runs **8
checks** against what the agent was quoted:

| # | Check | Fails when |
|---|-------|------------|
| 1 | Scheme | scheme is not `exact` (EIP-3009) |
| 2 | Network | network is not Ink Sepolia (Ink mainnet = warning: real funds) |
| 3 | Asset | asset is not the canonical USDC contract for that network |
| 4 | Amount | amount is not a positive integer, or exceeds the quoted price |
| 5 | Recipient | `payTo` is not a valid address, or differs from the expected payee |
| 6 | Window | `maxTimeoutSeconds` outside 1–3600 s |
| 7 | Resource | resource is not the https URL the agent requested |
| 8 | Token metadata | `extra` does not declare USDC v2 |

Verdict: **ALLOW** (all pass), **ALLOW WITH WARNINGS** (no failures, some checks
unverifiable), or **BLOCK** (any failure — the agent must not sign).

On ALLOW, the app previews the exact EIP-3009 `TransferWithAuthorization` the
agent would sign — including its EIP-712 digest — and, with an injected wallet
connected, signs it for real (`eth_signTypedData_v4`) and verifies the recovered
signer matches the wallet.

### 2. Payment Request Builder
Build a spec-compliant x402 v1 `paymentRequired` payload for your own resource:
price (USDC), network (Ink Sepolia default), recipient, payment window, MIME
type. Output is the JSON payload plus a curl example for the client flow, and a
one-click **Load into Inspector** runs the guard on what you just built.

## Demo mode (zero friction)
On first load the Inspector is pre-populated with an honest $0.05 challenge and
the guard already ran — no wallet needed, nothing is blank. Two scenario buttons
replay the full agent flow with a real-time execution log (links open the Ink
Sepolia Explorer):

- **Honest server ($0.05)** — all checks pass, agent may sign.
- **Tampered challenge ($50 + wrong recipient)** — price inflated 1000x and the
  recipient swapped to an attacker address; the guard blocks and the agent
  refuses to sign. No funds move.

## Architecture

```
src/
  lib/
    x402.ts   # guard engine (pure: parse + 8 checks), EIP-3009 typed data,
              #   digest + signer recovery, payment-request builder, network map
    demo.ts   # honest + tampered demo payloads, demo expectations
  components/
    Inspector.tsx      # expectations form, payload editor, checks, auth preview
    Builder.tsx        # payment-request form, JSON + curl output
    ExecutionLog.tsx   # real-time agent log with Ink Explorer links
  App.tsx     # scenario runner, wallet connect (injected provider, viem),
              #   layout
```

- **Stack:** Vite + React 19 + TypeScript + Tailwind CSS + viem. No backend.
- **Network:** Ink Sepolia (chain 763373) by default. Canonical USDC addresses
  (verified against Circle's published list, 29 Nov 2026, and confirmed
  on-chain via `eth_call` name()/symbol()/decimals() — both return USDC, 6
  decimals):
  - Ink Sepolia: `0xFabab97dCE620294D2B0b0e46C68964e326300Ac`
  - Ink: `0x2D270e6886d130D724215A266106e6832161EAEd`
  - Sources: https://developers.circle.com/stablecoins/usdc-contract-addresses
    and https://www.circle.com/blog/now-available-usdc-cctp-v2-on-ink
  - Chain IDs / RPC / explorers: https://docs.inkonchain.com/ (mainnet chain
    57073, RPC https://rpc-gel.inkonchain.com, explorer
    https://explorer.inkonchain.com; testnet chain 763373, RPC
    https://rpc-gel-sepolia.inkonchain.com, explorer
    https://explorer-sepolia.inkonchain.com). `eth_chainId` verified live
    29 Nov 2026: mainnet `0xdef1`, testnet `0xba5ed`.
- **Wallet (optional):** any injected wallet (MetaMask / Coinbase Wallet).
  Connecting reads the wallet's Ink Sepolia USDC balance via public RPC
  (`https://rpc-gel-sepolia.inkonchain.com`) and enables real EIP-712 signing.
  Without a wallet everything still works in simulation mode.
- **Hosting:** GitHub Pages (static export). Build `base` is `/x402-guard-ink/`;
  deploy workflow is `.github/workflows/deploy.yml`.

## Run locally

```bash
npm install
npm run dev     # http://localhost:5173/x402-guard-ink/
npm run build   # tsc + vite build -> dist/
```

Test USDC on Ink Sepolia: [Circle faucet](https://faucet.circle.com).

## Status / honesty notes

- Testnet only. The demo moves no real funds and deploys no contracts.
- There is no smart contract, no backend, and no user accounts — so there is
  no contract address and no usage metrics yet: **0 users**. Nothing here
  invents traction.
- The app validates challenges locally; it is a developer safety tool, not a
  custodian and not a payment processor. Always verify a challenge in your own
  agent code before signing — this tool shows you how.

## License

MIT
