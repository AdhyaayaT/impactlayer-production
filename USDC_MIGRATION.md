# USDC Migration Guide

## Overview
ImpactLayer has been updated to use **USDC (USD Coin)** instead of ETH for all payments. This provides price stability and makes the platform more accessible to traditional donors.

## Key Changes

### 1. **Smart Contracts**

#### New Contract: `ImpactCreditUSDC.sol`
- Uses ERC20 USDC token instead of native ETH
- Requires USDC approval before purchase
- Uses `safeTransferFrom` for USDC transfers
- Prices stored with 6 decimals (USDC standard)

#### MockUSDC Contract
- `MockUSDC.sol` for local testing
- Mints 1,000,000 USDC to deployer
- Uses 6 decimals (not 18 like ETH)

### 2. **Price Format**

**Before (ETH):**
- Price: 0.015 ETH (assuming ETH = $2000)
- Decimals: 18
- Example: `30000000000000000` wei

**After (USDC):**
- Price: $30 USDC
- Decimals: 6
- Example: `30000000` (30 * 10^6)

### 3. **Purchase Flow**

**Before (ETH):**
1. User clicks "Purchase"
2. Sends ETH directly with transaction
3. Contract receives ETH in escrow

**After (USDC):**
1. User clicks "Purchase"
2. **First time:** Approve USDC spending
3. User clicks "Purchase with USDC"
4. Contract transfers USDC from user to escrow
5. NFT transferred to user

### 4. **Frontend Updates**

- ✅ Price displays: `$30 USDC` instead of `0.015 ETH`
- ✅ Balance display: Shows USDC balance
- ✅ Approval flow: Two-step process (Approve → Purchase)
- ✅ Error handling: Checks USDC balance and allowance

## Deployment Steps

### 1. Deploy Contracts

```bash
# Deploy MockUSDC and ImpactCreditUSDC
npx hardhat run scripts/deploy-usdc.ts --network localhost
```

### 2. Update Environment Variables

**Frontend `.env.local`:**
```bash
NEXT_PUBLIC_IMPACT_CREDIT_ADDRESS=0x...
NEXT_PUBLIC_USDC_ADDRESS=0x...
```

**Root `.env`:**
```bash
IMPACT_CREDIT_ADDRESS=0x...
USDC_ADDRESS=0x...
```

### 3. Create Sample Program

```bash
npx hardhat run scripts/create-sample-program-usdc.ts --network localhost
```

### 4. Test Purchase Flow

1. Get USDC tokens (from MockUSDC mint or faucet)
2. Approve USDC spending
3. Purchase credits

## Benefits of USDC

1. **Price Stability**: $30 stays $30 (no ETH volatility)
2. **Familiar Pricing**: Donors think in USD, not crypto
3. **Lower Barrier**: Easier for traditional donors
4. **Predictable Costs**: NGOs know exact funding amount

## Production Considerations

### USDC Addresses by Network

- **Ethereum Mainnet**: `0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48`
- **Polygon**: `0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174`
- **Arbitrum**: `0xFF970A61A04b1cA14834A43f5dE4533eBDDB5CC8`
- **Optimism**: `0x7F5c764cB14A0C3219C4CbF1C1C5C5C5C5C5C5C5C`

### For Local Testing

Use `MockUSDC.sol` which:
- Mints tokens automatically
- Uses same 6-decimal format
- Perfect for development

## Migration Checklist

- [x] Create ImpactCreditUSDC contract
- [x] Create MockUSDC for testing
- [x] Update frontend to display USDC
- [x] Add USDC approval flow
- [x] Update price calculations (6 decimals)
- [ ] Deploy contracts
- [ ] Update environment variables
- [ ] Test purchase flow
- [ ] Update documentation

## User Experience Changes

### For Donors
- See prices in USD (e.g., "$30 USDC")
- Need to approve USDC before first purchase
- See USDC balance in wallet
- More intuitive pricing

### For NGOs
- Receive payments in stable USDC
- No price volatility risk
- Predictable funding amounts
