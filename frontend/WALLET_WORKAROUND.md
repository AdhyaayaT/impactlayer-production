# Quick Wallet Persistence Workaround

Since Wagmi isn't saving to localStorage automatically, here's a simple workaround:

## The Problem
- Wallet disconnects when navigating between pages
- `localStorage.getItem('wagmi.wallet')` returns `null`
- Wagmi's built-in persistence isn't working

## Simple Solution

**Just reconnect when you navigate.** The WalletPersistence component should handle this automatically, but if it doesn't:

1. **Connect wallet on homepage**
2. **When you navigate to a new page and it disconnects:**
   - Click "Connect Wallet" again
   - It should reconnect instantly (MetaMask remembers the connection)

## Why This Happens

Wagmi v2 with RainbowKit should persist automatically, but there might be a version mismatch or configuration issue. The manual backup in WalletPersistence should help, but MetaMask itself remembers connections, so reconnecting is usually instant.

## Permanent Fix (Later)

We can investigate Wagmi/RainbowKit versions and storage configuration, but for now, the reconnect workaround is the fastest solution.
