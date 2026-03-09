'use client'

import { useAccount, useReadContract } from 'wagmi'
import { ImpactCreditABI } from '../lib/contracts'
import { MapPin, DollarSign, Users, CheckCircle } from 'lucide-react'

interface ProgramCardProps {
  programId: number
  name: string
  description: string
  location: string
  pricePerCredit: string
  creditsIssued: number
  creditsPurchased: number
  creditsVerified: number
  onPurchase: () => void
}

export default function ProgramCard({
  programId,
  name,
  description,
  location,
  pricePerCredit,
  creditsIssued,
  creditsPurchased,
  creditsVerified,
  onPurchase,
}: ProgramCardProps) {
  const { isConnected } = useAccount()
  const progress = creditsIssued > 0 ? (creditsPurchased / creditsIssued) * 100 : 0
  const verificationRate = creditsPurchased > 0 
    ? (creditsVerified / creditsPurchased) * 100 
    : 0

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
      <div className="p-6">
        <h3 className="text-xl font-semibold text-gray-900 mb-2">{name}</h3>
        <p className="text-gray-600 text-sm mb-4">{description}</p>

        <div className="space-y-3 mb-4">
          <div className="flex items-center text-sm text-gray-600">
            <MapPin className="h-4 w-4 mr-2" />
            {location}
          </div>
          <div className="flex items-center text-sm text-gray-600">
            <DollarSign className="h-4 w-4 mr-2" />
            ${pricePerCredit} USDC per credit
          </div>
          <div className="flex items-center text-sm text-gray-600">
            <Users className="h-4 w-4 mr-2" />
            {creditsIssued} credits issued
          </div>
          <div className="flex items-center text-sm text-gray-600">
            <CheckCircle className="h-4 w-4 mr-2" />
            {creditsVerified} verified ({verificationRate.toFixed(1)}%)
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-4">
          <div className="flex justify-between text-xs text-gray-600 mb-1">
            <span>Purchase Progress</span>
            <span>{creditsPurchased} / {creditsIssued}</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-600 h-2 rounded-full transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <button
          onClick={onPurchase}
          className={`w-full py-2 px-4 rounded-lg transition-colors font-medium ${
            isConnected
              ? 'bg-blue-600 text-white hover:bg-blue-700'
              : 'bg-gray-300 text-gray-600 cursor-not-allowed'
          }`}
          disabled={!isConnected}
          title={!isConnected ? 'Connect your wallet to purchase' : ''}
        >
          {isConnected ? 'Purchase Credits' : 'Connect Wallet to Purchase'}
        </button>
      </div>
    </div>
  )
}
