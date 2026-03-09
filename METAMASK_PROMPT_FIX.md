# MetaMask Prompt Fix - No More "Opening MetaMask" Every Time

## Problem

MetaMask was prompting for confirmation **every single time** you tried to connect, even on the first attempt. This is annoying and unnecessary.

## Root Cause

The code was using `connect({ connector })` which **always prompts MetaMask** for user confirmation, even if the wallet was previously connected.

## Solution

### 1. Use `reconnect()` Instead of `connect()`

**Key Difference:**
- `connect()` - **Always prompts MetaMask** (new connection request)
- `reconnect()` - **Uses cached connection** (no prompt if already connected)

### 2. Enable Auto-Reconnect in Wagmi Config

Added `reconnectOnMount: true` to Wagmi config so it automatically reconnects on page load without prompting.

### 3. Updated Reconnection Strategy

**Before:**
```typescript
// This ALWAYS prompts MetaMask
connect({ connector: savedConnector })
```

**After:**
```typescript
// This uses cached connection - NO PROMPT
reconnect()
```

## Changes Made

### `frontend/app/providers.tsx`
- Added `reconnectOnMount: true` to Wagmi config
- This enables automatic reconnection on mount without user interaction

### `frontend/components/WalletPersistence.tsx`
- Changed reconnection logic to prefer `reconnect()` over `connect()`
- Only uses `connect()` as absolute last resort (and warns it will prompt)
- Direct reconnection on mount uses `reconnect()` directly

## How It Works Now

### First Time Connection:
1. User clicks "Connect Wallet"
2. MetaMask prompts for confirmation ✅ (expected - first time)
3. User approves
4. Connection saved to localStorage

### Subsequent Connections (Refresh/Revisit):
1. Page loads
2. `reconnectOnMount: true` triggers automatic reconnection
3. `reconnect()` uses cached connection state
4. **NO MetaMask prompt** ✅ (uses cached connection)
5. Wallet connects silently in background

### If Reconnection Fails:
1. Falls back to `connect()` only as last resort
2. This will prompt MetaMask (but only if reconnect failed)

## Expected Behavior

✅ **First connection**: MetaMask prompt (expected)
✅ **Page refresh**: No prompt - auto-reconnects silently
✅ **Route change**: No prompt - stays connected
✅ **Browser restart**: No prompt - reconnects from localStorage

## Testing

1. **First Connection:**
   - Click "Connect Wallet"
   - MetaMask should prompt ✅
   - Approve connection
   - Should connect successfully

2. **Refresh Page:**
   - Refresh browser (F5)
   - Should reconnect automatically
   - **NO MetaMask prompt** ✅
   - Wallet should be connected

3. **Navigate Between Pages:**
   - Go to `/programs/manage`
   - Go to `/my-credits`
   - Wallet should stay connected
   - **NO MetaMask prompt** ✅

## Debugging

If MetaMask still prompts every time:

1. **Check localStorage:**
   ```javascript
   // In browser console
   localStorage.getItem('wagmi.recentConnectorId')
   localStorage.getItem('wagmi.wallet')
   ```

2. **Check console logs:**
   - Should see: `[WalletPersistence] Found saved connection, using reconnect() (no MetaMask prompt)...`
   - Should NOT see: `[WalletPersistence] ⚠️ Fallback: Direct connect (will prompt MetaMask)`

3. **Verify reconnectOnMount:**
   - Check Wagmi config has `reconnectOnMount: true`
   - This enables automatic reconnection

## Summary

**Before:** MetaMask prompted every single time (annoying!)
**After:** MetaMask only prompts on first connection, then auto-reconnects silently ✅

The wallet now:
- ✅ Remembers your connection
- ✅ Auto-reconnects on refresh
- ✅ No MetaMask prompts after first connection
- ✅ Much better user experience!
