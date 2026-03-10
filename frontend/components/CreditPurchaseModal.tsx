'use client'

import { useState, useEffect } from 'react'
import { useWriteContract, useWaitForTransactionReceipt, useReadContract, useAccount } from 'wagmi'
import { ImpactCreditUSDCABI, ERC20ABI } from '../lib/contracts'
import { X, ExternalLink, AlertCircle } from 'lucide-react'
import { createPublicClient, http, defineChain } from 'viem'

interface CreditPurchaseModalProps {
  programId: number
  onClose: () => void
}

const IMPACT_CREDIT_ADDRESS = process.env.NEXT_PUBLIC_IMPACT_CREDIT_USDC_ADDRESS
const USDC_ADDRESS = process.env.NEXT_PUBLIC_MOCK_USDC_ADDRESS || process.env.NEXT_PUBLIC_USDC_ADDRESS || ''

export default function CreditPurchaseModal({ programId, onClose }: CreditPurchaseModalProps) {
  const { address } = useAccount()
  const [quantity, setQuantity] = useState(1)
  const [availableCredits, setAvailableCredits] = useState<number[]>([])
  const [error, setError] = useState<string | null>(null)
  const [needsApproval, setNeedsApproval] = useState(false)
  const [usdcBalance, setUsdcBalance] = useState<string>('0')

  // Fetch USDC token address from contract
  const { data: usdcTokenAddress } = useReadContract({
    address: IMPACT_CREDIT_ADDRESS as `0x${string}`,
    abi: ImpactCreditUSDCABI,
    functionName: 'usdcToken',
    query: {
      enabled: !!IMPACT_CREDIT_ADDRESS,
    },
  })

  // Fetch program data to get price
  const { data: program } = useReadContract({
    address: IMPACT_CREDIT_ADDRESS as `0x${string}`,
    abi: ImpactCreditUSDCABI,
    functionName: 'getProgram',
    args: [BigInt(programId)],
    query: {
      enabled: !!IMPACT_CREDIT_ADDRESS,
    },
  })

  // Fetch USDC balance
  const { data: balance } = useReadContract({
    address: (usdcTokenAddress || USDC_ADDRESS) as `0x${string}`,
    abi: ERC20ABI,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    query: {
      enabled: !!address && !!(usdcTokenAddress || USDC_ADDRESS),
    },
  })

  // Check USDC allowance
  const { data: allowance, refetch: refetchAllowance } = useReadContract({
    address: (usdcTokenAddress || USDC_ADDRESS) as `0x${string}`,
    abi: ERC20ABI,
    functionName: 'allowance',
    args: address && IMPACT_CREDIT_ADDRESS ? [address, IMPACT_CREDIT_ADDRESS as `0x${string}`] : undefined,
    query: {
      enabled: !!address && !!IMPACT_CREDIT_ADDRESS && !!(usdcTokenAddress || USDC_ADDRESS),
      refetchInterval: 3000, // Refetch every 3 seconds to catch approval updates
    },
  })

  // Fetch available credits for the program
  const { data: programCredits } = useReadContract({
    address: IMPACT_CREDIT_ADDRESS as `0x${string}`,
    abi: ImpactCreditUSDCABI,
    functionName: 'getProgramCredits',
    args: [BigInt(programId)],
    query: {
      enabled: !!IMPACT_CREDIT_ADDRESS,
    },
  })

  // Track if we just approved (to refetch allowance)
  const [justApproved, setJustApproved] = useState(false)
  const [approvalHash, setApprovalHash] = useState<`0x${string}` | undefined>(undefined)
  
  const { writeContract, data: hash, isPending, error: writeError } = useWriteContract()
  const { isLoading: isConfirming, isSuccess, error: txError } = useWaitForTransactionReceipt({
    hash,
  })
  
  // Track approval transaction separately
  const { isLoading: isApprovalConfirming, isSuccess: isApprovalSuccess } = useWaitForTransactionReceipt({
    hash: approvalHash,
  })

  // Update USDC balance display
  useEffect(() => {
    if (balance) {
      setUsdcBalance((Number(balance) / 1e6).toFixed(2))
    }
  }, [balance])

  // Check if approval is needed
  useEffect(() => {
    if (program && allowance !== undefined) {
      const totalPrice = program.pricePerCredit * BigInt(quantity)
      // Only need approval if allowance is less than what we need
      // Allow some buffer for rounding (1% tolerance)
      const needsApprovalCheck = allowance < totalPrice * BigInt(99) / BigInt(100)
      setNeedsApproval(needsApprovalCheck)
      
      console.log('[CreditPurchaseModal] Approval check:', {
        allowance: allowance.toString(),
        totalPrice: totalPrice.toString(),
        needsApproval: needsApprovalCheck,
        quantity,
      })
    } else if (allowance === undefined && program) {
      // If allowance is undefined but program is loaded, we might need approval
      // But don't set it until we have actual data
      setNeedsApproval(false)
    }
  }, [program, allowance, quantity])

  // Refetch allowance after approval transaction succeeds
  useEffect(() => {
    if (isApprovalSuccess && justApproved) {
      console.log('[CreditPurchaseModal] Approval succeeded, refetching allowance...')
      setTimeout(() => {
        refetchAllowance()
        setJustApproved(false)
        setApprovalHash(undefined)
      }, 2000) // Wait 2 seconds for state to update
    }
  }, [isApprovalSuccess, justApproved, refetchAllowance])

  // Track approval hash when writeContract is called
  useEffect(() => {
    if (hash && justApproved && !approvalHash) {
      setApprovalHash(hash)
    }
  }, [hash, justApproved, approvalHash])

  // Check credit statuses to find available ones (only Issued credits)
  useEffect(() => {
    const fetchAvailableCredits = async () => {
      if (!programCredits || programCredits.length === 0 || !IMPACT_CREDIT_ADDRESS) {
        setAvailableCredits([])
        return
      }

      try {
        const localhost = defineChain({
          id: 31337,
          name: 'Hardhat Local',
          nativeCurrency: { decimals: 18, name: 'Ether', symbol: 'ETH' },
          rpcUrls: { default: { http: ['http://127.0.0.1:8545'] } },
        })
        
        const publicClient = createPublicClient({
          chain: localhost,
          transport: http('http://127.0.0.1:8545'),
        })

        const available: number[] = []
        
        // Check each credit's status (limit to first 50 for performance)
        const creditsToCheck = programCredits.slice(0, 50)
        const statusPromises = creditsToCheck.map(async (tokenId: bigint) => {
          try {
            const creditInfo = await publicClient.readContract({
              address: IMPACT_CREDIT_ADDRESS as `0x${string}`,
              abi: ImpactCreditUSDCABI,
              functionName: 'getCreditInfo',
              args: [tokenId],
            })
            // Status 0 = Issued (available for purchase)
            if (Number(creditInfo.status) === 0) {
              return Number(tokenId)
            }
            return null
          } catch (error) {
            console.warn(`[CreditPurchaseModal] Error checking token ${tokenId}:`, error)
            return null
          }
        })

        const results = await Promise.all(statusPromises)
        const filtered = results.filter((id): id is number => id !== null)
        
        // Take only the requested quantity
        setAvailableCredits(filtered.slice(0, quantity))
      } catch (error) {
        console.error('[CreditPurchaseModal] Error fetching available credits:', error)
        // Fallback: use first N credits (old behavior)
        const available = programCredits.slice(0, Math.min(quantity, programCredits.length))
        setAvailableCredits(available.map((id: bigint) => Number(id)))
      }
    }

    fetchAvailableCredits()
  }, [programCredits, quantity])

  const handleApprove = async () => {
    if (!usdcTokenAddress && !USDC_ADDRESS) {
      setError('USDC address not configured')
      return
    }

    if (!program) {
      setError('Program data not loaded')
      return
    }

    const usdcAddress = (usdcTokenAddress || USDC_ADDRESS) as `0x${string}`
    
    // Approve a very large amount (max uint256) so user doesn't need to approve again
    // This is a common pattern in DeFi - approve once, use many times
    // Max uint256 = 2^256 - 1, but we'll use a practical large number
    // For USDC (6 decimals), 1 billion USDC = 1e15 in raw units
    const maxApproval = BigInt('115792089237316195423570985008687907853269984665640564039457584007913129639935') // Max uint256
    // Or use a practical large amount: 1 billion USDC
    const practicalMax = BigInt('1000000000000000') // 1 billion USDC in 6 decimals
    
    console.log('[CreditPurchaseModal] Approving USDC:', {
      usdcAddress,
      contractAddress: IMPACT_CREDIT_ADDRESS,
      approvalAmount: practicalMax.toString(),
    })

    setJustApproved(true)
    try {
      writeContract({
        address: usdcAddress,
        abi: ERC20ABI,
        functionName: 'approve',
        args: [IMPACT_CREDIT_ADDRESS as `0x${string}`, practicalMax],
      })
      // Note: writeContract returns a hash, but we need to track it via the hash state
      // The hash will be set by wagmi's useWriteContract hook
    } catch (error: any) {
      setError(error.message || 'Approval failed')
      console.error('Approval error:', error)
      setJustApproved(false)
      setApprovalHash(undefined)
    }
  }
  
  // Track approval hash when writeContract is called
  useEffect(() => {
    if (hash && justApproved) {
      setApprovalHash(hash)
    }
  }, [hash, justApproved])

  const handlePurchase = async () => {
    if (!IMPACT_CREDIT_ADDRESS) {
      setError('Contract address not configured. Please set NEXT_PUBLIC_IMPACT_CREDIT_ADDRESS')
      return
    }

    if (!program) {
      setError('Program data not loaded')
      return
    }

    if (availableCredits.length === 0) {
      setError('No available credits for this program')
      return
    }

    if (quantity > availableCredits.length) {
      setError(`Only ${availableCredits.length} credits available`)
      return
    }

    // Check USDC balance
    if (balance && program.pricePerCredit * BigInt(quantity) > balance) {
      setError('Insufficient USDC balance')
      return
    }

    setError(null)

    try {
      // Use batch purchase for multiple credits, single purchase for one credit
      if (quantity === 1) {
        // Single credit purchase
        writeContract({
          address: IMPACT_CREDIT_ADDRESS as `0x${string}`,
          abi: ImpactCreditUSDCABI,
          functionName: 'purchaseCredit',
          args: [BigInt(availableCredits[0])],
          // No value field - USDC is ERC20, not native token
        })
      } else {
        // Batch purchase multiple credits
        const tokenIdsToPurchase = availableCredits.slice(0, quantity).map(id => BigInt(id))
        writeContract({
          address: IMPACT_CREDIT_ADDRESS as `0x${string}`,
          abi: ImpactCreditUSDCABI,
          functionName: 'batchPurchaseCredits',
          args: [tokenIdsToPurchase],
          // No value field - USDC is ERC20, not native token
        })
      }
    } catch (error: any) {
      setError(error.message || 'Purchase failed')
      console.error('Purchase error:', error)
    }
  }

  // Calculate price display (USDC uses 6 decimals)
  const pricePerCredit = program?.pricePerCredit 
    ? Number(program.pricePerCredit) / 1e6 // USDC has 6 decimals
    : 30 // Fallback
  const totalPrice = pricePerCredit * quantity
  const totalPriceUSDC = program?.pricePerCredit 
    ? program.pricePerCredit * BigInt(quantity)
    : BigInt(0)

  // Display error from writeContract or transaction
  useEffect(() => {
    if (writeError) {
      setError(writeError.message || 'Transaction failed')
    }
    if (txError) {
      setError(txError.message || 'Transaction failed')
    }
  }, [writeError, txError])

  // Debug info
  useEffect(() => {
    console.log('[CreditPurchaseModal] Debug:', {
      programId,
      IMPACT_CREDIT_ADDRESS,
      program: program ? 'loaded' : 'loading',
      programCredits: programCredits?.length || 0,
      availableCredits: availableCredits.length,
      needsApproval,
      balance: balance?.toString(),
      allowance: allowance?.toString(),
      isPending,
      isConfirming,
    })
  }, [programId, program, programCredits, availableCredits, needsApproval, balance, allowance, isPending, isConfirming])

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="flex justify-between items-center p-6 border-b">
          <h2 className="text-xl font-semibold">Purchase Impact Credits</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="p-6">
          {!IMPACT_CREDIT_ADDRESS && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-800 text-sm font-medium">Contract address not configured</p>
              <p className="text-red-700 text-xs mt-1">Please set NEXT_PUBLIC_IMPACT_CREDIT_USDC_ADDRESS</p>
            </div>
          )}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Quantity
            </label>
            <input
              type="number"
              min="1"
              value={quantity}
              onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <div className="mb-4">
            <p className="text-sm text-gray-600">
              Price per credit: ${pricePerCredit.toFixed(2)} USDC
            </p>
            <p className="text-lg font-semibold mt-2">
              Total: ${totalPrice.toFixed(2)} USDC
            </p>
            {balance && (
              <p className="text-xs text-gray-500 mt-1">
                Your USDC balance: ${usdcBalance}
              </p>
            )}
            {availableCredits.length > 0 && (
              <p className="text-xs text-gray-500 mt-1">
                {availableCredits.length} credits available (Token IDs: {availableCredits.slice(0, 5).join(', ')}{availableCredits.length > 5 ? '...' : ''})
              </p>
            )}
            {availableCredits.length === 0 && programCredits && programCredits.length > 0 && (
              <p className="text-xs text-yellow-600 mt-1">
                ⚠️ No available credits found. All credits may be purchased or verified.
              </p>
            )}
            {needsApproval && (
              <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-800">
                ⚠️ You need to approve USDC spending first
              </div>
            )}
          </div>

          {error && (
            <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-start gap-2">
                <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                <div>
                  <p className="text-red-800 font-medium">Error</p>
                  <p className="text-red-700 text-sm">{error}</p>
                </div>
              </div>
            </div>
          )}

          {isSuccess && (
            <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-green-800 font-medium mb-2">Purchase successful!</p>
              {hash && (
                <a
                  href={`https://sepolia.etherscan.io/tx/${hash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-green-700 text-sm flex items-center gap-1 hover:underline"
                >
                  View transaction <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          )}

          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            {needsApproval ? (
              <button
                onClick={handleApprove}
                disabled={isPending || isConfirming || isApprovalConfirming}
                className="flex-1 px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isPending || isApprovalConfirming ? 'Approving...' : 'Approve USDC'}
              </button>
            ) : (
              <button
                onClick={handlePurchase}
                disabled={isPending || isConfirming || !program || availableCredits.length === 0 || !IMPACT_CREDIT_ADDRESS}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isPending || isConfirming 
                  ? 'Processing...' 
                  : !IMPACT_CREDIT_ADDRESS
                  ? 'Contract Not Configured'
                  : !program 
                  ? 'Loading Program...'
                  : availableCredits.length === 0
                  ? 'No Credits Available'
                  : 'Purchase with USDC'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
