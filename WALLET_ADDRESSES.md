# ImpactLayer - Wallet Addresses & Private Keys

## Test Accounts (Hardhat Default)

All accounts have:
- ✅ **10,000 ETH** (from Hardhat)
- ✅ **1,000,000 USDC** (minted in setup)
- ✅ **Roles assigned** (via setup-local.ts)

---

## Account Details

### 1. **Admin (Deployer)**
- **Address**: `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266`
- **Private Key**: `0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80`
- **Role**: ADMIN (can manage roles, create programs, full access)
- **Use Case**: 
  - Manage user roles (`/admin/roles`)
  - Authorize program creators
  - Full system access

### 2. **Teacher**
- **Address**: `0x70997970C51812dc3A010C7d01b50e0d17dc79C8`
- **Private Key**: `0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d`
- **⚠️ IMPORTANT**: The private key is exactly 66 characters (0x + 64 hex chars). Make sure you copy it completely with no extra characters.
- **Role**: TEACHER
- **Use Case**:
  - Record attendance (`/verification/attendance`)
  - View programs
  - Cannot create programs or confirm attendance

### 3. **Parent**
- **Address**: `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC`
- **Private Key**: `0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a`
- **Role**: PARENT
- **Use Case**:
  - Confirm attendance (`/verification/parent-confirm`)
  - View programs
  - Cannot record attendance or create programs

### 4. **Auditor**
- **Address**: `0x90F79bf6EB2c4f870365E785982E1f101E93b906`
- **Private Key**: `0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6`
- **Role**: AUDITOR
- **Use Case**:
  - Submit audit reports (`/verification/audit`)
  - View programs
  - Cannot record attendance or create programs

### 5. **Program Manager**
- **Address**: `0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65`
- **Private Key**: `0x47e179ec2e296f6870b4f3c04d5d2ce9e2a27dfd1cdbf2d627ea3b2d847dbe58`
- **Role**: PROGRAM_MANAGER
- **Use Case**:
  - Create programs (`/programs/manage`)
  - Issue credits (`/programs/[id]/issue`)
  - View and manage programs
  - Cannot record attendance or confirm attendance

---

## How to Import to MetaMask

### Step 1: Add Hardhat Network
1. Open MetaMask
2. Click network dropdown → "Add Network" → "Add a network manually"
3. Enter:
   - **Network Name**: `Hardhat Local`
   - **RPC URL**: `http://127.0.0.1:8545`
   - **Chain ID**: `31337` (or `1337` - check your hardhat.config.ts)
   - **Currency Symbol**: `ETH`
   - **Block Explorer**: (leave blank)

### Step 2: Import Account
1. Click MetaMask account icon → "Import Account"
2. Paste the private key for the role you want
3. Click "Import"
4. The account will appear with 10,000 ETH

### Step 3: Verify USDC Balance
1. After importing, check your USDC balance
2. Should show 1,000,000 USDC (if setup-local.ts was run)

---

## Quick Reference Table

| Role | Address | Private Key | Can Do |
|------|---------|-------------|--------|
| **Admin** | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` | `0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80` | Everything |
| **Teacher** | `0x70997970C51812dc3A010C7d01b50e0d17dc79C8` | `0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d2` | Record attendance |
| **Parent** | `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC` | `0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a` | Confirm attendance |
| **Auditor** | `0x90F79bf6EB2c4f870365E785982E1f101E93b906` | `0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6` | Submit audits |
| **Program Manager** | `0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65` | `0x47e179ec2e296f6870b4f3c04d5d2ce9e2a27dfd1cdbf2d627ea3b2d847dbe58` | Create programs, issue credits |

---

## Testing Workflow

### Test as Teacher
1. Import Teacher private key to MetaMask
2. Connect to Hardhat Local network
3. Go to `/verification/attendance`
4. Record attendance for students

### Test as Parent
1. Import Parent private key to MetaMask
2. Connect to Hardhat Local network
3. Go to `/verification/parent-confirm`
4. Confirm attendance for students

### Test as Auditor
1. Import Auditor private key to MetaMask
2. Connect to Hardhat Local network
3. Go to `/verification/audit`
4. Submit audit reports

### Test as Program Manager
1. Import Program Manager private key to MetaMask
2. Connect to Hardhat Local network
3. Go to `/programs/manage`
4. Create programs and issue credits

### Test as Admin
1. Import Admin private key to MetaMask
2. Connect to Hardhat Local network
3. Go to `/admin/roles`
4. Manage user roles and authorize program creators

---

## Notes

- **All accounts are pre-funded** with ETH and USDC
- **Roles are assigned** automatically when you run `setup-local.ts`
- **Private keys are for local development only** - never use in production!
- **These are Hardhat's default test accounts** - same across all Hardhat projects

---

## Verify Role Assignment

To check if a role is assigned:

```bash
# Check Teacher role
npx hardhat run scripts/check-role.ts --network localhost \
  --address 0x70997970C51812dc3A010C7d01b50e0d17dc79C8

# Or check via frontend
# Go to /admin/roles and check the role for each address
```

---

## Troubleshooting

**Account shows 0 USDC?**
- Run `npx hardhat run scripts/setup-local.ts --network localhost` again
- This mints USDC to all test accounts

**Role not working?**
- Make sure `setup-local.ts` was run after contract deployment
- Check UserRoleRegistry contract has the role assigned
- Verify you're connected with the correct account

**Can't connect to Hardhat?**
- Make sure Hardhat node is running: `npx hardhat node`
- Check Chain ID matches (31337 or 1337)
- Verify RPC URL: `http://127.0.0.1:8545`
