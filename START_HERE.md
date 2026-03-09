# 🚀 START HERE - Hardhat Made Simple

## ⚡ 3-Step Setup (Do This Once)

### Step 1: Start Hardhat
```bash
cd /Users/ayoshiss/impactlayer
npx hardhat node
```
**Keep this terminal open!** This is your blockchain.

### Step 2: Import Admin Account to MetaMask

**Copy this private key:**
```
0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
```

**In MetaMask:**
1. Click account icon → **Import Account**
2. Paste the private key above
3. Click **Import**

**Add Hardhat Network:**
1. Click network dropdown → **Add Network** → **Add manually**
2. Enter:
   - Name: `Hardhat Local`
   - RPC: `http://127.0.0.1:8545`
   - Chain ID: `1337`
   - Currency: `ETH`
3. Click **Save**

### Step 3: Open App
Go to: **http://localhost:3000**

**Done!** You're now connected as Admin. ✅

---

## 🎯 What Can You Do Now?

### As Admin (Current Account)
- ✅ Go to `/admin/roles` to assign roles
- ✅ Authorize program creators
- ✅ Full access to everything

### Switch to Other Accounts
1. Click account icon in MetaMask
2. Import more accounts (see `HARDHAT_CHEAT_SHEET.md`)
3. Switch between them anytime

---

## 📋 Quick Reference

**Admin Account:**
- Address: `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266`
- Private Key: `0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80`

**Contract Addresses:**
- ImpactCreditUSDC: `0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9`
- UserRoleRegistry: `0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0`

---

## 🆘 Common Issues

**"Wrong Network"**
→ Click "Switch Network" button in app

**"Cannot connect"**
→ Check Hardhat is running: `lsof -ti:8545`

**"Transaction failed"**
→ Make sure you're on Hardhat Local network

---

## 📚 More Help

- **Full Cheat Sheet:** `HARDHAT_CHEAT_SHEET.md`
- **Import All Accounts:** `scripts/import-accounts.md`
- **Testing Guide:** `TESTING_GUIDE.md`

**That's it! You're ready to go!** 🎉
