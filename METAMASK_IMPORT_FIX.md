# MetaMask Import Fix - Teacher Wallet

## The Issue

MetaMask says "Cannot import invalid private key" even though the private key is correct.

## Verified Correct Private Key

**Teacher Address**: `0x70997970C51812dc3A010C7d01b50e0d17dc79C8`

**Private Key**: 
```
0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d
```

## Solutions to Try

### Solution 1: Copy Exactly (No Hidden Characters)

1. **Select the private key carefully**:
   ```
   0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d
   ```

2. **Copy it** (Ctrl+C / Cmd+C)

3. **Paste into a text editor first** to verify:
   - Should be exactly 66 characters
   - Starts with `0x`
   - No spaces
   - No line breaks

4. **Then copy from text editor** and paste into MetaMask

### Solution 2: Type It Manually

If copy-paste doesn't work, try typing it manually:

```
0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d
```

### Solution 3: Use MetaMask's "Create Account" Instead

If import fails, you can create a new account and then use Hardhat's `impersonateAccount` feature:

1. Create a new account in MetaMask
2. Note the address
3. In Hardhat, fund that account:
   ```javascript
   await network.provider.request({
     method: "hardhat_impersonateAccount",
     params: ["0xYourNewAddress"],
   });
   ```

### Solution 4: Use JSON Import Instead

1. Create a keystore file using the private key
2. Import the JSON file instead

### Solution 5: Verify MetaMask Version

- Update MetaMask to latest version
- Some older versions have issues with certain private key formats

### Solution 6: Try Different Browser

- Try importing in a different browser
- Or use MetaMask's browser extension in incognito mode

## Alternative: Use Hardhat Console to Get Private Key

If you want to verify the private key from Hardhat directly:

```bash
cd /Users/ayoshiss/impactlayer
npx hardhat console --network localhost
```

Then:
```javascript
const accounts = await ethers.getSigners();
console.log('Teacher address:', accounts[1].address);
// Note: Hardhat doesn't expose private keys directly in console
// But you can verify the address matches
```

## Verify Private Key is Correct

The private key should:
- ✅ Start with `0x`
- ✅ Be exactly 66 characters long
- ✅ Contain only hexadecimal characters (0-9, a-f)
- ✅ Generate address: `0x70997970C51812dc3A010C7d01b50e0d17dc79C8`

## Quick Test: Try Admin Account First

Test if MetaMask import works at all by trying the Admin account:

**Admin Private Key**: 
```
0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
```

**Expected Address**: `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266`

If Admin works but Teacher doesn't, there might be a specific issue with that key.

## Manual Verification

You can verify the private key generates the correct address using an online tool or script:

```javascript
// Using ethers.js (if you have it installed)
const { ethers } = require('ethers');
const wallet = new ethers.Wallet('0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d');
console.log('Address:', wallet.address);
// Should output: 0x70997970C51812dc3A010C7d01b50e0d17dc79C8
```

## Still Not Working?

If none of these work, the issue might be:
1. **MetaMask bug** - Try updating or using a different wallet
2. **Browser extension conflict** - Disable other extensions
3. **MetaMask cache** - Clear browser cache and MetaMask data
4. **Network issue** - Make sure you're importing to the correct network

## Workaround: Use Account Index

If you can't import, you can use Hardhat's account index feature:

1. In your frontend, use account index 1 (Teacher is account 1 in Hardhat)
2. Or use `ethers.getSigner(1)` in scripts

But for MetaMask, you need the private key to import.
