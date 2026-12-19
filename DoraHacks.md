# Name of your Build
Stellar AgentPay

## Brief description
A data agent compares quotes, pays for ledger reports on Stellar Testnet and blocks orders that exceed the buyer’s budget.

## Tags
Stellar, Payments, Automation, Web3, Developer Tools

## Describe your Build

### The problem
A monitoring service may need to buy a small report while its operator is offline. Requiring a manual approval for every purchase interrupts the job. Giving the service unrestricted access to a wallet puts the entire balance at risk.

### How it works
Stellar AgentPay lets an operator delegate a purchase with a price ceiling. In our demo, the agent compares two quotes for a ledger report. With a 0.50 XLM limit, it selects the 0.35 XLM offer. The browser demo signs a payment to an approved testnet account, waits for confirmation and retrieves live ledger statistics from Horizon.

A second order tests the limit. The cheapest premium quote costs 1.50 XLM. The agent rejects it before signing and shows why the remaining budget stays at 4.65 XLM.

### What judges can verify
- Compare the quoted price, purchase limit and remaining budget.
- Open the [testnet payment record](https://horizon-testnet.stellar.org/transactions/5a33870a2359f9ac384b90d4fe45eee806e07820789fe3c1bfa153e492f4adba/operations) to verify the 0.35 XLM transfer.
- Use the decision history to inspect paid, pending and blocked orders.

### Technology and scope
Node.js, JavaScript, Stellar SDK, Friendbot, Horizon and native test XLM. We use a deterministic purchasing agent, fixed demo quotes and a simulated vendor. Payments and ledger queries run on Stellar Testnet. The hosted demo applies limits per browser session. The local edition enforces limits on the server. Our next step is to pilot signed quotes with an independent provider and move budget enforcement into Soroban.
