# Oracle Submission Requirements

## Error: "Credit not purchased"

Oracle Submission requires the credit to be **purchased** first. You cannot verify a credit that hasn't been purchased yet.

## Why This Requirement Exists

The verification process is part of the outcome-based financing flow:
1. **Issue Credits** → Credits are created and assigned to students
2. **Purchase Credits** → Investors buy credits (funds go into escrow)
3. **Verify Outcomes** → Oracle submits verification data
4. **Release Payment** → If verified, payment is released to program issuer

If a credit hasn't been purchased, there's no escrow to release, so verification doesn't make sense.

## How to Fix

### Option 1: Purchase the Credit First

1. Go to `/programs/0` (or the program page)
2. Click "Purchase Credits"
3. Purchase credit with token ID 0
4. Then try Oracle Submission again

### Option 2: Use a Purchased Credit

If you have other credits that are purchased:
1. Check which credits are purchased (status = "Purchased")
2. Use that token ID for Oracle Submission

## Current Credit Status

Credit 0 is currently:
- **Status**: Issued (not purchased)
- **Purchaser**: `0x0000...` (no purchaser)

To verify credit 0, you need to purchase it first.

## Quick Test: Purchase Credit 0

1. Go to program page: `http://localhost:3000/programs/0`
2. Click "Purchase Credits"
3. Select credit 0 (or any available credit)
4. Approve USDC spending (if needed)
5. Purchase the credit
6. Then go back to `/verification/dashboard`
7. Enter token ID 0
8. Click "Submit to Blockchain"

## Summary

**Oracle Submission requires:**
1. ✅ All 3 verification layers complete (attendance, parent confirmation, audit)
2. ✅ Credit must be purchased (status = Purchased)
3. ✅ Oracle service address authorized (✅ Done)

Once the credit is purchased, Oracle Submission will work!
