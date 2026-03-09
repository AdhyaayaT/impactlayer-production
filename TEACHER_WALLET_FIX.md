# Teacher Wallet Private Key - Verification

## Correct Teacher Wallet Details

**Address**: `0x70997970C51812dc3A010C7d01b50e0d17dc79C8`

**Private Key**: `0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d`

## Common Issues & Solutions

### Issue 1: "Invalid Private Key" in MetaMask

**Possible Causes:**
1. Missing `0x` prefix
2. Extra spaces or line breaks
3. Wrong private key copied

**Solution:**
- Copy the private key exactly: `0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d`
- Make sure it starts with `0x`
- No spaces before or after
- Should be exactly 66 characters (including `0x`)

### Issue 2: Private Key Format

**Correct Format:**
```
0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d
```

**Wrong Formats:**
- `59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d` (missing 0x)
- `0x 59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d` (has space)
- `0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d\n` (has newline)

### Issue 3: MetaMask Import Steps

1. Open MetaMask
2. Click account icon (top right)
3. Click "Import Account"
4. Select "Private Key" tab
5. Paste: `0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d`
6. Click "Import"
7. Switch to Hardhat Local network (Chain ID: 31337)

### Issue 4: Verify the Address Matches

After importing, verify the address is:
```
0x70997970C51812dc3A010C7d01b50e0d17dc79C8
```

If it's different, the private key is wrong.

## Alternative: Use Hardhat Console

If MetaMask import fails, you can verify the private key is correct:

```bash
cd /Users/ayoshiss/impactlayer
npx hardhat console --network localhost
```

Then in the console:
```javascript
const [deployer, teacher, parent, auditor, programManager] = await ethers.getSigners();
console.log('Teacher address:', teacher.address);
console.log('Teacher private key:', teacher.privateKey);
```

This will show you the actual private key from Hardhat.

## All Hardhat Default Accounts

These are Hardhat's deterministic default accounts (same in all Hardhat projects):

| Account | Address | Private Key |
|---------|---------|-------------|
| 0 (Admin) | `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` | `0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80` |
| 1 (Teacher) | `0x70997970C51812dc3A010C7d01b50e0d17dc79C8` | `0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d` |
| 2 (Parent) | `0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC` | `0x5de4111afa1a4b94908f83103eb1f1706367c2e68ca870fc3fb9a804cdab365a` |
| 3 (Auditor) | `0x90F79bf6EB2c4f870365E785982E1f101E93b906` | `0x7c852118294e51e653712a81e05800f419141751be58f605c371e15141b007a6` |
| 4 (Program Manager) | `0x15d34AAf54267DB7D7c367839AAf71A00a2C6A65` | `0x47e179ec2e296f6870b4f3c04d5d2ce9e2a27dfd1cdbf2d627ea3b2d847dbe58` |

## Quick Copy-Paste (Teacher)

**Address:**
```
0x70997970C51812dc3A010C7d01b50e0d17dc79C8
```

**Private Key:**
```
0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d
```

## Still Not Working?

1. **Check Hardhat is running**: `curl http://localhost:8545`
2. **Verify network**: Chain ID should be 31337 (not 1337)
3. **Try importing another account** (like Admin) to verify MetaMask works
4. **Check MetaMask version**: Update if outdated
5. **Clear MetaMask cache**: Settings → Advanced → Reset Account
