'use client'

import { useEffect, useRef } from 'react'
import { useAccount, useReconnect, useConnect } from 'wagmi'
import { usePathname } from 'next/navigation'

/**
 * Component to ensure wallet connection persists across page navigations and refreshes
 * Uses aggressive reconnection strategy with multiple fallbacks
 */
export default function WalletPersistence() {
  const { isConnected, address, connector } = useAccount()
  const { reconnect } = useReconnect()
  const { connect, connectors } = useConnect()
  const pathname = usePathname()
  
  // Use refs to track state without causing re-renders
  const reconnectAttemptsRef = useRef(0)
  const lastPathRef = useRef<string | null>(null)
  const isReconnectingRef = useRef(false)
  const timeoutsRef = useRef<NodeJS.Timeout[]>([])

  // Save connection state to localStorage immediately when connected
  useEffect(() => {
    if (typeof window === 'undefined') return

    if (isConnected && address && connector) {
      // Save to multiple keys for redundancy
      localStorage.setItem('wagmi.manual.connected', 'true')
      localStorage.setItem('wagmi.manual.address', address)
      localStorage.setItem('wagmi.manual.connector', connector.id)
      localStorage.setItem('wagmi.manual.timestamp', Date.now().toString())
      
      // Also ensure Wagmi's own storage is set
      if (connector.id === 'injected' || connector.id === 'metaMask') {
        localStorage.setItem('wagmi.recentConnectorId', connector.id)
      }
      
      if (typeof console !== 'undefined' && console.log) {
        console.log('[WalletPersistence] ✅ Saved connection:', { address, connector: connector.id })
      }
      reconnectAttemptsRef.current = 0
      isReconnectingRef.current = false
    }
  }, [isConnected, address, connector])

  // Clear timeouts helper
  const clearAllTimeouts = () => {
    timeoutsRef.current.forEach(timeout => clearTimeout(timeout))
    timeoutsRef.current = []
  }

  // Aggressive reconnection logic
  const attemptReconnect = () => {
    if (isReconnectingRef.current) {
      if (typeof console !== 'undefined' && console.log) {
        console.log('[WalletPersistence] Already reconnecting, skipping...')
      }
      return
    }

    const hasBackup = localStorage.getItem('wagmi.manual.connected') === 'true'
    const savedConnectorId = localStorage.getItem('wagmi.manual.connector') || 
                             localStorage.getItem('wagmi.recentConnectorId')
    const wagmiWallet = localStorage.getItem('wagmi.wallet')

    if (!hasBackup && !savedConnectorId && !wagmiWallet) {
      if (typeof console !== 'undefined' && console.log) {
        console.log('[WalletPersistence] No saved connection found')
      }
      return
    }

    isReconnectingRef.current = true
    reconnectAttemptsRef.current++

    if (typeof console !== 'undefined' && console.log) {
      console.log('[WalletPersistence] 🔄 Attempting reconnect (attempt', reconnectAttemptsRef.current, ')', {
        hasBackup,
        savedConnectorId,
        hasWagmiWallet: !!wagmiWallet,
      })
    }

    // Strategy 1: Use Wagmi's reconnect (most reliable - doesn't prompt MetaMask)
    // reconnect() uses cached connection state and doesn't require user confirmation
    const tryWagmiReconnect = () => {
      try {
        if (typeof console !== 'undefined' && console.log) {
          console.log('[WalletPersistence] Trying Wagmi reconnect()... (no MetaMask prompt)')
        }
        reconnect()
      } catch (err) {
        if (typeof console !== 'undefined' && console.error) {
          console.error('[WalletPersistence] Wagmi reconnect error:', err)
        }
      }
    }

    // Strategy 2: Direct connector connection (ONLY as last resort - this WILL prompt MetaMask)
    // Only use this if reconnect() fails, as it requires user confirmation
    const tryDirectConnect = () => {
      if (savedConnectorId) {
        const savedConnector = connectors.find(c => c.id === savedConnectorId)
        if (savedConnector) {
          if (typeof console !== 'undefined' && console.log) {
            console.log('[WalletPersistence] ⚠️ Fallback: Direct connect (will prompt MetaMask):', savedConnectorId)
          }
          try {
            // This will prompt MetaMask - only use if reconnect() failed
            connect({ connector: savedConnector })
          } catch (err) {
            if (typeof console !== 'undefined' && console.error) {
              console.error('[WalletPersistence] Direct connect error:', err)
            }
          }
        }
      }
    }

    // Try multiple times with delays - PREFER reconnect() (no prompt) over connect() (prompts)
    // Reduced delays for faster navigation
    const delays = [0, 100, 400] // Reduced from 6 to 3 attempts
    
    delays.forEach((delay, index) => {
      const timeout = setTimeout(() => {
        // ALWAYS try reconnect() first - it doesn't prompt MetaMask
        // Only use direct connect() as absolute last resort
        if (index < delays.length - 1) {
          // Use reconnect() for most attempts (no MetaMask prompt)
          tryWagmiReconnect()
        } else {
          // Only on last attempt, try direct connect if reconnect failed
          // But first check if reconnect might have succeeded
          setTimeout(() => {
            if (!isConnected) {
              if (typeof console !== 'undefined' && console.log) {
                console.log('[WalletPersistence] reconnect() failed, trying direct connect (will prompt)...')
              }
              tryDirectConnect()
            }
          }, 300) // Reduced from 500ms
        }
      }, delay)
      timeoutsRef.current.push(timeout)
    })

    // Reset reconnecting flag after all attempts
    const resetTimeout = setTimeout(() => {
      isReconnectingRef.current = false
    }, 2000)
    timeoutsRef.current.push(resetTimeout)
  }

  // Reconnect on mount/refresh - VERY AGGRESSIVE
  useEffect(() => {
    if (typeof window === 'undefined') return

    const checkAndReconnect = () => {
      // Check all possible localStorage keys
      const hasBackup = localStorage.getItem('wagmi.manual.connected') === 'true'
      const savedConnectorId = localStorage.getItem('wagmi.manual.connector') || 
                               localStorage.getItem('wagmi.recentConnectorId')
      const wagmiWallet = localStorage.getItem('wagmi.wallet')
      const savedAddress = localStorage.getItem('wagmi.manual.address')
      
      if (typeof console !== 'undefined' && console.log) {
        console.log('[WalletPersistence] Checking localStorage:', {
          hasBackup,
          savedConnectorId,
          hasWagmiWallet: !!wagmiWallet,
          savedAddress,
          isConnected,
        })
      }
      
      // If we have ANY saved connection data but Wagmi says we're not connected, reconnect
      // IMPORTANT: Use reconnect() directly - it doesn't prompt MetaMask
      if ((hasBackup || savedConnectorId || wagmiWallet) && !isConnected) {
        if (typeof console !== 'undefined' && console.log) {
          console.log('[WalletPersistence] Found saved connection, using reconnect() (no MetaMask prompt)...')
        }
        // Use reconnect() directly - it uses cached connection and doesn't prompt MetaMask
        try {
          reconnect()
        } catch (err) {
          if (typeof console !== 'undefined' && console.error) {
            console.error('[WalletPersistence] reconnect() error:', err)
          }
        }
        return true
      }
      return false
    }

    // Try immediately (0ms)
    const immediateAttempt = checkAndReconnect()
    
    // If immediate attempt didn't work, try a few more times with shorter delays
    // Reduced delays to avoid blocking navigation
    if (!immediateAttempt) {
      const delays = [100, 300, 800] // Reduced from 6 attempts to 3, shorter delays
      delays.forEach((delay) => {
        const timeout = setTimeout(() => {
          if (!isConnected) {
            checkAndReconnect()
          }
        }, delay)
        timeoutsRef.current.push(timeout)
      })
    }

    return () => {
      clearAllTimeouts()
    }
  }, []) // Only on mount

  // Reconnect on route change if disconnected
  useEffect(() => {
    if (typeof window === 'undefined') return
    
    const pathChanged = lastPathRef.current !== null && lastPathRef.current !== pathname
    lastPathRef.current = pathname

    if (pathChanged && !isConnected) {
      if (typeof console !== 'undefined' && console.log) {
        console.log('[WalletPersistence] Route changed, checking for reconnect...')
      }
      const hasBackup = localStorage.getItem('wagmi.manual.connected') === 'true'
      if (hasBackup) {
        // Reset attempts on route change to allow retry
        reconnectAttemptsRef.current = 0
        const timeout = setTimeout(() => {
          attemptReconnect()
        }, 200)
        timeoutsRef.current.push(timeout)
      }
    }
  }, [pathname, isConnected])

  // Reset reconnecting flag when successfully connected
  useEffect(() => {
    if (isConnected) {
      isReconnectingRef.current = false
      reconnectAttemptsRef.current = 0
      clearAllTimeouts()
    }
  }, [isConnected])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearAllTimeouts()
    }
  }, [])

  return null
}
