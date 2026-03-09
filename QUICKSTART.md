# ImpactLayer Quick Start Guide

Get ImpactLayer running locally in 5 minutes!

## Prerequisites

- Node.js 18+ installed
- npm or yarn
- MetaMask browser extension

## Step 1: Install Dependencies

```bash
# Install root dependencies
npm install

# Install frontend dependencies
cd frontend && npm install && cd ..

# Install verification service dependencies
cd verification-service && npm install && cd ..
```

## Step 2: Start Local Blockchain

Open a terminal and run:

```bash
npx hardhat node
```

Keep this running! It starts a local Ethereum node on `http://localhost:8545`.

## Step 3: Deploy Contracts

Open a new terminal:

```bash
npm run deploy:local
```

Copy the contract addresses from the output and save them for later.

## Step 4: Configure Environment

Create `.env` file in the root:

```bash
IMPACT_CREDIT_ADDRESS=<address from step 3>
VERIFICATION_ORACLE_ADDRESS=<address from step 3>
RPC_URL=http://localhost:8545
PRIVATE_KEY=<one of the private keys from hardhat node output>
```

Create `frontend/.env.local`:

```bash
NEXT_PUBLIC_IMPACT_CREDIT_ADDRESS=<address from step 3>
NEXT_PUBLIC_VERIFICATION_ORACLE_ADDRESS=<address from step 3>
NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your_project_id
```

## Step 5: Create Sample Program

```bash
npx hardhat run scripts/create-sample-program.ts --network localhost
```

## Step 6: Start Services

### Terminal 1: Verification Service
```bash
cd verification-service
npm run dev
```

### Terminal 2: Frontend
```bash
cd frontend
npm run dev
```

## Step 7: Access the Platform

1. Open `http://localhost:3000` in your browser
2. Connect MetaMask
3. Switch to Localhost network (Chain ID: 1337)
4. Import one of the Hardhat accounts (check hardhat node output for private keys)

## Testing the Flow

1. **View Programs**: See the "Rural Education Continuity Program" on the homepage
2. **Purchase Credits**: Click "Purchase Credits" and buy some credits
3. **Check Escrow**: View the escrow balance in the dashboard
4. **Submit Verification**: Use the verification API to submit attendance data
5. **Verify Outcome**: The oracle will automatically verify and release payments

## Troubleshooting

### Contracts not deploying?
- Make sure Hardhat node is running
- Check that you're using the correct network (localhost)

### Frontend not connecting?
- Verify `.env.local` has correct contract addresses
- Make sure MetaMask is connected to Localhost network
- Check browser console for errors

### Verification service errors?
- Ensure contract addresses are correct in `.env`
- Verify the private key has permissions
- Check that contracts are deployed

## Next Steps

- Read the full [README.md](./README.md) for detailed documentation
- Check [ARCHITECTURE.md](./ARCHITECTURE.md) for system design
- Explore the smart contracts in `contracts/`
- Customize the frontend in `frontend/`

Happy building! 🚀
