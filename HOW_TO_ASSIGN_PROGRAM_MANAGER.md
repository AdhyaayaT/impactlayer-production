# How to Assign Program Manager Account

To make an account a **Program Manager**, you need to complete **TWO steps**:

## Step 1: Assign the Role (UserRoleRegistry)

1. **Connect as Admin** (Deployer account)
   - Address: `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266`
   - This account has ADMIN role by default

2. **Navigate to Admin Roles Page**
   - Go to: http://localhost:3000/admin/roles
   - Or click "Admin" in the header (if link exists)

3. **Assign Program Manager Role**
   - Enter the address you want to make a Program Manager
   - Select "Program Manager" from the dropdown
   - Click "Assign Role"
   - Approve the transaction in MetaMask

## Step 2: Authorize Program Creation (ImpactCreditUSDC)

1. **Still on the Admin Roles Page**
   - Scroll down to "Authorize Program Creator" section
   - Enter the same address
   - Click "Authorize Program Creator"
   - Approve the transaction in MetaMask

## Quick Reference: Test Account Addresses

| Account | Address | Current Status |
|---------|---------|----------------|
| **Program Manager** | `0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65` | ✅ Already set up (from setup script) |
| **Teacher** | `0x70997970C51812dc3A010C7d01b50e0d17dc79C8` | ✅ Role assigned |
| **Parent** | `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC` | ✅ Role assigned |
| **Auditor** | `0x90F79bf6EB2c4f870365E785982E1f101E93b906` | ✅ Role assigned |

## Why Two Steps?

- **Step 1 (UserRoleRegistry)**: Assigns the role for access control in the frontend
- **Step 2 (ImpactCreditUSDC)**: Authorizes the account to call `createProgram()` on the smart contract

Both are required because:
- The role system (`UserRoleRegistry`) is for frontend access control
- The program creator authorization (`ImpactCreditUSDC`) is for smart contract access control

## Verify It Worked

1. **Check Role**: Use "Check User Role" section on `/admin/roles` page
2. **Check Authorization**: The "Authorize Program Creator" section will show ✅ if authorized
3. **Test**: Connect as the Program Manager account and try to create a program at `/programs/manage`

## Alternative: Use Setup Script

If you want to set up all test accounts automatically:

```bash
npx hardhat run scripts/setup-local.ts --network localhost
```

This script already assigns all roles and authorizes the Program Manager account.
