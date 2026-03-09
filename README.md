# ImpactLayer

**Blockchain Marketplace for Verifiable Child Development Outcomes**

ImpactLayer is a blockchain-based financing platform that connects global donors with verified child development outcomes. The platform tokenizes measurable social outcomes—such as school attendance—into **Impact Credits** that can be purchased by donors or philanthropic organizations.

## 🎯 Overview

ImpactLayer introduces **outcome-based financing using blockchain**, enabling transparent, automated, and verifiable funding for programs that benefit vulnerable children. The Proof of Concept focuses on **School Attendance Impact Credits (SAIC)**, representing verified educational participation over a defined period.

### Key Features

- **Tokenized Impact Credits**: Each credit represents 1 child maintaining ≥85% verified school attendance for one academic term (4 months)
- **Smart Contract Escrow**: Funds are held in escrow until verified outcomes are achieved
- **Multi-Layer Verification**: 
  - Layer 1: School attendance records
  - Layer 2: Parent confirmation
  - Layer 3: Independent audits
  - Layer 4: Oracle submission to blockchain
- **Transparent Marketplace**: Public dashboard showing all programs, credits, and verification status
- **Automated Payments**: Smart contracts automatically release funds upon verification

## 📁 Project Structure

```
impactlayer/
├── contracts/              # Solidity smart contracts
│   ├── ImpactCredit.sol   # Main ERC721 contract for impact credits
│   ├── EscrowManager.sol  # Escrow management contract
│   └── VerificationOracle.sol  # Oracle for verification data
├── scripts/               # Deployment and utility scripts
│   ├── deploy.ts         # Deploy all contracts
│   └── create-sample-program.ts  # Create sample program
├── test/                  # Hardhat tests
│   └── ImpactCredit.test.ts
├── frontend/              # Next.js frontend application
│   ├── app/              # Next.js app directory
│   ├── components/       # React components
│   └── lib/              # Utilities and contract ABIs
├── verification-service/  # Backend oracle service
│   └── src/
│       ├── index.ts      # Express API server
│       └── services/     # Verification logic
└── README.md
```

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm
- Hardhat
- MetaMask or compatible Web3 wallet
- Git

### Installation

1. **Clone and install dependencies:**

```bash
cd impactlayer
npm install
cd frontend && npm install && cd ..
cd verification-service && npm install && cd ..
```

2. **Set up environment variables:**

```bash
cp .env.example .env
# Edit .env with your configuration
```

3. **Compile contracts:**

```bash
npm run compile
```

4. **Run tests:**

```bash
npm test
```

### Local Development

1. **Start local Hardhat node:**

```bash
npx hardhat node
```

2. **Deploy contracts (in a new terminal):**

```bash
npm run deploy:local
```

Save the contract addresses and update your `.env` file.

3. **Start verification service:**

```bash
cd verification-service
npm run dev
```

4. **Start frontend:**

```bash
cd frontend
npm run dev
```

Visit `http://localhost:3000` to access the marketplace.

## 📖 Usage Guide

### For Program Issuers (NGOs)

1. **Create a Program:**
   - Connect your wallet
   - Call `createProgram()` with program details
   - Set price per credit and total credits

2. **Issue Credits:**
   - Call `issueCredits(programId, count)` to mint impact credits
   - Credits are initially owned by the issuer

3. **Receive Payments:**
   - When credits are verified, payments are automatically released to your address

### For Donors

1. **Browse Programs:**
   - View available programs on the marketplace
   - See program details, location, and pricing

2. **Purchase Credits:**
   - Select credits to purchase
   - Funds are held in escrow until verification

3. **Track Impact:**
   - Monitor credit verification status
   - View impact metrics and outcomes

### For Verifiers

1. **Submit Attendance Data:**
   - Use the verification service API to submit attendance records
   - Include parent confirmations and audit data

2. **Oracle Submission:**
   - The oracle service aggregates all verification layers
   - Submits verification to blockchain when threshold is met

## 🔐 Smart Contracts

### ImpactCredit.sol

Main ERC721 contract that manages impact credits:

- **Program Creation**: NGOs create programs with details
- **Credit Issuance**: Mint NFTs representing impact credits
- **Credit Purchase**: Donors purchase credits, funds go to escrow
- **Verification**: Authorized verifiers confirm outcomes
- **Payment Release**: Automatic payment to issuers upon verification

### VerificationOracle.sol

Oracle contract for submitting verification data:

- Receives hashed verification data from multiple sources
- Evaluates attendance threshold (85% minimum)
- Calls `verifyOutcome()` or `markFailed()` on ImpactCredit contract

### EscrowManager.sol

Additional escrow management:

- Batch purchase operations
- Escrow statistics and tracking

## 🧪 Testing

Run the test suite:

```bash
npm test
```

Tests cover:
- Program creation
- Credit issuance
- Credit purchase
- Verification flow
- Payment release

## 🌐 Deployment

### Deploy to Sepolia Testnet

1. Update `hardhat.config.ts` with your Sepolia RPC URL
2. Add your private key to `.env`
3. Deploy:

```bash
npx hardhat run scripts/deploy.ts --network sepolia
```

### Deploy to Mainnet

⚠️ **Warning**: Only deploy to mainnet after thorough testing and security audits.

```bash
npx hardhat run scripts/deploy.ts --network mainnet
```

## 📊 Verification Flow

1. **School Records**: Teachers submit daily attendance via API
2. **Parent Confirmation**: Parents verify via SMS/mobile app
3. **Independent Audit**: Third-party auditors perform spot checks
4. **Oracle Aggregation**: Verification service aggregates all data
5. **Blockchain Submission**: Oracle submits to smart contract
6. **Automatic Verification**: Contract verifies threshold and releases payment

## 🔒 Security Considerations

- Smart contracts use OpenZeppelin libraries for security
- ReentrancyGuard protection on critical functions
- Access control for verifiers and issuers
- Funds held in escrow until verification
- Automatic refunds for failed outcomes

## 📝 Open Source Components

The following components are open-sourced:

1. **Impact Credit Smart Contracts**: Reusable templates for tokenizing social outcomes
2. **Verification Oracle Framework**: Tools for securely submitting real-world data
3. **Public Impact Dashboard**: Open data dashboards for transparent reporting

## 🗺️ Roadmap

- [ ] Expand to additional outcome types (vaccination, nutrition, etc.)
- [ ] Mobile app for teachers and parents
- [ ] Integration with stablecoins for price stability
- [ ] Multi-chain deployment
- [ ] Governance token for platform decisions
- [ ] Analytics and reporting dashboard

## 🤝 Contributing

This is a Proof of Concept. Contributions welcome! Please:

1. Fork the repository
2. Create a feature branch
3. Submit a pull request

## 📄 License

MIT License - see LICENSE file for details

## 🙏 Acknowledgments

Built for transparent, outcome-based financing of social impact programs.

---

**ImpactLayer** - Tokenizing Impact, Verifying Outcomes, Transforming Lives.
