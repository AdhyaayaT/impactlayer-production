# Wallet Connection Persistence Fix

## Problem
Wallet connection was being lost when navigating between pages (e.g., from `/` to `/admin/roles`).

## Root Cause
1. **Config was being recreated** - Even though it was outside the component, storage wasn't properly configured
2. **QueryClient was in useState** - This could cause issues with persistence
3. **Storage not explicitly set** - Wagmi needs explicit localStorage configuration

## Solution Applied

### 1. Explicit Storage Configuration
```typescript
const storage = typeof window !== 'undefined' 
  ? createStorage({ storage: window.localStorage })
  : undefined
```

### 2. Config Created at Module Level
- Config is created once when the module loads
- Storage is explicitly passed to `getDefaultConfig`
- This ensures the same config instance is used across all renders

### 3. QueryClient as Singleton
- Moved QueryClient outside component
- Created once at module level
- Prevents recreation on navigation

## Testing

1. **Connect wallet** on homepage
2. **Navigate to** `/admin/roles`
3. **Check** - Wallet should still be connected
4. **Navigate to** `/programs/manage`
5. **Check** - Wallet should still be connected

## If Still Not Working

1. **Clear browser cache and localStorage:**
   ```javascript
   // In browser console:
   localStorage.clear()
   // Then refresh page
   ```

2. **Check browser console** for errors

3. **Verify MetaMask is unlocked** and on correct network

4. **Try disconnecting and reconnecting** wallet once

## Additional Notes

- Wagmi v2 uses localStorage by default, but explicit configuration ensures it works
- The `ssr: true` option is important for Next.js
- Storage is only created on client-side (browser), not during SSR
