# ImpactLayer

Blockchain-based outcome verification for child development programs.

## What you’re building
ImpactLayer tokenizes measurable outcomes into **Impact Credits** (ERC721 NFTs). Each credit represents a child outcome over a defined period (PoC currently focuses on **school attendance**).

- **Program managers** create programs and issue Impact Credits.
- **Donors** purchase credits using **USDC**; funds are held in **escrow**.
- A **four-layer verification flow** (attendance -> parent confirmations -> independent audits -> oracle aggregation) produces an **on-chain verification result**.
- On verification, payments are released (and failed outcomes can trigger refunds).

## Repo layout
- `contracts/` – Solidity smart contracts (`ImpactCreditUSDC`, `VerificationOracle`, `EscrowManager`, `UserRoleRegistry`, `MockUSDC`)
- `scripts/` – Hardhat deployment + demo/seed scripts
- `verification-service/` – Node/Express oracle + verification aggregator (REST API + PostgreSQL)
- `frontend/` – Next.js marketplace/verification dashboard

## Local development (PoC / demo)

### Prerequisites
- Node.js 18+ and npm
- MetaMask (or injected wallet)
- PostgreSQL (required by `verification-service`)
- (Optional) Twilio credentials if you want real SMS instead of simulation

### 1) Install dependencies
```bash
npm install
cd frontend && npm install && cd ..
cd verification-service && npm install && cd ..
```

### 2) Start the local blockchain
```bash
npx hardhat node
```

Keep this running (it provides the JSON-RPC endpoint and accounts).

### 3) Deploy contracts to localhost
```bash
npm run deploy:local
```

This deploys the USDC-based contracts and prints the deployed addresses. It also updates `frontend/.env.local` with the correct contract addresses.

### 4) Seed demo data (programs, roles, student IDs, issued credits)
```bash
npx hardhat run scripts/setup-local.ts --network localhost
```

### 5) Configure + start the verification service
```bash
cd verification-service
cp .env.example .env
```

Update `.env` with:
- `DATABASE_URL` (PostgreSQL connection string)
- `RPC_URL=http://localhost:8545`
- `VERIFICATION_ORACLE_ADDRESS` (from `deploy:local` output)
- `IMPACT_CREDIT_USDC_ADDRESS` (from `deploy:local` output)
- `PRIVATE_KEY` (an account private key from the Hardhat node output; typically the deployer/admin)

Then initialize the DB schema and start the service:
```bash
npm run init-db
npm run dev
```

The service runs at `http://localhost:3001`.

### 6) Start the frontend
```bash
cd frontend
npm run dev
```

Open `http://localhost:3000`.

## Demo flow
The intended end-to-end 60-second demo is documented in `PITCH_SCRIPT.md`.

## High-level architecture
1. **Blockchain layer** (`contracts/`)
   - `ImpactCreditUSDC` – programs + Impact Credits + purchase/verification status
   - `VerificationOracle` – verifies aggregated hashes and updates credit status
   - `EscrowManager` – escrow + batch purchase helpers
   - `UserRoleRegistry` – role-based access control
2. **Verification layer** (`verification-service/`)
   - Stores attendance/parent confirmations/audits in PostgreSQL
   - Aggregates the data and submits verification to `VerificationOracle` (when blockchain env is configured)
3. **Marketplace layer** (`frontend/`)
   - Shows programs + credit purchase UI
   - Shows verification progress and transaction history

## Useful scripts
- `npm run compile` – compile smart contracts
- `npm test` – run Hardhat tests
- `npm run deploy:local` – deploy contracts to `localhost`
- `npx hardhat run scripts/setup-local.ts --network localhost` – seed demo data

## Security notes
- Never commit `.env` files or private keys.
- For production deployments, ensure only trusted oracle/data providers are authorized.

## License
MIT (see `LICENSE`).

