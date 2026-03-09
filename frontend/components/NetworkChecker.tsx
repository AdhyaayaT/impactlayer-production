'use client'

import { useAccount, useChainId, useSwitchChain } from 'wagmi'
import { useState } from 'react'
import { AlertCircle } from 'lucide-react'

const EXPECTED_CHAIN_ID = 31337 // Hardhat localhost (default)

export default function NetworkChecker() {
  const { isConnected } = useAccount()
  const chainId = useChainId()
  const { switchChain, isPending, error } = useSwitchChain()
  const [switchError, setSwitchError] = useState<string | null>(null)

  // Don't show anything if wallet is not connected
  if (!isConnected) {
    return null
  }

  // Show warning if on wrong network
  if (chainId !== EXPECTED_CHAIN_ID) {
    const handleSwitch = async () => {
      setSwitchError(null)
      try {
        await switchChain({ chainId: EXPECTED_CHAIN_ID })
      } catch (err: any) {
        // If network is not added, MetaMask will prompt to add it
        // The error might indicate the network needs to be added first
        setSwitchError(err?.message || 'Failed to switch network. Please add Hardhat Local network in MetaMask.')
      }
    }

    return (
      <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4 mb-4">
        <div className="flex items-start">
          <AlertCircle className="h-5 w-5 text-yellow-600 flex-shrink-0 mt-0.5" />
          <div className="ml-3 flex-1">
            <h3 className="text-sm font-medium text-yellow-800">
              Wrong Network Detected
            </h3>
            <div className="mt-2 text-sm text-yellow-700">
              <p>
                Please switch to <strong>Hardhat Local</strong> (Chain ID: {EXPECTED_CHAIN_ID}) to use this application.
              </p>
              {switchError && (
                <p className="mt-2 text-xs text-yellow-600 italic">
                  {switchError}
                </p>
              )}
              <button
                onClick={handleSwitch}
                disabled={isPending}
                className="mt-3 px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
              >
                {isPending ? 'Switching...' : 'Switch Network'}
              </button>
              <p className="mt-2 text-xs text-yellow-600">
                💡 If switching fails, click the network dropdown in MetaMask and add "Hardhat Local" manually.
              </p>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return null
}
