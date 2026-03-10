'use client'

import { ConnectButton } from '@rainbow-me/rainbowkit'
import { useAccount, useReadContract, useWriteContract } from 'wagmi'
import { useState, useEffect } from 'react'
import { ImpactCreditUSDCABI } from '../lib/contracts'
import ProgramCard from '../components/ProgramCard'
import DashboardStats from '../components/DashboardStats'
import CreditPurchaseModal from '../components/CreditPurchaseModal'
import ProgramDetailModal from '../components/ProgramDetailModal'
import NetworkChecker from '../components/NetworkChecker'
import Link from 'next/link'
import { defineChain } from 'viem'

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

const IMPACT_CREDIT_ADDRESS = process.env.NEXT_PUBLIC_IMPACT_CREDIT_USDC_ADDRESS || ''
const USDC_DECIMALS = 6

export default function Home() {
  const { address, isConnected } = useAccount()
  const [selectedProgram, setSelectedProgram] = useState<number | null>(null)
  const [viewDetailsProgram, setViewDetailsProgram] = useState<any | null>(null)
  const [programs, setPrograms] = useState<any[]>([])

  // Fetch all programs from the contract
  useEffect(() => {
    const fetchPrograms = async () => {
      if (!IMPACT_CREDIT_ADDRESS) {
        setPrograms([])
        return
      }

      try {
        const { createPublicClient, http } = await import('viem')
        const publicClient = createPublicClient({
          chain: localhost,
          transport: http('http://127.0.0.1:8545'),
        })

        console.log('[Dashboard] Fetching program count...')
        
        // First, get the total number of programs
        const programCount = await publicClient.readContract({
          address: IMPACT_CREDIT_ADDRESS as `0x${string}`,
          abi: ImpactCreditUSDCABI,
          functionName: 'getProgramCount',
        })
        
        const count = Number(programCount)
        console.log(`[Dashboard] Found ${count} programs, fetching details...`)
        
        const foundPrograms: any[] = []
        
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
              console.warn(`[Dashboard] Error fetching program ${i}:`, err)
              return null
            })
          )
        }
        
        const programResults = await Promise.all(programPromises)
        
        // Filter and format valid programs
        for (const program of programResults) {
          if (program && program.name && program.name.length > 0 && program.active) {
            foundPrograms.push({
              id: Number(program.id),
              name: program.name,
              description: program.description,
              location: program.location,
              pricePerCredit: (Number(program.pricePerCredit) / (10 ** USDC_DECIMALS)).toFixed(2),
              creditsIssued: Number(program.creditsIssued),
              creditsPurchased: Number(program.creditsPurchased),
              creditsVerified: Number(program.creditsVerified),
            })
          }
        }

        console.log(`[Dashboard] ✅ Found ${foundPrograms.length} programs`)
        setPrograms(foundPrograms)
      } catch (error) {
        console.error('[Dashboard] Error fetching programs:', error)
        setPrograms([])
      }
    }

    fetchPrograms()
  }, [IMPACT_CREDIT_ADDRESS])

  return (
    <div className="bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Network Checker */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <NetworkChecker />
      </div>

      {/* Dashboard Stats */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <DashboardStats />
      </div>

      {/* Programs Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-20">
        <div className="mb-6">
          <h2 className="text-3xl font-bold text-gray-900 mb-2">Available Programs</h2>
          <p className="text-gray-600">Browse verified programs and purchase impact credits</p>
        </div>

        {programs.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <p className="text-gray-600 mb-4">No programs available yet.</p>
            {isConnected && (
              <Link
                href="/programs/manage"
                className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Create Your First Program
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {programs.map((program) => (
              <ProgramCard
                key={program.id}
                programId={program.id}
                name={program.name}
                description={program.description}
                location={program.location}
                pricePerCredit={program.pricePerCredit}
                creditsIssued={program.creditsIssued}
                creditsPurchased={program.creditsPurchased}
                creditsVerified={program.creditsVerified}
                onPurchase={() => {
                  if (!isConnected) {
                    alert('Please connect your wallet to purchase credits')
                    return
                  }
                  setSelectedProgram(program.id)
                }}
                onViewDetails={() => setViewDetailsProgram(program)}
              />
            ))}
          </div>
        )}
        
        {!isConnected && (
          <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4 text-center">
            <p className="text-blue-800 text-sm">
              💡 Connect your wallet to purchase impact credits and track your contributions
            </p>
          </div>
        )}
      </div>

      {/* Purchase Modal */}
      {selectedProgram !== null && (
        <CreditPurchaseModal
          programId={selectedProgram}
          onClose={() => setSelectedProgram(null)}
        />
      )}

      {/* Program Detail Modal */}
      {viewDetailsProgram && (
        <ProgramDetailModal
          program={viewDetailsProgram}
          onClose={() => setViewDetailsProgram(null)}
        />
      )}
    </div>
  )
}
