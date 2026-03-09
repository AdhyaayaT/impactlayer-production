# Hardhat Quick Start Guide

## ✅ Current Status

All contracts are **deployed and configured** on Hardhat localhost!

### Contract Addresses
```
MockUSDC:               0x5FbDB2315678afecb367f032d93F642f64180aa3
UserRoleRegistry:       0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0
ImpactCreditUSDC:       0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9
VerificationOracle:      0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9
EscrowManager:          0x5FC8d32690cc91D4c39d9d3abcBD16989F875707
```

### Test Accounts (All have 10,000 ETH + 1M USDC)

| Account | Address | Role | Private Key |
|---------|---------|------|-------------|
| **Deployer** | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` | Admin | `0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80` |
| **Teacher** | `0x70997970C51812dc3A010C7d01b50e0d17dc79C8` | Teacher | `0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d2` |
| **Parent** | `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC` | Parent | `0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a` |
| **Auditor** | `0x90F79bf6EB2c4f870365E785982E1f101E93b906` | Auditor | `0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6` |
| **Program Manager** | `0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65` | Program Manager | `0x47e179ec2e296f6870b4f3c04d5d2ce9e2a27dfd1cdbf2d627ea3b2d847dbe58` |

### Sample Data Created
- ✅ 1 Program created (Program ID: 1)
- ✅ 10 Credits issued
- ✅ All roles assigned

---

## 🚀 Quick Start

### 1. Start Hardhat Node (Terminal 1)
```bash
cd /Users/ayoshiss/impactlayer
npx hardhat node
```
**Keep this running!** This is your local blockchain.

### 2. Start Verification Service (Terminal 2)
```bash
cd /Users/ayoshiss/impactlayer/verification-service
npm run dev
```

### 3. Start Frontend (Terminal 3)
```bash
cd /Users/ayoshiss/impactlayer/frontend
npm run dev
```

### 4. Connect MetaMask
1. Open MetaMask
2. Import one of the test accounts (use private keys above)
3. Add Hardhat Network:
   - Network Name: `Hardhat Local`
   - RPC URL: `http://127.0.0.1:8545`
   - Chain ID: `1337`
   - Currency Symbol: `ETH`

---

## 🧪 Testing the Application

### As Admin (Deployer Account)
- ✅ Can manage roles (`/admin/roles`)
- ✅ Can create programs
- ✅ Full access to everything

### As Program Manager
- ✅ Can create programs (`/programs/manage`)
- ✅ Can issue credits (`/programs/[id]/issue`)
- ✅ Can view programs

### As Teacher
- ✅ Can record attendance (`/verification/attendance`)
- ❌ Cannot create programs (restricted)
- ❌ Cannot confirm attendance (restricted)

### As Parent
- ✅ Can confirm attendance (`/verification/parent-confirm`)
- ❌ Cannot record attendance (restricted)
- ❌ Cannot create programs (restricted)

### As Auditor
- ✅ Can submit audit reports (`/verification/audit`)
- ❌ Cannot record attendance (restricted)
- ❌ Cannot create programs (restricted)

### As Anyone (Not Connected)
- ✅ Can view programs
- ✅ Can browse marketplace
- ❌ Cannot purchase credits (need wallet)

---

## 📋 Available Programs

**Program ID: 1**
- Name: Rural Education Continuity Program
- Location: Nepal
- Price: 30 USDC per credit
- Total Credits: 500
- Credits Issued: 10
- Credits Available: 10

---

## 🔄 Reset Everything

If you need to start fresh:

```bash
# 1. Stop Hardhat node (Ctrl+C)

# 2. Restart Hardhat node
npx hardhat node

# 3. Redeploy contracts
npm run deploy:local

# 4. Setup test environment
npx hardhat run scripts/setup-local.ts --network localhost
```

---

## 📝 Common Tasks

### Create a New Program
1. Connect as Program Manager
2. Go to `/programs/manage`
3. Click "Create Program"
4. Fill in details and submit

### Issue Credits
1. Connect as Program Manager
2. Go to program details page
3. Click "Issue Credits"
4. Enter number of credits

### Purchase Credits
1. Connect any wallet (with USDC)
2. Browse programs on homepage
3. Click "Purchase Credits"
4. Approve USDC spending
5. Purchase credits

### Record Attendance
1. Connect as Teacher
2. Go to `/verification/attendance`
3. Select program and student
4. Add attendance records
5. Submit

---

## 🐛 Troubleshooting

**Contracts not found?**
- Check `.env.local` has correct addresses
- Restart frontend dev server

**Can't connect to Hardhat?**
- Make sure Hardhat node is running
- Check MetaMask network settings (Chain ID: 1337)

**Transactions failing?**
- Check account has ETH (should have 10,000 ETH)
- Verify you're on Hardhat Local network
- Check gas limit (Hardhat has unlimited gas)

**Role restrictions not working?**
- Make sure UserRoleRegistry address is correct
- Check account has been assigned a role
- Verify frontend is reading from correct contract

---

## 🎯 Next Steps

1. ✅ Contracts deployed
2. ✅ Test accounts set up
3. ✅ Sample program created
4. ⏭️ Import accounts to MetaMask
5. ⏭️ Test full user flows
6. ⏭️ Test verification processes

**You're all set!** Start testing the application with Hardhat localhost. 🚀
