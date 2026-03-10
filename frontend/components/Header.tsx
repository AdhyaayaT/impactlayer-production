'use client'

import { useAccount } from 'wagmi'
import Link from 'next/link'
import { Layers } from 'lucide-react'
import CustomConnectButton from './CustomConnectButton'

export default function Header() {
  const { isConnected } = useAccount()

  return (
    <header className="bg-white shadow-sm border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex justify-between items-center">
          <div>
            <Link href="/" className="flex items-center gap-2">
              <Layers className="h-7 w-7 text-blue-600" />
              <div>
                <h1 className="text-2xl font-bold text-gray-900">ImpactLayer</h1>
                <p className="text-xs text-gray-600">Blockchain Marketplace for Verifiable Child Development Outcomes</p>
              </div>
            </Link>
          </div>
          <div className="flex items-center gap-4">
            <nav className="hidden md:flex gap-4">
              <Link href="/" className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium">
                Programs
              </Link>
              <Link href="/verification" className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium">
                Verification
              </Link>
              {isConnected && (
                <>
                  <Link href="/my-credits" className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium">
                    My Credits
                  </Link>
                  <Link href="/programs/manage" className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium">
                    Manage
                  </Link>
                  <Link href="/transactions" className="text-gray-700 hover:text-blue-600 px-3 py-2 rounded-md text-sm font-medium">
                    Transactions
                  </Link>
                </>
              )}
            </nav>
            <div className="flex items-center gap-3">
              <CustomConnectButton />
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}
