'use client'

import { useState, useEffect } from 'react'
import { X, MapPin, DollarSign, Users, CheckCircle, Clock, ChevronLeft, ChevronRight } from 'lucide-react'
import ReactMarkdown from 'react-markdown'

interface ProgramImage {
  id: number
  program_id: number
  image_url: string
  thumbnail_url: string
  image_order: number
  is_thumbnail: boolean
  created_at: string
}

interface ProgramDetailModalProps {
  program: {
    id: number
    name: string
    description: string
    location: string
    pricePerCredit: string
    creditsIssued: number
    creditsPurchased: number
    creditsVerified: number
    attendanceThreshold?: number
    semesterStartDate?: number
    semesterEndDate?: number
  }
  onClose: () => void
}

const VERIFICATION_SERVICE_URL = process.env.NEXT_PUBLIC_VERIFICATION_SERVICE_URL || 'http://localhost:3001'

export default function ProgramDetailModal({ program, onClose }: ProgramDetailModalProps) {
  const [images, setImages] = useState<ProgramImage[]>([])
  const [currentImageIndex, setCurrentImageIndex] = useState(0)
  const [isLoadingImages, setIsLoadingImages] = useState(true)

  useEffect(() => {
    const fetchImages = async () => {
      try {
        const response = await fetch(`${VERIFICATION_SERVICE_URL}/api/programs/${program.id}/images`)
        const data = await response.json()
        if (data.success) {
          setImages(data.data)
        }
      } catch (error) {
        console.error('Error fetching images:', error)
      } finally {
        setIsLoadingImages(false)
      }
    }

    fetchImages()
  }, [program.id])

  const currentImage = images[currentImageIndex]
  const hasMultipleImages = images.length > 1

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % images.length)
  }

  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + images.length) % images.length)
  }

  const progress = program.creditsIssued > 0 
    ? (program.creditsPurchased / program.creditsIssued) * 100 
    : 0
  const verificationRate = program.creditsPurchased > 0
    ? (program.creditsVerified / program.creditsPurchased) * 100
    : 0

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center z-10">
          <h2 className="text-2xl font-bold text-gray-900">{program.name}</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 transition-colors"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {/* Image Gallery */}
          {isLoadingImages ? (
            <div className="w-full h-64 bg-gray-200 rounded-lg flex items-center justify-center mb-6">
              <p className="text-gray-500">Loading images...</p>
            </div>
          ) : images.length > 0 ? (
            <div className="relative w-full h-96 mb-6 rounded-lg overflow-hidden bg-gray-100">
              <img
                src={currentImage?.image_url || currentImage?.thumbnail_url}
                alt={program.name}
                className="w-full h-full object-cover"
              />
              
              {/* Navigation arrows */}
              {hasMultipleImages && (
                <>
                  <button
                    onClick={prevImage}
                    className="absolute left-4 top-1/2 -translate-y-1/2 bg-black bg-opacity-50 hover:bg-opacity-70 text-white p-2 rounded-full transition-all"
                  >
                    <ChevronLeft className="h-6 w-6" />
                  </button>
                  <button
                    onClick={nextImage}
                    className="absolute right-4 top-1/2 -translate-y-1/2 bg-black bg-opacity-50 hover:bg-opacity-70 text-white p-2 rounded-full transition-all"
                  >
                    <ChevronRight className="h-6 w-6" />
                  </button>
                  
                  {/* Image indicators */}
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                    {images.map((_, index) => (
                      <button
                        key={index}
                        onClick={() => setCurrentImageIndex(index)}
                        className={`h-2 rounded-full transition-all ${
                          index === currentImageIndex
                            ? 'w-8 bg-white'
                            : 'w-2 bg-white bg-opacity-50 hover:bg-opacity-75'
                        }`}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
          ) : (
            <div className="w-full h-64 bg-gray-200 rounded-lg flex items-center justify-center mb-6">
              <p className="text-gray-500">No images available</p>
            </div>
          )}

          {/* Description with Markdown support */}
          <div className="mb-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">About This Program</h3>
            <div className="prose prose-sm max-w-none">
              <ReactMarkdown>{program.description}</ReactMarkdown>
            </div>
          </div>

          {/* Program Details */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="flex items-center text-gray-600 mb-2">
                <MapPin className="h-4 w-4 mr-2" />
                <span className="text-sm font-medium">Location</span>
              </div>
              <p className="font-semibold text-gray-900">{program.location}</p>
            </div>

            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="flex items-center text-gray-600 mb-2">
                <DollarSign className="h-4 w-4 mr-2" />
                <span className="text-sm font-medium">Price</span>
              </div>
              <p className="font-semibold text-gray-900">${program.pricePerCredit} USDC</p>
            </div>

            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="flex items-center text-gray-600 mb-2">
                <Users className="h-4 w-4 mr-2" />
                <span className="text-sm font-medium">Credits Issued</span>
              </div>
              <p className="font-semibold text-gray-900">{program.creditsIssued}</p>
            </div>

            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="flex items-center text-gray-600 mb-2">
                <CheckCircle className="h-4 w-4 mr-2" />
                <span className="text-sm font-medium">Verified</span>
              </div>
              <p className="font-semibold text-gray-900">
                {program.creditsVerified} ({verificationRate.toFixed(1)}%)
              </p>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mb-6">
            <div className="flex justify-between text-sm text-gray-600 mb-2">
              <span>Purchase Progress</span>
              <span>{program.creditsPurchased} / {program.creditsIssued}</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3">
              <div
                className="bg-blue-600 h-3 rounded-full transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {/* Additional Info */}
          {program.attendanceThreshold && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
              <p className="text-sm text-blue-800">
                <strong>Attendance Threshold:</strong> {program.attendanceThreshold}%
              </p>
            </div>
          )}

          {(program.semesterStartDate || program.semesterEndDate) && (
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
              <div className="flex items-center text-gray-600 mb-2">
                <Clock className="h-4 w-4 mr-2" />
                <span className="text-sm font-medium">Program Duration</span>
              </div>
              {program.semesterStartDate && (
                <p className="text-sm text-gray-700">
                  <strong>Start:</strong> {new Date(Number(program.semesterStartDate) * 1000).toLocaleDateString()}
                </p>
              )}
              {program.semesterEndDate && (
                <p className="text-sm text-gray-700">
                  <strong>End:</strong> {new Date(Number(program.semesterEndDate) * 1000).toLocaleDateString()}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-gray-50 border-t px-6 py-4 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
