'use client'

import { useAccount, useReadContract, useReadContracts } from 'wagmi'
import { useState, useEffect } from 'react'
import { ImpactCreditUSDCABI } from '../../lib/contracts'
import { CheckCircle, XCircle, Clock, DollarSign, MapPin, ExternalLink } from 'lucide-react'
import Link from 'next/link'
import { createPublicClient, http, defineChain } from 'viem'

const IMPACT_CREDIT_ADDRESS = process.env.NEXT_PUBLIC_IMPACT_CREDIT_USDC_ADDRESS || ''
const USDC_DECIMALS = 6

// Define localhost chain for public client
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
  },
})

// Credit status enum from contract
enum CreditStatus {
  Issued = 0,
  Purchased = 1,
  Verified = 2,
  Failed = 3,
}

const statusLabels = {
  [CreditStatus.Issued]: 'Issued',
  [CreditStatus.Purchased]: 'Purchased',
  [CreditStatus.Verified]: 'Verified',
  [CreditStatus.Failed]: 'Failed',
}

const statusColors = {
  [CreditStatus.Issued]: 'bg-gray-100 text-gray-800',
  [CreditStatus.Purchased]: 'bg-blue-100 text-blue-800',
  [CreditStatus.Verified]: 'bg-green-100 text-green-800',
  [CreditStatus.Failed]: 'bg-red-100 text-red-800',
}

const statusIcons = {
  [CreditStatus.Issued]: Clock,
  [CreditStatus.Purchased]: Clock,
  [CreditStatus.Verified]: CheckCircle,
  [CreditStatus.Failed]: XCircle,
}

export default function MyCreditsPage() {
  const { address, isConnected } = useAccount()
  const [ownedTokens, setOwnedTokens] = useState<number[]>([])
  const [creditsData, setCreditsData] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // For PoC, we'll need to track tokens differently
  // In production, you'd use events or an indexer to get all tokens owned by an address
  // Reduced range for better performance - check 0-100 tokens (can be increased if needed)
  const MAX_TOKEN_CHECK = 100

  // Check which tokens are owned by the user
  useEffect(() => {
    if (!isConnected || !address || !IMPACT_CREDIT_ADDRESS) {
      setIsLoading(false)
      return
    }

    const checkOwnership = async () => {
      setIsLoading(true)
      const tokens: number[] = []
      
      try {
        const publicClient = createPublicClient({
          chain: localhost,
          transport: http('http://127.0.0.1:8545'),
        })

        const userAddress = address.toLowerCase()
        
        // Check token IDs in parallel batches for better performance
        // Batch size: check 10 tokens at a time in parallel
        const BATCH_SIZE = 10
        const batches = Math.ceil(MAX_TOKEN_CHECK / BATCH_SIZE)
        
        for (let batch = 0; batch < batches; batch++) {
          const batchStart = batch * BATCH_SIZE
          const batchEnd = Math.min(batchStart + BATCH_SIZE, MAX_TOKEN_CHECK)
          
          // Create promises for this batch
          const batchPromises = []
          for (let i = batchStart; i < batchEnd; i++) {
            batchPromises.push(
              publicClient.readContract({
                address: IMPACT_CREDIT_ADDRESS as `0x${string}`,
                abi: ImpactCreditUSDCABI,
                functionName: 'getCreditInfo',
                args: [BigInt(i)],
              }).then((creditInfo) => ({ tokenId: i, creditInfo }))
                .catch(() => ({ tokenId: i, creditInfo: null }))
            )
          }
          
          // Wait for batch to complete
          const batchResults = await Promise.all(batchPromises)
          
          // Process results
          for (const { tokenId, creditInfo } of batchResults) {
            if (creditInfo && creditInfo.purchaser) {
              const purchaser = (creditInfo.purchaser as string).toLowerCase()
              const status = Number(creditInfo.status)
              
              // Include if purchaser matches and status is Purchased, Verified, or Failed
              if (purchaser === userAddress && status >= CreditStatus.Purchased) {
                tokens.push(tokenId)
              }
            }
          }
          
          // Early exit: if we found tokens and this batch had no matches, we might be done
          // But continue checking to be thorough
        }
        
        setOwnedTokens(tokens)
        setIsLoading(false)
      } catch (error) {
        console.error('[MyCredits] Error checking ownership:', error)
        setOwnedTokens([])
        setIsLoading(false)
      }
    }

    checkOwnership()
  }, [isConnected, address])

  // Fetch credit info for owned tokens
  const creditContracts = ownedTokens.map((tokenId) => ({
    address: IMPACT_CREDIT_ADDRESS as `0x${string}`,
    abi: ImpactCreditUSDCABI,
    functionName: 'getCreditInfo' as const,
    args: [BigInt(tokenId)],
  }))

  const { data: creditsInfo } = useReadContracts({
    contracts: creditContracts,
    query: {
      enabled: ownedTokens.length > 0 && isConnected,
    },
  })

  useEffect(() => {
    if (creditsInfo) {
      const processed = creditsInfo
        .map((result, index) => {
          if (result.status === 'success' && result.result) {
            const credit = result.result as any
            return {
              tokenId: ownedTokens[index],
              ...credit,
            }
          }
          return null
        })
        .filter(Boolean)
      setCreditsData(processed)
    }
  }, [creditsInfo, ownedTokens])

  if (!isConnected) {
    return (
      <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <h1 className="text-3xl font-bold text-gray-900 mb-4">My Credits</h1>
            <p className="text-gray-600 mb-6">Please connect your wallet to view your impact credits</p>
            <Link
              href="/"
              className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Go to Homepage
            </Link>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">My Impact Credits</h1>
          <p className="text-gray-600">View and track your purchased impact credits</p>
        </div>

        {isLoading ? (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <Clock className="h-12 w-12 text-gray-400 mx-auto mb-4 animate-spin" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">Loading Your Credits...</h2>
            <p className="text-gray-600">Scanning for your purchased impact credits</p>
          </div>
        ) : creditsData.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <Clock className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">No Credits Found</h2>
            <p className="text-gray-600 mb-6">
              You haven't purchased any impact credits yet. Browse programs to get started.
            </p>
            <Link
              href="/"
              className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Browse Programs
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {creditsData.map((credit: any) => {
              const StatusIcon = statusIcons[credit.status as CreditStatus] || Clock
              const statusLabel = statusLabels[credit.status as CreditStatus] || 'Unknown'
              const statusColor = statusColors[credit.status as CreditStatus] || 'bg-gray-100 text-gray-800'
              const price = Number(credit.price) / (10 ** USDC_DECIMALS)

              return (
                <div key={credit.tokenId} className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
                  <div className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900">
                          Credit #{credit.tokenId}
                        </h3>
                        <p className="text-sm text-gray-600 mt-1">{credit.programName}</p>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${statusColor}`}>
                        {statusLabel}
                      </span>
                    </div>

                    <div className="space-y-3 mb-4">
                      <div className="flex items-center text-sm text-gray-600">
                        <MapPin className="h-4 w-4 mr-2" />
                        {credit.location}
                      </div>
                      <div className="flex items-center text-sm text-gray-600">
                        <DollarSign className="h-4 w-4 mr-2" />
                        {price.toFixed(2)} USDC
                      </div>
                      {credit.purchaseTime > 0 && (
                        <div className="text-xs text-gray-500">
                          Purchased: {new Date(Number(credit.purchaseTime) * 1000).toLocaleDateString()}
                        </div>
                      )}
                      {credit.verified && credit.verificationTime > 0 && (
                        <div className="text-xs text-green-600 font-medium">
                          ✓ Verified: {new Date(Number(credit.verificationTime) * 1000).toLocaleDateString()}
                        </div>
                      )}
                    </div>

                    <div className="flex gap-2">
                      <Link
                        href={`/programs/${credit.programId}`}
                        className="flex-1 px-4 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-center"
                      >
                        View Program
                      </Link>
                      <Link
                        href={`/verification?tokenId=${credit.tokenId}`}
                        className="flex-1 px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-center"
                      >
                        Check Status
                      </Link>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Summary Stats */}
        {creditsData.length > 0 && (
          <div className="mt-8 bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4">Summary</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <p className="text-sm text-gray-600">Total Credits</p>
                <p className="text-2xl font-bold">{creditsData.length}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Verified</p>
                <p className="text-2xl font-bold text-green-600">
                  {creditsData.filter((c: any) => c.status === CreditStatus.Verified).length}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Pending</p>
                <p className="text-2xl font-bold text-blue-600">
                  {creditsData.filter((c: any) => c.status === CreditStatus.Purchased).length}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Total Invested</p>
                <p className="text-2xl font-bold">
                  ${creditsData.reduce((sum: number, c: any) => sum + (Number(c.price) / (10 ** USDC_DECIMALS)), 0).toFixed(2)} USDC
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
