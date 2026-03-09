# ImpactLayer Testing Guide

## 🚀 Quick Start - Get Everything Running

### Step 1: Start Hardhat Node
```bash
cd /Users/ayoshiss/impactlayer
npx hardhat node
```
**Keep this terminal open!** This is your local blockchain.

### Step 2: Verify Contracts Are Deployed
If you haven't deployed yet, run:
```bash
# In a new terminal
cd /Users/ayoshiss/impactlayer
npm run deploy:local
npx hardhat run scripts/setup-local.ts --network localhost
```

### Step 3: Start Verification Service
```bash
# In a new terminal
cd /Users/ayoshiss/impactlayer/verification-service
npm run dev
```

### Step 4: Start Frontend
```bash
# In a new terminal
cd /Users/ayoshiss/impactlayer/frontend
npm run dev
```

### Step 5: Open Browser
Navigate to: **http://localhost:3000**

---

## 🔐 Setting Up MetaMask

### Import Test Accounts

1. **Open MetaMask** → Click account icon → **Import Account**

2. **Import these accounts** (copy private keys):

   **Admin Account** (Full Access):
   ```
   Private Key: 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
   Address: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
   ```

   **Program Manager** (Create Programs):
   ```
   Private Key: 0x47e179ec2e296f6870b4f3c04d5d2ce9e2a27dfd1cdbf2d627ea3b2d847dbe58
   Address: 0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65
   ```

   **Teacher** (Record Attendance):
   ```
   Private Key: 0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d2
   Address: 0x70997970C51812dc3A010C7d01b50e0d17dc79C8
   ```

   **Parent** (Confirm Attendance):
   ```
   Private Key: 0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a
   Address: 0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC
   ```

   **Auditor** (Submit Audits):
   ```
   Private Key: 0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6
   Address: 0x90F79bf6EB2c4f870365E785982E1f101E93b906
   ```

### Add Hardhat Network to MetaMask

1. Open MetaMask → **Networks** → **Add Network** → **Add a network manually**

2. Enter these details:
   - **Network Name:** `Hardhat Local`
   - **RPC URL:** `http://127.0.0.1:8545`
   - **Chain ID:** `1337`
   - **Currency Symbol:** `ETH`
   - **Block Explorer URL:** (leave empty)

3. Click **Save**

---

## 🧪 Testing Scenarios

### Test 1: Browse Programs (No Wallet Required)

**Goal:** Verify programs are visible without connecting wallet

**Steps:**
1. Open http://localhost:3000
2. You should see:
   - Dashboard stats
   - Program cards
   - "Connect Wallet to Purchase" buttons
3. ✅ **Expected:** Programs visible, purchase buttons disabled

---

### Test 2: Connect Wallet

**Goal:** Connect MetaMask and verify network switching

**Steps:**
1. Click **"Connect Wallet"** button
2. Select MetaMask
3. Approve connection
4. If prompted to switch network, click **"Switch Network"**
5. ✅ **Expected:** Wallet connected, address shown in header

---

### Test 3: View My Credits (As Investor)

**Goal:** View purchased credits

**Steps:**
1. Connect wallet (any account)
2. Navigate to **"My Credits"** in header
3. ✅ **Expected:** Shows "No Credits Found" (if none purchased yet)

---

### Test 4: Create a Program (As Program Manager)

**Goal:** Create a new impact program

**Steps:**
1. Connect as **Program Manager** account
2. Navigate to **"Manage"** in header
3. Click **"Create Program"**
4. Fill in form:
   - Name: `Urban Education Initiative`
   - Description: `Supporting education in urban areas`
   - Location: `Kenya`
   - Price: `25`
   - Total Credits: `200`
5. Click **"Create Program"**
6. Approve transaction in MetaMask
7. ✅ **Expected:** Program created, appears in list

---

### Test 5: Issue Credits (As Program Manager)

**Goal:** Issue credits for a program

**Steps:**
1. Stay connected as **Program Manager**
2. Click on a program card or go to `/programs/[id]`
3. Click **"Issue Credits"** button
4. Enter number: `50`
5. Click **"Issue Credits"**
6. Approve transaction
7. ✅ **Expected:** Credits issued, count updated

---

### Test 6: Purchase Credits (As Investor)

**Goal:** Purchase impact credits

**Steps:**
1. Connect any account (or create new one)
2. Go to homepage
3. Click **"Purchase Credits"** on a program
4. In modal:
   - Select quantity: `2`
   - Click **"Approve USDC"** (first time)
   - Approve in MetaMask
   - Click **"Purchase"**
   - Approve in MetaMask
5. ✅ **Expected:** 
   - Transaction succeeds
   - Credits appear in "My Credits"
   - Program stats update

---

### Test 7: Record Attendance (As Teacher)

**Goal:** Submit attendance records

**Steps:**
1. Connect as **Teacher** account
2. Navigate to **"Verification"** → **"Record Attendance"**
3. Fill form:
   - Program: Select program
   - Student ID: `STU-001`
   - Click **"Add Record"**
   - Date: Today's date
   - Status: Present
   - Notes: `Regular attendance`
4. Click **"Submit Attendance"**
5. ✅ **Expected:** Success message, records submitted

---

### Test 8: Parent Confirmation (As Parent)

**Goal:** Confirm attendance as parent

**Steps:**
1. Connect as **Parent** account
2. Navigate to **"Verification"** → **"Parent Confirmation"**
3. Fill form:
   - Student ID: `STU-001`
   - Phone: `+1234567890`
   - Confirmation: Select **"Confirm Attendance"**
4. Click **"Submit Confirmation"**
5. ✅ **Expected:** Success message

---

### Test 9: Submit Audit (As Auditor)

**Goal:** Submit audit report

**Steps:**
1. Connect as **Auditor** account
2. Navigate to **"Verification"** → **"Submit Audit"**
3. Fill form:
   - Program: Select program
   - Spot Checks: `50`
   - Verified Attendances: `45`
   - Attendance Rate: `90`
   - Audit Report: `Conducted random spot checks...`
4. Click **"Submit Audit Report"**
5. ✅ **Expected:** Success message

---

### Test 10: View Verification Dashboard

**Goal:** Check verification status

**Steps:**
1. Connect any account
2. Navigate to **"Verification"** → **"Verification Dashboard"**
3. Enter Token ID: `0` (or any purchased credit ID)
4. Click **"Check Status"**
5. ✅ **Expected:** Shows verification layers and status

---

### Test 11: Role Management (As Admin)

**Goal:** Assign roles to users

**Steps:**
1. Connect as **Admin** (Deployer) account
2. Navigate to `/admin/roles`
3. Enter user address
4. Select role
5. Click **"Assign Role"**
6. ✅ **Expected:** Role assigned successfully

---

### Test 12: Access Control (Unauthorized Access)

**Goal:** Verify role restrictions work

**Steps:**
1. Connect as **Teacher** account
2. Try to access `/verification/parent-confirm`
3. ✅ **Expected:** Shows "Access Restricted" message

4. Try to access `/programs/manage`
5. ✅ **Expected:** Shows "Access Restricted" or no create button

---

## 🔄 End-to-End Workflow Test

### Complete Impact Credit Lifecycle

**Step 1: Create Program**
- Connect as **Program Manager**
- Create program: "Test Education Program"
- Set price: 30 USDC, Total: 100 credits

**Step 2: Issue Credits**
- Issue 20 credits for the program

**Step 3: Purchase Credits**
- Switch to different account (investor)
- Purchase 2 credits
- Verify in "My Credits"

**Step 4: Record Attendance**
- Switch to **Teacher** account
- Record attendance for student STU-001
- Add 5 attendance records (Present)

**Step 5: Parent Confirmation**
- Switch to **Parent** account
- Confirm attendance for STU-001

**Step 6: Submit Audit**
- Switch to **Auditor** account
- Submit audit report with 85%+ attendance rate

**Step 7: Verify Credit**
- Oracle service submits verification to blockchain
- Credit status changes to "Verified"
- Funds released to program issuer

---

## 🐛 Common Issues & Solutions

### Issue: "Cannot connect to Hardhat"
**Solution:**
- Check Hardhat node is running: `lsof -ti:8545`
- Verify MetaMask network settings (Chain ID: 1337)
- Try refreshing the page

### Issue: "Transaction failed"
**Solution:**
- Check account has ETH (should have 10,000 ETH)
- Verify you're on Hardhat Local network
- Check browser console for errors

### Issue: "Access Restricted" when shouldn't be
**Solution:**
- Verify UserRoleRegistry address in `.env.local`
- Check account has been assigned role
- Try refreshing page

### Issue: "Contract address not configured"
**Solution:**
- Check `frontend/.env.local` has all addresses
- Restart frontend dev server after updating env

### Issue: "USDC balance is 0"
**Solution:**
- Run setup script: `npx hardhat run scripts/setup-local.ts --network localhost`
- Or manually mint USDC using MockUSDC contract

---

## 📊 Testing Checklist

### Core Features
- [ ] Browse programs without wallet
- [ ] Connect wallet
- [ ] View My Credits
- [ ] Create program (as Program Manager)
- [ ] Issue credits (as Program Manager)
- [ ] Purchase credits (as Investor)
- [ ] View program details

### Verification Features
- [ ] Record attendance (as Teacher)
- [ ] Parent confirmation (as Parent)
- [ ] Submit audit (as Auditor)
- [ ] View verification dashboard
- [ ] Check credit verification status

### Access Control
- [ ] Teacher cannot access parent confirmation
- [ ] Parent cannot access audit submission
- [ ] Unauthorized users cannot create programs
- [ ] Admin can manage roles

### Edge Cases
- [ ] Purchase with insufficient USDC
- [ ] Issue more credits than program total
- [ ] Access restricted pages with wrong role
- [ ] Network switching prompts

---

## 🎯 Quick Test Commands

```bash
# Check if services are running
lsof -ti:8545 && echo "Hardhat running" || echo "Hardhat not running"
lsof -ti:3001 && echo "Verification service running" || echo "Verification service not running"
lsof -ti:3000 && echo "Frontend running" || echo "Frontend not running"

# Reset everything
pkill -f "hardhat node"
pkill -f "next dev"
pkill -f "node.*verification"
npx hardhat node &
sleep 3
npm run deploy:local
npx hardhat run scripts/setup-local.ts --network localhost
```

---

## 📝 Testing Notes

- **All accounts start with:** 10,000 ETH + 1,000,000 USDC
- **Hardhat addresses are deterministic:** Same addresses every time
- **No gas costs:** Hardhat has unlimited gas
- **Fast transactions:** Instant confirmation on local network
- **Reset anytime:** Restart Hardhat node to reset state

---

## 🚀 Ready to Test!

1. ✅ Start all services (Hardhat, Verification Service, Frontend)
2. ✅ Import test accounts to MetaMask
3. ✅ Add Hardhat network to MetaMask
4. ✅ Start testing!

**Happy Testing!** 🎉
