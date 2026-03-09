# Hardhat Cheat Sheet - Quick Reference

## 🚀 Quick Start (3 Commands)

```bash
# Terminal 1: Start blockchain
npx hardhat node

# Terminal 2: Deploy contracts (if needed)
npm run deploy:local

# Terminal 3: Setup test accounts (if needed)
npx hardhat run scripts/setup-local.ts --network localhost
```

---

## 🔑 All Test Accounts - Copy & Paste Ready

### Admin Account (Full Access)
```
Address: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
Private Key: 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
Use: Manage roles, authorize program creators, full access
```

### Program Manager (Create Programs)
```
Address: 0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65
Private Key: 0x47e179ec2e296f6870b4f3c04d5d2ce9e2a27dfd1cdbf2d627ea3b2d847dbe58
Use: Create programs, issue credits
```

### Teacher (Record Attendance)
```
Address: 0x70997970C51812dc3A010C7d01b50e0d17dc79C8
Private Key: 0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d2
Use: Record daily attendance
```

### Parent (Confirm Attendance)
```
Address: 0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC
Private Key: 0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a
Use: Confirm attendance via SMS/mobile
```

### Auditor (Submit Audits)
```
Address: 0x90F79bf6EB2c4f870365E785982E1f101E93b906
Private Key: 0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6
Use: Submit audit reports
```

---

## 📋 Contract Addresses (Always the Same)

```
MockUSDC:               0x5FbDB2315678afecb367f032d93F642f64180aa3
UserRoleRegistry:       0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0
ImpactCreditUSDC:       0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9
VerificationOracle:      0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9
EscrowManager:          0x5FC8d32690cc91D4c39d9d3abcBD16989F875707
```

**Note:** These addresses are **deterministic** - they're the same every time you deploy to Hardhat localhost.

---

## 🔌 MetaMask Setup (One-Time)

### 1. Add Hardhat Network
- Network Name: `Hardhat Local`
- RPC URL: `http://127.0.0.1:8545`
- Chain ID: `1337`
- Currency Symbol: `ETH`

### 2. Import Accounts
1. MetaMask → Account Icon → **Import Account**
2. Paste private key from above
3. Repeat for each account you need

### 3. Quick Switch Between Accounts
- Click account icon in MetaMask
- Select different account
- No need to disconnect/reconnect

---

## 🎯 Common Tasks

### Check if Hardhat is Running
```bash
lsof -ti:8545 && echo "✅ Running" || echo "❌ Not running"
```

### Restart Everything (Fresh Start)
```bash
# Stop Hardhat
pkill -f "hardhat node"

# Start Hardhat
npx hardhat node

# In new terminal: Deploy
npm run deploy:local

# In new terminal: Setup
npx hardhat run scripts/setup-local.ts --network localhost
```

### Check Account Balance (in Hardhat Console)
```bash
npx hardhat console --network localhost
> const [account] = await ethers.getSigners()
> await ethers.provider.getBalance(account.address)
```

---

## 🐛 Troubleshooting

### "Cannot connect to Hardhat"
- ✅ Check: `npx hardhat node` is running
- ✅ Check: Port 8545 is not blocked
- ✅ Check: MetaMask network settings (Chain ID: 1337)

### "Transaction failed"
- ✅ Check: Account has ETH (should have 10,000 ETH)
- ✅ Check: You're on Hardhat Local network
- ✅ Check: Contract addresses are correct

### "Wrong network"
- ✅ Click "Switch Network" button in app
- ✅ Or manually switch in MetaMask

### "Contract not found"
- ✅ Check: `.env.local` has correct addresses
- ✅ Restart frontend after updating env
- ✅ Verify Hardhat node is running

---

## 📝 Quick Commands Reference

```bash
# Compile contracts
npx hardhat compile

# Run tests
npx hardhat test

# Deploy to localhost
npm run deploy:local

# Setup test environment
npx hardhat run scripts/setup-local.ts --network localhost

# Start Hardhat node
npx hardhat node

# Open Hardhat console
npx hardhat console --network localhost
```

---

## 💡 Pro Tips

1. **Keep Hardhat node running** - Don't close that terminal
2. **Use multiple MetaMask accounts** - Import all test accounts
3. **Bookmark this page** - Quick reference for addresses
4. **Reset anytime** - Just restart Hardhat node (Ctrl+C, then restart)
5. **No gas worries** - Hardhat has unlimited gas
6. **Fast transactions** - Instant on local network

---

## 🎓 Understanding Hardhat

**What is Hardhat?**
- Local blockchain simulator
- Runs on your computer
- No internet needed
- Free to use

**Why use it?**
- Test without spending real money
- Fast development cycle
- Easy to reset/restart
- Predictable addresses

**How it works:**
1. Hardhat node = Your local blockchain
2. Contracts deployed = Smart contracts on blockchain
3. MetaMask connects = Your wallet talks to blockchain
4. Frontend connects = App talks to blockchain via MetaMask

---

## 📞 Quick Help

**Need to assign a role?**
→ Go to http://localhost:3000/admin/roles (as Admin)

**Need to create a program?**
→ Connect as Program Manager, go to /programs/manage

**Need to test purchase?**
→ Connect any account, browse programs, click "Purchase"

**Everything broken?**
→ Restart Hardhat node and redeploy contracts

---

**Remember:** Hardhat addresses are always the same. Once you set up MetaMask, you're good to go! 🚀
