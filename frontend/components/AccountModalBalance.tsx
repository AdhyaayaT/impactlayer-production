'use client'

import { useAccount, useBalance, useReadContract } from 'wagmi'
import { formatEther, formatUnits } from 'viem'

const MOCK_USDC_ADDRESS = process.env.NEXT_PUBLIC_MOCK_USDC_ADDRESS || ''
const USDC_DECIMALS = 6

// ERC20 ABI for balanceOf
const ERC20_ABI = [
  {
    inputs: [{ internalType: 'address', name: 'account', type: 'address' }],
    name: 'balanceOf',
    outputs: [{ internalType: 'uint256', name: '', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
] as const

export default function AccountModalBalance() {
  const { address, isConnected } = useAccount()

  // Fetch ETH balance
  const { data: ethBalance, isLoading: ethLoading } = useBalance({
    address: address,
    enabled: isConnected && !!address,
  })

  // Fetch USDC balance
  const { data: usdcBalance, isLoading: usdcLoading } = useReadContract({
    address: MOCK_USDC_ADDRESS as `0x${string}`,
    abi: ERC20_ABI,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    enabled: isConnected && !!address && !!MOCK_USDC_ADDRESS,
    query: {
      refetchInterval: 5000, // Refetch every 5 seconds
    },
  })

  if (!isConnected || !address) {
    return null
  }

  const formatETH = (value: bigint | undefined) => {
    if (!value) return '0.00'
    const formatted = formatEther(value)
    const num = parseFloat(formatted)
    if (num < 0.01) {
      return num.toFixed(4)
    }
    return num.toFixed(2)
  }

  const formatUSDC = (value: bigint | undefined) => {
    if (!value) return '0.00'
    const formatted = formatUnits(value, USDC_DECIMALS)
    const num = parseFloat(formatted)
    return num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }

  return (
    <div className="px-4 py-3 border-t border-gray-200 bg-gray-50">
      <div className="text-xs font-semibold text-gray-500 mb-2">Balances</div>
      <div className="flex items-center justify-between gap-4">
        {/* ETH Balance */}
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
          <div className="flex flex-col">
            <span className="text-xs text-gray-500">ETH</span>
            <span className="text-sm font-semibold text-gray-900">
              {ethLoading ? '...' : formatETH(ethBalance?.value)}
            </span>
          </div>
        </div>

        {/* USDC Balance */}
        {MOCK_USDC_ADDRESS && (
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            <div className="flex flex-col">
              <span className="text-xs text-gray-500">USDC</span>
              <span className="text-sm font-semibold text-gray-900">
                {usdcLoading ? '...' : formatUSDC(usdcBalance)}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
