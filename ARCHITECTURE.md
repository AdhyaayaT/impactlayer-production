# ImpactLayer Architecture

## System Overview

ImpactLayer is built on a three-tier architecture:

1. **Blockchain Layer** (Smart Contracts)
2. **Verification Layer** (Oracle Service)
3. **Marketplace Layer** (Frontend Dashboard)

## Blockchain Layer

### Smart Contracts

#### ImpactCredit.sol
- **Type**: ERC721 NFT Contract
- **Purpose**: Represents School Attendance Impact Credits (SAIC)
- **Key Functions**:
  - `createProgram()`: NGOs create impact programs
  - `issueCredits()`: Mint impact credit NFTs
  - `purchaseCredit()`: Donors purchase credits (funds to escrow)
  - `verifyOutcome()`: Authorized verifiers confirm outcomes
  - `markFailed()`: Mark credits as failed (triggers refund)

#### VerificationOracle.sol
- **Type**: Oracle Contract
- **Purpose**: Receives verification data and submits to ImpactCredit
- **Key Functions**:
  - `submitVerification()`: Submit aggregated verification data
  - `getVerification()`: Query verification status

#### EscrowManager.sol
- **Type**: Utility Contract
- **Purpose**: Additional escrow management and batch operations
- **Key Functions**:
  - `batchPurchaseCredits()`: Purchase multiple credits in one transaction
  - `getEscrowSummary()`: Get escrow statistics

## Verification Layer

### Oracle Service (Node.js/Express)

**Purpose**: Aggregate verification data from multiple sources and submit to blockchain

**Components**:
- **API Endpoints**: REST API for receiving verification data
- **Attendance Verifier**: Logic to calculate attendance rates
- **Blockchain Connector**: Ethers.js integration for contract interaction

**Flow**:
1. Receive attendance records from schools
2. Receive parent confirmations
3. Receive audit reports
4. Aggregate and calculate attendance rate
5. Submit to VerificationOracle contract

## Marketplace Layer

### Frontend (Next.js/React)

**Technology Stack**:
- Next.js 14 (App Router)
- React 18
- Wagmi v2 (Ethereum interaction)
- RainbowKit (Wallet connection)
- TailwindCSS (Styling)

**Key Pages**:
- **Home**: Program marketplace and dashboard
- **Verification**: Check verification status

**Key Components**:
- `DashboardStats`: Display platform metrics
- `ProgramCard`: Display program information
- `CreditPurchaseModal`: Purchase credits interface

## Data Flow

### Credit Purchase Flow

```
Donor → Frontend → ImpactCredit.purchaseCredit() → Escrow → NFT Transfer
```

### Verification Flow

```
School Records → Oracle API → Parent Confirmations → Oracle API → 
Audit Reports → Oracle API → Oracle Service Aggregation → 
VerificationOracle.submitVerification() → ImpactCredit.verifyOutcome() → 
Payment Release
```

## Security Considerations

1. **Access Control**: Only authorized verifiers can verify outcomes
2. **Reentrancy Protection**: Critical functions use ReentrancyGuard
3. **Escrow**: Funds held until verification
4. **Refunds**: Automatic refunds for failed outcomes
5. **Oracle Security**: Authorized data providers only

## Deployment Architecture

### Development
- Local Hardhat node
- Local verification service
- Local frontend

### Production
- Ethereum-compatible blockchain (Ethereum, Polygon, etc.)
- Hosted verification service
- Hosted frontend (Vercel, etc.)

## Scalability Considerations

1. **Gas Optimization**: Contracts optimized for gas efficiency
2. **Batch Operations**: EscrowManager supports batch purchases
3. **Event Indexing**: Frontend can index events for faster queries
4. **Oracle Scaling**: Multiple oracle instances possible

## Future Enhancements

- Multi-chain deployment
- Stablecoin integration
- Mobile apps for teachers/parents
- Governance token
- Analytics dashboard
