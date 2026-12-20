# Stellar AgentPay
 
[Live demo](https://stellar-agentpay.seggybuddyawan99.chatgpt.site) · [Video](https://stellar-agentpay.seggybuddyawan99.chatgpt.site/Demo.mp4)

The web/ folder contains the public edition. Serve it with python3 -m http.server 8000 -d web. It uses a disposable testnet key and stores it with budget history in browser localStorage. Clearing site data resets the demo; this is not a production security boundary. The local Node edition below persists history and enforces limits on the server.

A local procurement agent that buys a Stellar ledger report under an operator-defined limit. Built for Stellar Hacks Full Orbit.

## Run on Stellar Testnet

Use Node.js 24 and npm with internet access. From the project directory run

    npm ci
    npm test
    npm start

Open http://127.0.0.1:3000 in a modern browser. On networks requiring HTTP_PROXY or HTTPS_PROXY use node --use-env-proxy server.js instead. First load generates a disposable Ed25519 account and requests test XLM from Friendbot. Wait for the wallet balance before ordering. If the faucet is rate limited, retry later.

## Judge walkthrough

1. Keep Ledger pulse and the 0.50 XLM cap. Run the agent once. Expect a 0.35 XLM payment, a live successful transaction count and 4.65 XLM left in the app budget. Network fees affect the wallet separately.
2. Follow the receipt to Horizon. Compare the transaction hash, memo and ledger. Append /operations to inspect the amount and destination.
3. Select Premium feed. Run again. The lowest quote is 1.50 XLM. The app blocks it without signing. Refresh to verify persistence.
4. Try the 10-ledger summary with a 0.90 cap to exercise another paid route.

[Recorded UI transaction](https://horizon-testnet.stellar.org/transactions/5a33870a2359f9ac384b90d4fe45eee806e07820789fe3c1bfa153e492f4adba/operations). The file proof.json contains the earlier smoke test. Testnet resets can remove history. If the vendor disappears, fund its public address from the vendor file via https://friendbot.stellar.org/?addr=PUBLIC_ADDRESS and restart.

## Architecture and boundaries

The browser sends task, cap in hundredths of XLM and order ID to POST /run. The deterministic agent in policy.js compares fixed offers from one demo vendor. The server fixes the destination, checks a 1 XLM hard ceiling and 5 XLM cumulative allowance, serializes orders, rejects repeated IDs and persists a pending reservation before submission. ledger.js signs a classic Stellar payment using the testnet passphrase. Horizon confirms settlement. The app then aggregates public ledger data as a simulated vendor service.

Run one local instance only. The plaintext .seed and .history belong to this install. Never commit them or supply a real key. No user authentication, on-chain policy, LLM, external merchant or atomic delivery guarantee. A local operator can change the files. Pending orders reserve budget even after a failed submission. Verify the hash in Horizon before placing any new order. A feed failure after settlement does not reverse payment. Do not expose this demo to the internet.

Future work includes signed provider quotes, receipt reconciliation, a Soroban spending vault and independently operated data providers.
