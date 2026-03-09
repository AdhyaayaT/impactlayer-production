# Purchase Credit Error Fix

## Problem

**Error:** `The contract function "purchaseCredit" reverted with the following reason: Error: Transaction reverted`

**Root Cause:** Token 10 has status = 2 (Verified), but `purchaseCredit` only allows status = 0 (Issued).

## Solution

Updated `CreditPurchaseModal.tsx` to:
1. **Filter credits by status** - Only show credits with status = 0 (Issued)
2. **Check credit status before purchase** - Verify each credit is available before allowing purchase
3. **Show available token IDs** - Display which tokens are available for purchase
4. **Better error messages** - Show when no credits are available

## Changes Made

### 1. Credit Status Filtering

**Before:**
```typescript
// Just took first N credits without checking status
const available = programCredits.slice(0, Math.min(quantity, programCredits.length))
```

**After:**
```typescript
// Check each credit's status and only include Issued credits (status = 0)
const creditInfo = await publicClient.readContract({
  functionName: 'getCreditInfo',
  args: [tokenId],
})
if (Number(creditInfo.status) === 0) {
  available.push(tokenId)
}
```

### 2. Status Check

The contract's `purchaseCredit` function requires:
```solidity
require(credit.status == CreditStatus.Issued, "Credit not available");
```

**Credit Statuses:**
- `0` = Issued ✅ (Can be purchased)
- `1` = Purchased ❌ (Already purchased)
- `2` = Verified ❌ (Already verified)
- `3` = Failed ❌ (Failed verification)

### 3. User Feedback

- Shows available token IDs in the modal
- Shows warning if no credits are available
- Better error messages

## Testing

**Available Credits in Program 3:**
- Token 10: ❌ Verified (status = 2) - Cannot purchase
- Token 11-19: ✅ Issued (status = 0) - Can purchase

**To Test:**
1. Open purchase modal for Program 3
2. Should see "9 credits available (Token IDs: 11, 12, 13, 14, 15...)"
3. Click "Purchase Credits"
4. Should purchase token 11 (first available)
5. ✅ Should succeed

## Summary

The modal now correctly filters credits to only show those available for purchase (status = Issued), preventing the error when trying to purchase already-purchased or verified credits.
