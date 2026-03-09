# Wallet Signature Authentication Implementation

## ✅ Implementation Complete

### Backend Changes (`verification-service/server.js`)

**Added Functions:**
1. `verifyWalletSignature(message, signature, expectedAddress)` - Verifies EIP-191 signature
2. `hasOraclePermission(address)` - Checks if address has ADMIN role or is authorized provider

**Updated Endpoint:**
- `POST /api/verify/aggregate-and-submit/:tokenId` now requires:
  - `signature` - EIP-191 signature of the message
  - `message` - Message that was signed
  - `address` - Wallet address that signed the message

**Security Checks:**
1. ✅ Verifies signature matches the provided address
2. ✅ Checks if address has ADMIN role (role = 5) OR is authorized data provider
3. ✅ Returns 401 if signature invalid
4. ✅ Returns 403 if address lacks permission

### Frontend Changes (`frontend/app/verification/dashboard/page.tsx`)

**Added:**
- `useSignMessage()` hook from wagmi
- Message signing before API call
- Signature, message, and address sent in request body

**User Flow:**
1. User clicks "Submit to Blockchain"
2. Wallet prompts to sign message
3. Message includes token ID, timestamp, and address
4. Signature sent to backend
5. Backend verifies signature and permissions
6. If valid, submission proceeds

---

## 🔐 Security Model

### Who Can Submit?

**Option 1: ADMIN Role**
- Any wallet with ADMIN role (role = 5) can submit
- Checked via `UserRoleRegistry.userRoles(address)`

**Option 2: Authorized Data Provider**
- Any wallet authorized in `VerificationOracle.authorizedDataProviders(address)`
- Set by contract owner via `setDataProvider(address, true)`

**Current Authorized:**
- ✅ `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` (Admin/Deployer) - ADMIN role + authorized provider

---

## 📝 Message Format

**Message Template:**
```
Submit oracle verification for token {tokenId}

Timestamp: {timestamp}
Address: {address}
```

**Example:**
```
Submit oracle verification for token 0

Timestamp: 1709876543210
Address: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
```

---

## 🧪 Testing

### Test as Admin:
1. Connect admin wallet (`0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266`)
2. Go to `/verification/dashboard`
3. Enter token ID (e.g., 0)
4. Click "Submit to Blockchain"
5. Sign message in MetaMask
6. ✅ Should succeed

### Test as Unauthorized User:
1. Connect non-admin wallet (e.g., Teacher wallet)
2. Go to `/verification/dashboard`
3. Enter token ID
4. Click "Submit to Blockchain"
5. Sign message in MetaMask
6. ❌ Should fail with "Insufficient permissions"

### Test Invalid Signature:
1. Manually modify signature in request
2. ❌ Should fail with "Invalid signature"

---

## 🔧 Configuration

### Backend Environment Variables:
```bash
# Required for blockchain interaction
VERIFICATION_ORACLE_ADDRESS=0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9
PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
RPC_URL=http://localhost:8545

# Required for role checking
USER_ROLE_REGISTRY_ADDRESS=0x9fE46736679d2D9a65F0992F2272dE9f3c7fa6e0
```

### Frontend Environment Variables:
```bash
NEXT_PUBLIC_VERIFICATION_API_URL=http://localhost:3001
```

---

## 🚨 Error Messages

### 401 Unauthorized:
- `"Missing authentication. Please provide signature, message, and address."`
- `"Invalid signature. Signature does not match the provided address."`

### 403 Forbidden:
- `"Insufficient permissions. Only ADMIN or authorized oracle providers can submit verification data."`

### 400 Bad Request:
- `"Invalid tokenId"`
- Other validation errors

---

## ✅ Benefits

1. **Cryptographic Security** - Uses EIP-191 signatures (same as MetaMask)
2. **No API Keys** - No need to manage API keys
3. **Blockchain-Based** - Leverages existing wallet infrastructure
4. **Role-Based** - Checks roles on-chain
5. **Non-Repudiation** - Signature proves who submitted

---

## 🔄 Future Enhancements

1. **Message Expiry** - Add timestamp validation (reject old messages)
2. **Nonce System** - Prevent replay attacks
3. **Multi-Sig Support** - Require multiple signatures
4. **Rate Limiting** - Limit submissions per address
5. **Audit Logging** - Log all submissions with signatures

---

## 📚 References

- [EIP-191: Signed Data Standard](https://eips.ethereum.org/EIPS/eip-191)
- [Wagmi useSignMessage Hook](https://wagmi.sh/react/hooks/useSignMessage)
- [ethers.js verifyMessage](https://docs.ethers.org/v6/api/utils/#signing-utilities)
