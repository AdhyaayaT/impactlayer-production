# Debug Wallet Connection Issue

## Quick Debug Steps

1. **Open Browser Console** (F12)
2. **Check localStorage:**
   ```javascript
   // Run this in console:
   Object.keys(localStorage).filter(k => k.includes('wagmi') || k.includes('rainbow'))
   ```
3. **Check if connection data exists:**
   ```javascript
   // Check Wagmi storage
   localStorage.getItem('wagmi.wallet')
   localStorage.getItem('wagmi.connected')
   ```

## If localStorage is empty:

The connection isn't being saved. This could mean:
- Wagmi config isn't properly set up
- Storage isn't working in your browser
- Something is clearing localStorage

## If localStorage has data but still disconnects:

The data is saved but not being restored. This could mean:
- Config is being recreated
- QueryClient is being recreated
- Providers are being remounted

## Manual Fix:

If nothing works, try this workaround - add this to your pages:

```typescript
'use client'
import { useAccount, useReconnect } from 'wagmi'
import { useEffect } from 'react'

export default function YourPage() {
  const { isConnected } = useAccount()
  const { reconnect } = useReconnect()
  
  useEffect(() => {
    if (!isConnected) {
      reconnect()
    }
  }, [isConnected, reconnect])
  
  // rest of your page
}
```

## Nuclear Option:

If persistence still doesn't work, we might need to:
1. Store connection state in a global state manager (Zustand, Redux)
2. Manually save/restore connection on each page
3. Use sessionStorage instead of localStorage
