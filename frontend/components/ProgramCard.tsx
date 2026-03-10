'use client'

import { useAccount, useReadContract } from 'wagmi'
import { ImpactCreditABI } from '../lib/contracts'
import { MapPin, DollarSign, Users, CheckCircle } from 'lucide-react'
import { useState, useEffect } from 'react'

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
  onViewDetails?: () => void
}

const VERIFICATION_SERVICE_URL = process.env.NEXT_PUBLIC_VERIFICATION_SERVICE_URL || 'http://localhost:3001'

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
  onViewDetails,
}: ProgramCardProps) {
  const { isConnected } = useAccount()
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null)
  const [isLoadingThumbnail, setIsLoadingThumbnail] = useState(true)

  useEffect(() => {
    const fetchThumbnail = async () => {
      try {
        const response = await fetch(`${VERIFICATION_SERVICE_URL}/api/programs/${programId}/images`)
        const data = await response.json()
        if (data.success && data.data.length > 0) {
          // Find thumbnail or use first image
          const thumbnail = data.data.find((img: any) => img.is_thumbnail) || data.data[0]
          setThumbnailUrl(thumbnail.thumbnail_url || thumbnail.image_url)
        }
      } catch (error) {
        console.error('Error fetching thumbnail:', error)
      } finally {
        setIsLoadingThumbnail(false)
      }
    }

    fetchThumbnail()
  }, [programId])

  const progress = creditsIssued > 0 ? (creditsPurchased / creditsIssued) * 100 : 0
  const verificationRate = creditsPurchased > 0 
    ? (creditsVerified / creditsPurchased) * 100 
    : 0

  // Strip markdown syntax for card preview
  const stripMarkdown = (text: string): string => {
    if (!text) return ''
    
    return text
      .replace(/```[\s\S]*?```/g, '')   // Code blocks first (multi-line)
      .replace(/\*\*(.*?)\*\*/g, '$1')  // Bold: **text** → text (before italic)
      .replace(/\*(.*?)\*/g, '$1')      // Italic: *text* → text (but not **)
      .replace(/#{1,6}\s+/g, '')        // Headings: # Heading → Heading
      .replace(/\[([^\]]+)\]\([^\)]+\)/g, '$1') // Links: [text](url) → text
      .replace(/`([^`]+)`/g, '$1')      // Inline code: `code` → code
      .replace(/^\s*[-*+]\s+/gm, '')    // List items: - item → item
      .replace(/^\s*\d+\.\s+/gm, '')    // Numbered lists: 1. item → item
      .replace(/\n+/g, ' ')             // Replace newlines with spaces
      .replace(/\s+/g, ' ')             // Collapse multiple spaces
      .trim()
  }

  // Truncate description for card view (strip markdown first)
  const cleanDescription = stripMarkdown(description)
  const truncatedDescription = cleanDescription.length > 150 
    ? cleanDescription.substring(0, 150) + '...' 
    : cleanDescription

  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow">
      {/* Thumbnail Image */}
      {isLoadingThumbnail ? (
        <div className="w-full h-48 bg-gray-200 animate-pulse" />
      ) : thumbnailUrl ? (
        <div className="w-full h-48 overflow-hidden bg-gray-100">
          <img
            src={thumbnailUrl}
            alt={name}
            className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
          />
        </div>
      ) : (
        <div className="w-full h-48 bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center">
          <Users className="h-16 w-16 text-gray-400" />
        </div>
      )}

      <div className="p-6">
        <h3 className="text-xl font-semibold text-gray-900 mb-2">{name}</h3>
        <p className="text-gray-600 text-sm mb-4 line-clamp-3">{truncatedDescription}</p>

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

        <div className="flex gap-2">
          {onViewDetails && (
            <button
              onClick={onViewDetails}
              className="flex-1 py-2 px-4 rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-50 transition-colors font-medium"
            >
              View Details
            </button>
          )}
          <button
            onClick={onPurchase}
            className={`flex-1 py-2 px-4 rounded-lg transition-colors font-medium ${
              isConnected
                ? 'bg-blue-600 text-white hover:bg-blue-700'
                : 'bg-gray-300 text-gray-600 cursor-not-allowed'
            }`}
            disabled={!isConnected}
            title={!isConnected ? 'Connect your wallet to purchase' : ''}
          >
            {isConnected ? 'Purchase' : 'Connect Wallet'}
          </button>
        </div>
      </div>
    </div>
  )
}
