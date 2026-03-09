# Fix: Credit Not Found Error

## Issue

The verification dashboard shows "Credit Not Found" for token ID 0, even though the credit exists on-chain.

## Root Cause

The `getCreditInfo` ABI in the frontend had `studentId` as `bytes32`, but the actual contract uses `string`. This ABI mismatch caused the contract call to fail silently, making the frontend think the credit doesn't exist.

## Fix Applied

Updated `frontend/lib/contracts.ts`:
- Changed `studentId` type from `bytes32` to `string` in the `getCreditInfo` ABI

## Verification

Credit 0 exists on-chain:
- **Status**: Purchased (1)
- **Program**: Rural Education Continuity Program
- **Price**: 30 USDC
- **Student ID**: PROG-0-STU-001

## Next Steps

1. **Refresh the browser** (hard refresh: Ctrl+Shift+R or Cmd+Shift+R)
2. **Enter token ID 0** in the verification dashboard
3. The credit should now be found and displayed correctly

## If Still Not Working

Check browser console for errors:
- Open DevTools (F12)
- Check Console tab for any contract call errors
- Check Network tab to see if the contract call is being made

The fix is applied - refresh your browser to see the changes.
