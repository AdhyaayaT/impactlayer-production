# Import Accounts to MetaMask - Step by Step

## Quick Method: Import All Accounts at Once

### Step 1: Open MetaMask
1. Click the MetaMask extension icon
2. Unlock your wallet (enter password)

### Step 2: Add Hardhat Network (One-Time Setup)
1. Click network dropdown (top of MetaMask)
2. Click "Add Network" → "Add a network manually"
3. Enter:
   - **Network Name:** `Hardhat Local`
   - **RPC URL:** `http://127.0.0.1:8545`
   - **Chain ID:** `1337`
   - **Currency Symbol:** `ETH`
   - **Block Explorer URL:** (leave empty)
4. Click "Save"

### Step 3: Import Accounts

For each account below, repeat these steps:

1. Click **Account Icon** (top right) → **Import Account**
2. Select **"Private Key"**
3. Paste the private key
4. Click **"Import"**

---

## Account List (Copy & Paste)

### 1. Admin Account
```
Private Key: 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
Address: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
```

### 2. Program Manager
```
Private Key: 0x47e179ec2e296f6870b4f3c04d5d2ce9e2a27dfd1cdbf2d627ea3b2d847dbe58
Address: 0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65
```

### 3. Teacher
```
Private Key: 0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d2
Address: 0x70997970C51812dc3A010C7d01b50e0d17dc79C8
```

### 4. Parent
```
Private Key: 0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a
Address: 0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC
```

### 5. Auditor
```
Private Key: 0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6
Address: 0x90F79bf6EB2c4f870365E785982E1f101E93b906
```

---

## Verify Accounts Are Imported

1. Click account icon in MetaMask
2. You should see all imported accounts listed
3. Each account should show:
   - ✅ 10,000 ETH (from Hardhat)
   - ✅ 1,000,000 USDC (if setup script ran)

---

## Switch Between Accounts

1. Click account icon in MetaMask
2. Click on the account you want to use
3. That's it! The app will automatically use the selected account

---

## Troubleshooting

**"Invalid private key"**
- Make sure you copied the entire key (starts with `0x`)
- No extra spaces before/after

**"Account already exists"**
- That's okay! The account is already imported
- Just select it from the account list

**"No balance shown"**
- Make sure Hardhat node is running
- Make sure you're on "Hardhat Local" network
- Run setup script: `npx hardhat run scripts/setup-local.ts --network localhost`

---

## Pro Tip: Label Your Accounts

After importing, you can rename accounts in MetaMask:
1. Click account icon
2. Click three dots next to account name
3. Click "Account Details"
4. Click pencil icon
5. Rename to: "Admin", "Program Manager", etc.

This makes it easier to switch between accounts! 🎯
