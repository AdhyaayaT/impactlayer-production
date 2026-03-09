# ImpactLayer Deployment Guide

## Deployment Strategy

### 1. Local Development (Current)
**Network:** Hardhat Localhost (Chain ID: 1337)
**Purpose:** Development and testing
**Status:** ✅ Already configured

```bash
# Start local node
npx hardhat node

# Deploy contracts
npx hardhat run scripts/deploy-usdc.ts --network localhost
```

**Use when:**
- Developing new features
- Testing contract interactions
- Frontend development
- No real funds needed

---

### 2. Testnets (Recommended for PoC/Demo)

#### Option A: Ethereum Sepolia Testnet
**Network:** Sepolia (Chain ID: 11155111)
**Pros:**
- Most widely used testnet
- Good tooling support
- Easy to get test ETH
- Real USDC testnet available

**Cons:**
- Higher gas costs than L2s
- Slower transactions

**Setup:**
1. Get Sepolia ETH from [faucet](https://sepoliafaucet.com/)
2. Get Sepolia USDC from [Circle](https://developers.circle.com/stablecoins/docs/usdc-on-testnets)
3. Add to `.env`:
```env
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_KEY
PRIVATE_KEY=your_private_key
```

**Deploy:**
```bash
npx hardhat run scripts/deploy-usdc.ts --network sepolia
```

#### Option B: Polygon Mumbai Testnet (Recommended for PoC)
**Network:** Mumbai (Chain ID: 80001)
**Pros:**
- Very low gas costs (pennies)
- Fast transactions
- Good for demos
- USDC testnet available

**Cons:**
- Less popular than Sepolia
- Some tooling may be less mature

**Setup:**
1. Get Mumbai MATIC from [faucet](https://faucet.polygon.technology/)
2. Add to `.env`:
```env
MUMBAI_RPC_URL=https://rpc-mumbai.maticvigil.com
PRIVATE_KEY=your_private_key
```

**Deploy:**
```bash
npx hardhat run scripts/deploy-usdc.ts --network mumbai
```

#### Option C: Base Sepolia (Recommended for Cost-Effective Testing)
**Network:** Base Sepolia (Chain ID: 84532)
**Pros:**
- Extremely low gas costs
- Fast transactions
- Coinbase-backed
- Good for demos

**Setup:**
1. Get Base Sepolia ETH from [faucet](https://www.coinbase.com/faucets/base-ethereum-goerli-faucet)
2. Add to `.env`:
```env
BASE_SEPOLIA_RPC_URL=https://sepolia.base.org
PRIVATE_KEY=your_private_key
```

---

### 3. Production Mainnets

#### Option A: Ethereum Mainnet
**Network:** Ethereum (Chain ID: 1)
**Pros:**
- Most secure and decentralized
- Largest ecosystem
- Real USDC available
- Maximum trust

**Cons:**
- Very high gas costs ($10-50+ per transaction)
- Slower transactions
- Not cost-effective for small transactions

**Use when:**
- High-value programs
- Maximum security needed
- Large-scale operations

**USDC Address:** `0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48`

#### Option B: Polygon Mainnet (Recommended for Production)
**Network:** Polygon (Chain ID: 137)
**Pros:**
- Low gas costs (~$0.01-0.10 per transaction)
- Fast transactions
- Real USDC available
- Good scalability
- EVM compatible

**Cons:**
- Less decentralized than Ethereum
- Smaller ecosystem

**Use when:**
- Cost-effective production deployment
- High transaction volume
- Good balance of cost and security

**USDC Address:** `0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174`

#### Option C: Base Mainnet
**Network:** Base (Chain ID: 8453)
**Pros:**
- Very low gas costs
- Fast transactions
- Coinbase-backed
- Growing ecosystem

**Cons:**
- Newer network
- Less proven track record

**USDC Address:** `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913`

#### Option D: Arbitrum One
**Network:** Arbitrum (Chain ID: 42161)
**Pros:**
- Low gas costs
- Fast transactions
- Ethereum security
- Large DeFi ecosystem

**USDC Address:** `0xaf88d065e77c8cC2239327C5EDb3A432268e5831`

---

## Recommended Deployment Path

### For PoC/Demo:
1. **Start:** Local development (Hardhat)
2. **Test:** Polygon Mumbai or Base Sepolia testnet
3. **Demo:** Same testnet (low cost, fast)

### For Production:
1. **Start:** Polygon Mumbai testnet (test everything)
2. **Deploy:** Polygon Mainnet (cost-effective)
3. **Alternative:** Base Mainnet (if lower costs needed)

---

## Contract Deployment Order

1. **MockUSDC** (local/testnet) or use real USDC (mainnet)
2. **UserRoleRegistry** (new - for role management)
3. **ImpactCreditUSDC** (requires USDC address)
4. **VerificationOracle** (requires ImpactCreditUSDC address)
5. **EscrowManager** (optional, requires ImpactCreditUSDC address)

---

## Environment Variables

Create `.env` file:

```env
# Network RPC URLs
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_KEY
MUMBAI_RPC_URL=https://rpc-mumbai.maticvigil.com
BASE_SEPOLIA_RPC_URL=https://sepolia.base.org

# Deployer private key (NEVER commit this!)
PRIVATE_KEY=your_private_key_here

# For production - use real USDC addresses
# Ethereum: 0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48
# Polygon: 0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174
# Base: 0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913
USDC_ADDRESS=0x... # For mainnet, use real USDC

# Frontend environment variables (after deployment)
NEXT_PUBLIC_IMPACT_CREDIT_USDC_ADDRESS=0x...
NEXT_PUBLIC_MOCK_USDC_ADDRESS=0x... # Only for local/testnet
NEXT_PUBLIC_USER_ROLE_REGISTRY_ADDRESS=0x...
NEXT_PUBLIC_VERIFICATION_ORACLE_ADDRESS=0x...
```

---

## Deployment Checklist

### Pre-Deployment:
- [ ] Test all contracts locally
- [ ] Run test suite
- [ ] Review contract code
- [ ] Set up environment variables
- [ ] Fund deployer wallet with native token (ETH/MATIC/etc.)
- [ ] For mainnet: Get real USDC address

### Deployment:
- [ ] Deploy contracts in correct order
- [ ] Save all contract addresses
- [ ] Authorize oracle as verifier
- [ ] Set up initial roles (admin)
- [ ] Verify contracts on block explorer

### Post-Deployment:
- [ ] Update frontend environment variables
- [ ] Test all frontend features
- [ ] Authorize program creators
- [ ] Set up verification service
- [ ] Document contract addresses

---

## Cost Estimates

### Testnet (per deployment):
- **Sepolia:** ~0.01-0.05 ETH (free from faucet)
- **Mumbai:** ~0.1-0.5 MATIC (free from faucet)
- **Base Sepolia:** ~0.01 ETH (free from faucet)

### Mainnet (per deployment):
- **Ethereum:** $50-200 (high gas costs)
- **Polygon:** $1-5 (very low gas costs)
- **Base:** $0.50-2 (very low gas costs)
- **Arbitrum:** $2-10 (low gas costs)

---

## Security Considerations

1. **Private Keys:** Never commit private keys to git
2. **Contract Verification:** Verify all contracts on block explorer
3. **Access Control:** Review all role assignments
4. **USDC Address:** Double-check USDC address for mainnet
5. **Oracle Authorization:** Only authorize trusted oracle addresses
6. **Multi-sig:** Consider multi-sig for production admin functions

---

## Next Steps

1. Choose your deployment target (testnet for PoC)
2. Update `hardhat.config.ts` with network configuration
3. Create updated deployment script with UserRoleRegistry
4. Deploy contracts
5. Update frontend environment variables
6. Test end-to-end
