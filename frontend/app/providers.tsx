'use client'

import { WagmiProvider } from 'wagmi'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RainbowKitProvider, getDefaultConfig } from '@rainbow-me/rainbowkit'
import { defineChain } from 'viem'
import WalletPersistence from '../components/WalletPersistence'
import '@rainbow-me/rainbowkit/styles.css'
import { useEffect } from 'react'

// Suppress WalletConnect/Reown allowlist warnings for localhost development
if (typeof window !== 'undefined') {
  const originalError = console.error
  console.error = (...args: any[]) => {
    const message = args.join(' ')
    // Filter out WalletConnect/Reown allowlist warnings for localhost
    if (message.includes('not found on Allowlist') || 
        message.includes('update configuration on cloud.reown.com') ||
        message.includes('Origin') && message.includes('localhost')) {
      return // Suppress this specific warning
    }
    originalError.apply(console, args)
  }
}

// Configure Hardhat localhost chain (chainId 31337 - Hardhat default)
const localhost = defineChain({
  id: 31337,
  name: 'Hardhat Local',
  nativeCurrency: {
    decimals: 18,
    name: 'Ether',
    symbol: 'ETH',
  },
  rpcUrls: {
    default: {
      http: ['http://127.0.0.1:8545'],
    },
    public: {
      http: ['http://127.0.0.1:8545'],
    },
  },
  blockExplorers: {
    default: {
      name: 'Local Explorer',
      url: 'http://localhost:8545',
    },
  },
})

const projectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || 
  'a0b1c2d3e4f5a6b7c8d9e0f1a2b3c4d5'

// CRITICAL: Create config as a true singleton at module level
// This MUST be outside the component to persist across route changes
// Explicitly configure storage to use localStorage for persistence
function getWagmiConfig() {
  // Use a persistent key in globalThis
  const CONFIG_KEY = '__IMPACTLAYER_WAGMI_CONFIG'
  
  if (typeof window !== 'undefined' && !(globalThis as any)[CONFIG_KEY]) {
    if (typeof console !== 'undefined' && console.log) {
      console.log('[Providers] Creating new Wagmi config with localStorage storage')
    }
    
    // getDefaultConfig automatically uses localStorage in browser environments
    // Wagmi will auto-reconnect using cached connection state (no MetaMask prompt)
    (globalThis as any)[CONFIG_KEY] = getDefaultConfig({
      appName: 'ImpactLayer',
      projectId: projectId,
      chains: [localhost],
      ssr: true,
      metadata: {
        name: 'ImpactLayer',
        description: 'Transparent, outcome-based financing for social impact',
        url: typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000',
        icons: [],
      },
    })
  } else if (typeof window === 'undefined') {
    // SSR: Return a minimal config without storage
    return getDefaultConfig({
      appName: 'ImpactLayer',
      projectId: projectId,
      chains: [localhost],
      ssr: true,
      metadata: {
        name: 'ImpactLayer',
        description: 'Transparent, outcome-based financing for social impact',
        url: 'http://localhost:3000',
        icons: [],
      },
    })
  } else {
    if (typeof console !== 'undefined' && console.log) {
      console.log('[Providers] Reusing existing Wagmi config')
    }
  }
  
  return (globalThis as any)[CONFIG_KEY] || getDefaultConfig({
    appName: 'ImpactLayer',
    projectId: projectId,
    chains: [localhost],
    ssr: true,
    metadata: {
      name: 'ImpactLayer',
      description: 'Transparent, outcome-based financing for social impact',
      url: typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000',
      icons: [],
    },
  })
}

const wagmiConfig = getWagmiConfig()

// Create QueryClient as a singleton with persistence
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false, // Don't refetch on window focus
      refetchOnReconnect: true,
      retry: 1,
      staleTime: 60 * 1000, // 1 minute
      gcTime: 5 * 60 * 1000, // 5 minutes (formerly cacheTime)
    },
  },
})

export function Providers({ children }: { children: React.ReactNode }) {
  // Config and QueryClient are singletons created at module level
  // They persist across all route changes and page refreshes

  return (
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <RainbowKitProvider 
          initialChain={localhost}
          modalSize="compact"
        >
          <WalletPersistence />
          {children}
        </RainbowKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  )
}
