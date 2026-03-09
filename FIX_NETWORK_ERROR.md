# Fix: "Invalid chainId" Error

## The Problem
You're getting this error:
```
Trying to send a raw transaction with an invalid chainId. 
The expected chainId is 1337
```

This means **MetaMask is not on the Hardhat Local network**.

## Quick Fix (3 Steps)

### Step 1: Check Current Network in MetaMask
1. Open MetaMask
2. Look at the network dropdown (top of MetaMask)
3. It probably says "Ethereum Mainnet", "Sepolia", or something else

### Step 2: Switch to Hardhat Local
**Option A: Use the "Switch Network" Button**
1. If you see a yellow banner in the app saying "Wrong Network Detected"
2. Click the **"Switch Network"** button
3. MetaMask will prompt you to switch

**Option B: Manual Switch in MetaMask**
1. Click the network dropdown in MetaMask (top)
2. Look for **"Hardhat Local"** in the list
3. Click it to switch

**Option C: Add Network (If Not Listed)**
If "Hardhat Local" is not in the list:
1. Click network dropdown → **"Add Network"** → **"Add a network manually"**
2. Enter:
   - **Network Name:** `Hardhat Local`
   - **RPC URL:** `http://127.0.0.1:8545`
   - **Chain ID:** `1337`
   - **Currency Symbol:** `ETH`
3. Click **"Save"**
4. It will automatically switch to this network

### Step 3: Verify
1. Check MetaMask - should show "Hardhat Local"
2. Try creating the program again
3. ✅ Should work now!

---

## Why This Happens

- MetaMask remembers the last network you used
- If you were on Ethereum Mainnet or Sepolia before, it stays there
- The app needs Hardhat Local (chain ID 1337) to work

---

## Prevention

- Always check the network before using the app
- The app shows a yellow warning banner if you're on the wrong network
- Click "Switch Network" when you see it

---

## Still Having Issues?

1. **Make sure Hardhat is running:**
   ```bash
   lsof -ti:8545 && echo "✅ Running" || echo "❌ Not running"
   ```

2. **Restart MetaMask:**
   - Close and reopen the extension
   - Or refresh the browser page

3. **Check RPC URL:**
   - Make sure Hardhat node is on `http://127.0.0.1:8545`
   - Check if port 8545 is blocked

4. **Try disconnecting and reconnecting:**
   - Disconnect wallet in the app
   - Reconnect
   - Switch network when prompted

---

**That's it!** Once you're on Hardhat Local network, everything should work. 🚀
