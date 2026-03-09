# Purchase Credits Flow - Current Status

## 📊 Overall Status: **Partially Implemented** (60% Complete)

---

## ✅ What's Working

### 1. **UI Components**
- ✅ Purchase modal (`CreditPurchaseModal.tsx`)
- ✅ Quantity selector
- ✅ Price display
- ✅ Transaction status indicators
- ✅ Success/error states
- ✅ Loading states during transaction

### 2. **Smart Contract**
- ✅ `purchaseCredit(tokenId)` function exists
- ✅ Escrow mechanism implemented
- ✅ NFT transfer on purchase
- ✅ Automatic refund for excess payment
- ✅ Status tracking (Issued → Purchased)

### 3. **Frontend Integration**
- ✅ Wagmi hooks configured (`useWriteContract`, `useWaitForTransactionReceipt`)
- ✅ Contract ABI defined
- ✅ Modal opens/closes correctly
- ✅ Button states (disabled during processing)

---

## ❌ What's Missing / Broken

### 1. **Critical Issues**

#### **Missing: Available Credits Fetching**
- **Problem**: `tokenIds` state is empty array
- **Impact**: Purchase will fail with "Please select credits to purchase" alert
- **Needed**: Function to fetch available token IDs for a program

#### **Missing: Price Fetching from Contract**
- **Problem**: Price hardcoded as `$30` instead of fetched from contract
- **Impact**: Wrong price calculation, especially if prices differ per program
- **Needed**: Fetch `pricePerCredit` from `getProgram(programId)`

#### **Missing: Contract Address Configuration**
- **Problem**: `NEXT_PUBLIC_IMPACT_CREDIT_ADDRESS` might be empty
- **Impact**: Transactions will fail
- **Needed**: Contract address in `.env.local`

#### **Missing: Batch Purchase Support**
- **Problem**: Only purchases first credit (`tokenIds[0]`)
- **Impact**: Can't purchase multiple credits in one transaction
- **Needed**: Loop through tokenIds or use batch function

### 2. **UX Issues**

#### **Missing: Error Handling**
- No error messages displayed to user
- No handling for:
  - Insufficient funds
  - Credit already purchased
  - Transaction rejection
  - Network errors

#### **Missing: Credit Selection**
- No UI to select which specific credits to purchase
- No display of available credit IDs
- No filtering by status

#### **Missing: Transaction Feedback**
- No transaction hash display
- No link to block explorer
- No clear success message with details

### 3. **Data Flow Issues**

#### **Missing: Program Data Fetching**
- Program details hardcoded in `page.tsx`
- Should fetch from contract using `getProgram()`
- Should fetch available credits using `getProgramCredits()`

#### **Missing: Real-time Updates**
- No refresh after purchase
- No update of program stats
- No update of user's credit balance

---

## 🔧 Current Flow (As Implemented)

```
User clicks "Purchase Credits"
    ↓
Modal opens
    ↓
User enters quantity
    ↓
User clicks "Purchase"
    ↓
❌ Checks if tokenIds.length === 0 → Shows alert
    ↓
(If tokenIds exist)
    ↓
Calculates price (hardcoded $30)
    ↓
Calls writeContract with:
  - address: IMPACT_CREDIT_ADDRESS
  - functionName: 'purchaseCredit'
  - args: [tokenIds[0]]  ← Only first credit!
  - value: totalPrice (in wei)
    ↓
Transaction pending...
    ↓
Transaction confirmed
    ↓
Shows success message
```

---

## 🎯 What Needs to Be Fixed

### Priority 1: Critical for Basic Functionality

1. **Fetch Available Credits**
   ```typescript
   // Need to add function to get available token IDs
   const getAvailableCredits = async (programId: number) => {
     // Fetch all credits for program
     // Filter by status === Issued
     // Return token IDs
   }
   ```

2. **Fetch Price from Contract**
   ```typescript
   const { data: program } = useReadContract({
     address: IMPACT_CREDIT_ADDRESS,
     abi: ImpactCreditABI,
     functionName: 'getProgram',
     args: [programId],
   })
   const pricePerCredit = program?.pricePerCredit
   ```

3. **Set Contract Address**
   ```bash
   # In frontend/.env.local
   NEXT_PUBLIC_IMPACT_CREDIT_ADDRESS=0x...
   ```

### Priority 2: Improve UX

4. **Error Handling**
   ```typescript
   const { error } = useWriteContract()
   // Display error messages
   ```

5. **Batch Purchase**
   ```typescript
   // Loop through tokenIds or use EscrowManager.batchPurchaseCredits
   ```

6. **Transaction Details**
   ```typescript
   // Show transaction hash
   // Link to block explorer
   ```

### Priority 3: Enhancements

7. **Real-time Updates**
   - Refresh program stats after purchase
   - Update user's credit list
   - Update dashboard metrics

8. **Credit Selection UI**
   - Show available credit IDs
   - Allow selection of specific credits
   - Display credit details

---

## 📝 Implementation Checklist

- [ ] Add function to fetch available credits for a program
- [ ] Fetch price from contract instead of hardcoding
- [ ] Configure contract address in environment
- [ ] Add error handling and display
- [ ] Implement batch purchase for multiple credits
- [ ] Add transaction hash display
- [ ] Add block explorer link
- [ ] Refresh data after purchase
- [ ] Add credit selection UI (optional)
- [ ] Test end-to-end flow

---

## 🚀 Next Steps

1. **Fix Critical Issues** (Priority 1)
   - Implement credit fetching
   - Fetch price from contract
   - Set contract address

2. **Test Purchase Flow**
   - Deploy contracts locally
   - Test single credit purchase
   - Test multiple credit purchase

3. **Improve UX** (Priority 2)
   - Add error handling
   - Add transaction feedback
   - Add real-time updates

4. **Enhance Features** (Priority 3)
   - Credit selection UI
   - Advanced filtering
   - Purchase history
