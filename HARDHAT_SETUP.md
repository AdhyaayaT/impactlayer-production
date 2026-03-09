# Hardhat Local Development Setup

## Quick Start

### 1. Start Hardhat Node
```bash
npx hardhat node
```
This starts a local blockchain on `http://localhost:8545` with 20 test accounts, each with 10,000 ETH.

### 2. Deploy Contracts (in a new terminal)
```bash
npm run deploy:local
```

This will deploy all contracts and print the addresses. Save these addresses!

### 3. Setup Test Environment (optional but recommended)
```bash
npx hardhat run scripts/setup-local.ts --network localhost
```

This script:
- Assigns roles to test accounts (Teacher, Parent, Auditor, Program Manager)
- Funds accounts with USDC
- Creates a sample program
- Issues 100 credits

### 4. Configure Frontend
Copy the contract addresses from deployment output to `frontend/.env.local`:

```env
NEXT_PUBLIC_MOCK_USDC_ADDRESS=0x5FbDB2315678afecb367f032d93F642f64180aa3
NEXT_PUBLIC_IMPACT_CREDIT_USDC_ADDRESS=0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9
NEXT_PUBLIC_USER_ROLE_REGISTRY_ADDRESS=0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0
NEXT_PUBLIC_VERIFICATION_ORACLE_ADDRESS=0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9
NEXT_PUBLIC_VERIFICATION_API_URL=http://localhost:3001
```

### 5. Configure Verification Service
Update `verification-service/.env`:

```env
PORT=3001
RPC_URL=http://localhost:8545
VERIFICATION_ORACLE_ADDRESS=0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9
PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
```

Use the first account's private key from Hardhat (Account #0).

### 6. Start Services

**Terminal 1: Hardhat Node**
```bash
npx hardhat node
```

**Terminal 2: Verification Service**
```bash
cd verification-service
npm run dev
```

**Terminal 3: Frontend**
```bash
cd frontend
npm run dev
```

## Test Accounts

After running `setup-local.ts`, you'll have these accounts:

| Account | Address | Role | Balance |
|---------|---------|------|---------|
| Deployer | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` | Admin | 10,000 ETH + 1M USDC |
| Teacher | `0x70997970C51812dc3A010C7d01b50e0d17dc79C8` | Teacher | 10,000 ETH + 1M USDC |
| Parent | `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC` | Parent | 10,000 ETH + 1M USDC |
| Auditor | `0x90F79bf6EB2c4f870365E785982E1f101E93b906` | Auditor | 10,000 ETH + 1M USDC |
| Program Manager | `0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65` | Program Manager | 10,000 ETH + 1M USDC |

## Importing Accounts to MetaMask

1. Open MetaMask
2. Click account icon → Import Account
3. Enter private key (from Hardhat output)
4. Add Hardhat Network:
   - Network Name: Hardhat Local
   - RPC URL: http://127.0.0.1:8545
   - Chain ID: 1337
   - Currency Symbol: ETH

## Contract Addresses (Current Deployment)

```
MockUSDC:               0x5FbDB2315678afecb367f032d93F642f64180aa3
UserRoleRegistry:       0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0
ImpactCreditUSDC:       0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9
VerificationOracle:     0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9
EscrowManager:          0x5FC8d32690cc91D4c39d9d3abcBD16989F875707
```

**Note:** These addresses are deterministic for Hardhat localhost and will be the same every time you deploy.

## Troubleshooting

### Contracts won't compile
- Make sure OpenZeppelin version matches: `npm install @openzeppelin/contracts@4.9.6`
- Clear cache: `npx hardhat clean`

### Can't connect to Hardhat
- Make sure Hardhat node is running: `npx hardhat node`
- Check port 8545 is not in use
- Verify MetaMask network settings (Chain ID: 1337)

### Frontend can't find contracts
- Check `.env.local` has correct addresses
- Restart frontend dev server after updating env vars
- Verify Hardhat node is running

### Transactions failing
- Make sure you're connected to Hardhat Local network in MetaMask
- Check account has ETH (should have 10,000 ETH)
- Verify contract addresses are correct

## Useful Commands

```bash
# Compile contracts
npx hardhat compile

# Run tests
npx hardhat test

# Deploy contracts
npm run deploy:local

# Setup test environment
npx hardhat run scripts/setup-local.ts --network localhost

# Check contract state
npx hardhat console --network localhost
```

## Development Workflow

1. **Make contract changes** → `npx hardhat compile`
2. **Redeploy contracts** → `npm run deploy:local`
3. **Update frontend env** → Copy addresses to `.env.local`
4. **Restart services** → Frontend + Verification Service
5. **Test in browser** → Connect MetaMask and test features

## Next Steps

- ✅ Contracts deployed
- ✅ Test accounts set up
- ⏭️ Import accounts to MetaMask
- ⏭️ Test program creation
- ⏭️ Test credit purchase
- ⏭️ Test verification flows
