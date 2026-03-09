'use client'

import { useReadContract, useReadContracts } from 'wagmi'
import { ImpactCreditUSDCABI } from '../lib/contracts'
import { TrendingUp, Users, DollarSign, CheckCircle } from 'lucide-react'
import { useState, useEffect } from 'react'
import { createPublicClient, http, defineChain } from 'viem'

const IMPACT_CREDIT_ADDRESS = process.env.NEXT_PUBLIC_IMPACT_CREDIT_USDC_ADDRESS || ''
const USDC_DECIMALS = 6

// Define localhost chain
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

export default function DashboardStats() {
  const [totalCreditsIssued, setTotalCreditsIssued] = useState<number>(0)
  const [totalCreditsVerified, setTotalCreditsVerified] = useState<number>(0)
  const [isLoading, setIsLoading] = useState(true)

  // Fetch escrow balance
  const { data: escrowBalance } = useReadContract({
    address: IMPACT_CREDIT_ADDRESS as `0x${string}`,
    abi: ImpactCreditUSDCABI,
    functionName: 'getEscrowBalance',
    enabled: !!IMPACT_CREDIT_ADDRESS,
  })

  // Fetch all programs and calculate stats
  useEffect(() => {
    const fetchStats = async () => {
      if (!IMPACT_CREDIT_ADDRESS) {
        setIsLoading(false)
        return
      }

      try {
        setIsLoading(true)
        const publicClient = createPublicClient({
          chain: localhost,
          transport: http('http://127.0.0.1:8545'),
        })

        // Get program count
        const programCount = await publicClient.readContract({
          address: IMPACT_CREDIT_ADDRESS as `0x${string}`,
          abi: ImpactCreditUSDCABI,
          functionName: 'getProgramCount',
        })

        const count = Number(programCount)
        if (count === 0) {
          setTotalCreditsIssued(0)
          setTotalCreditsVerified(0)
          setIsLoading(false)
          return
        }

        // Fetch all programs in parallel
        const programPromises = []
        for (let i = 0; i < count; i++) {
          programPromises.push(
            publicClient.readContract({
              address: IMPACT_CREDIT_ADDRESS as `0x${string}`,
              abi: ImpactCreditUSDCABI,
              functionName: 'getProgram',
              args: [BigInt(i)],
            }).catch((err) => {
              console.warn(`[DashboardStats] Error fetching program ${i}:`, err)
              return null
            })
          )
        }

        const programResults = await Promise.all(programPromises)

        // Calculate totals
        let totalIssued = 0
        let totalVerified = 0

        for (const program of programResults) {
          if (program && program.name && program.name.length > 0) {
            totalIssued += Number(program.creditsIssued || 0)
            totalVerified += Number(program.creditsVerified || 0)
          }
        }

        setTotalCreditsIssued(totalIssued)
        setTotalCreditsVerified(totalVerified)
      } catch (error) {
        console.error('[DashboardStats] Error fetching stats:', error)
        setTotalCreditsIssued(0)
        setTotalCreditsVerified(0)
      } finally {
        setIsLoading(false)
      }
    }

    fetchStats()
    
    // Refresh every 10 seconds
    const interval = setInterval(fetchStats, 10000)
    return () => clearInterval(interval)
  }, [IMPACT_CREDIT_ADDRESS])

  // Format numbers with commas
  const formatNumber = (num: number) => {
    return num.toLocaleString('en-US')
  }

  // Format USDC amount
  const formatUSDC = (amount: bigint | undefined) => {
    if (!amount) return '$0.00'
    return `$${(Number(amount) / (10 ** USDC_DECIMALS)).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USDC`
  }

  const stats = [
    {
      name: 'Total Credits Issued',
      value: isLoading ? '...' : formatNumber(totalCreditsIssued),
      icon: Users,
      change: '', // Can add percentage change later
      changeType: 'positive' as const,
    },
    {
      name: 'Credits Verified',
      value: isLoading ? '...' : formatNumber(totalCreditsVerified),
      icon: CheckCircle,
      change: '', // Can add percentage change later
      changeType: 'positive' as const,
    },
    {
      name: 'Funds Escrowed',
      value: formatUSDC(escrowBalance),
      icon: DollarSign,
      change: '', // Can add percentage change later
      changeType: 'positive' as const,
    },
    {
      name: 'Children Supported',
      value: isLoading ? '...' : formatNumber(totalCreditsVerified), // Same as verified credits
      icon: TrendingUp,
      change: '', // Can add percentage change later
      changeType: 'positive' as const,
    },
  ]

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat) => (
        <div
          key={stat.name}
          className="bg-white overflow-hidden shadow rounded-lg"
        >
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <stat.icon className="h-6 w-6 text-gray-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    {stat.name}
                  </dt>
                  <dd className="flex items-baseline">
                    <div className="text-2xl font-semibold text-gray-900">
                      {stat.value}
                    </div>
                    {stat.change && (
                      <div
                        className={`ml-2 flex items-baseline text-sm font-semibold ${
                          stat.changeType === 'positive'
                            ? 'text-green-600'
                            : 'text-red-600'
                        }`}
                      >
                        {stat.change}
                      </div>
                    )}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
