'use client'

import { useState, useEffect } from 'react'
import { useAccount } from 'wagmi'
import { createPublicClient, http, formatEther, formatUnits } from 'viem'
import { ExternalLink, Copy, CheckCircle, XCircle, Clock } from 'lucide-react'
import Link from 'next/link'

const IMPACT_CREDIT_ADDRESS = process.env.NEXT_PUBLIC_IMPACT_CREDIT_USDC_ADDRESS || ''

// Transactions to exclude from the explorer
const EXCLUDED_TX_HASHES = [
  '0x8e1d84b42c55789278b75eb5091f5b802d696db3366bbf64d6196262b213a42b',
  '0xcdae36f46f2457b7c63e84aaffc67f0de7214e19f4a2ed597a4b18577c53f193'
].map(h => h.toLowerCase())

// Define localhost chain
const localhost = {
  id: 31337,
  name: 'Hardhat Local',
  network: 'localhost',
  nativeCurrency: {
    decimals: 18,
    name: 'Ether',
    symbol: 'ETH',
  },
  rpcUrls: {
    default: {
      http: ['http://127.0.0.1:8545'],
    },
    public: {
      http: ['http://127.0.0.1:8545'],
    },
  },
}

interface Transaction {
  hash: string
  blockNumber: bigint
  from: string
  to: string | null
  value: bigint
  gasUsed: bigint
  gasPrice: bigint
  status: 'success' | 'failed' | 'pending'
  timestamp: number
  method?: string
  contractName?: string
  eventType?: 'payment_released' | 'credit_verified' | 'credit_failed' | 'credit_purchased' | 'usdc_transfer' | 'issuer_payment'
  eventData?: {
    tokenId?: string
    recipient?: string
    amount?: string
    issuer?: string
  }
}

export default function TransactionsPage() {
  const { address, isConnected } = useAccount()
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [copiedHash, setCopiedHash] = useState<string | null>(null)
  const [blockRange, setBlockRange] = useState(50) // Show last 50 blocks

  useEffect(() => {
    if (!isConnected) {
      setIsLoading(false)
      return
    }

    const fetchTransactions = async () => {
      try {
        const publicClient = createPublicClient({
          chain: localhost,
          transport: http('http://127.0.0.1:8545'),
        })

        // Get latest block number
        const latestBlock = await publicClient.getBlockNumber()
        const startBlock = latestBlock - BigInt(blockRange)

        const txList: Transaction[] = []

        // Fetch transactions from recent blocks
        for (let i = latestBlock; i >= startBlock && i >= 0n; i--) {
          try {
            const block = await publicClient.getBlock({ blockNumber: i, includeTransactions: true })
            
            if (block.transactions) {
              for (const tx of block.transactions) {
                if (typeof tx === 'object' && tx.hash) {
                  // Skip excluded transactions
                  if (EXCLUDED_TX_HASHES.includes(tx.hash.toLowerCase())) {
                    continue
                  }
                  
                  // Get transaction receipt
                  try {
                    const receipt = await publicClient.getTransactionReceipt({ hash: tx.hash })
                    
                    // Determine contract name and parse events
                    let contractName = 'Unknown'
                    let eventType: Transaction['eventType'] = undefined
                    let eventData: Transaction['eventData'] = undefined
                    
                    if (tx.to) {
                      const txTo = tx.to.toLowerCase()
                      const IMPACT_CREDIT_LOWER = IMPACT_CREDIT_ADDRESS.toLowerCase()
                      const MOCK_USDC = '0x5FbDB2315678afecb367f032d93F642f64180aa3'.toLowerCase()
                      const ORACLE = '0xDc64a140Aa3E981100a9becA4E685f962f0cF6C9'.toLowerCase()
                      
                      if (txTo === IMPACT_CREDIT_LOWER) {
                        contractName = 'ImpactCreditUSDC'
                        
                        // Parse PaymentReleased event from logs
                        // PaymentReleased(uint256 indexed tokenId, address indexed recipient, uint256 amount)
                        // Has 3 topics: [event signature, tokenId, recipient], amount in data
                        if (receipt.logs) {
                          for (const log of receipt.logs) {
                            if (log.address.toLowerCase() === IMPACT_CREDIT_LOWER && 
                                log.topics && log.topics.length >= 3 && log.data) {
                              // Try to parse as PaymentReleased event
                              // Topics: [0] = event signature, [1] = tokenId, [2] = recipient
                              // Data: amount (uint256)
                              try {
                                const tokenId = log.topics[1] ? BigInt(log.topics[1]).toString() : undefined
                                const recipient = log.topics[2] ? ('0x' + log.topics[2].slice(-40)) : undefined
                                // Amount is the last 32 bytes (64 hex chars) of data
                                const dataHex = log.data.replace('0x', '')
                                const amountHex = dataHex.length >= 64 ? dataHex.slice(-64) : undefined
                                const amount = amountHex ? BigInt('0x' + amountHex).toString() : undefined
                                
                                if (tokenId && recipient && amount) {
                                  eventType = 'payment_released'
                                  eventData = { tokenId, recipient, amount }
                                  break
                                }
                              } catch (e) {
                                // Not a PaymentReleased event or parsing failed, continue
                              }
                            }
                          }
                        }
                      } else if (txTo === MOCK_USDC) {
                        contractName = 'MockUSDC'
                        // Parse USDC Transfer events to detect issuer payments
                        // Transfer(address indexed from, address indexed to, uint256 value)
                        // Topics: [0] = event signature, [1] = from, [2] = to
                        // Data: value (uint256)
                        if (receipt.logs) {
                          for (const log of receipt.logs) {
                            if (log.address.toLowerCase() === MOCK_USDC && 
                                log.topics && log.topics.length >= 3) {
                              try {
                                const from = '0x' + log.topics[1].slice(-40).toLowerCase()
                                const to = '0x' + log.topics[2].slice(-40).toLowerCase()
                                const dataHex = log.data.replace('0x', '')
                                const valueHex = dataHex.length >= 64 ? dataHex.slice(-64) : undefined
                                const value = valueHex ? BigInt('0x' + valueHex).toString() : undefined
                                
                                // If USDC is transferred FROM ImpactCredit contract TO an issuer
                                if (from === IMPACT_CREDIT_LOWER && value) {
                                  // Check if this is a payment to an issuer (not a refund to purchaser)
                                  // We'll mark it as issuer payment
                                  eventType = 'issuer_payment'
                                  eventData = {
                                    recipient: to,
                                    amount: value,
                                    issuer: to
                                  }
                                  break
                                } else if (from === IMPACT_CREDIT_LOWER) {
                                  // Other USDC transfers from contract (could be refunds)
                                  eventType = 'usdc_transfer'
                                }
                              } catch (e) {
                                // Parsing failed, continue
                              }
                            }
                          }
                        }
                        // Fallback: if no event parsed but from ImpactCredit contract
                        if (!eventType && tx.from.toLowerCase() === IMPACT_CREDIT_LOWER) {
                          eventType = 'usdc_transfer'
                        }
                      } else if (txTo === ORACLE) {
                        contractName = 'VerificationOracle'
                      }
                    }

                    txList.push({
                      hash: tx.hash,
                      blockNumber: tx.blockNumber || i,
                      from: tx.from,
                      to: tx.to || null,
                      value: tx.value || 0n,
                      gasUsed: receipt.gasUsed,
                      gasPrice: tx.gasPrice || 0n,
                      status: receipt.status === 'success' ? 'success' : 'failed',
                      timestamp: Number(block.timestamp) * 1000,
                      contractName,
                      eventType,
                      eventData,
                    })
                  } catch (e) {
                    // Transaction might not have receipt yet
                  }
                }
              }
            }
          } catch (e) {
            // Block might not exist
            continue
          }
        }

        // Sort by block number (newest first)
        txList.sort((a, b) => Number(b.blockNumber) - Number(a.blockNumber))
        setTransactions(txList)
      } catch (error) {
        console.error('Error fetching transactions:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchTransactions()
    const interval = setInterval(fetchTransactions, 5000) // Refresh every 5 seconds
    return () => clearInterval(interval)
  }, [isConnected, blockRange])

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text)
    setCopiedHash(text)
    setTimeout(() => setCopiedHash(null), 2000)
  }

  const formatAddress = (addr: string) => {
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`
  }

  const getMethodName = (tx: Transaction) => {
    // Show event type if available
    if (tx.eventType === 'payment_released') {
      return '💰 Payment Released'
    }
    if (tx.eventType === 'issuer_payment') {
      return '💵 Issuer Payment (USDC)'
    }
    if (tx.eventType === 'usdc_transfer' && tx.from.toLowerCase() === IMPACT_CREDIT_ADDRESS.toLowerCase()) {
      return '💸 Escrow Release (USDC)'
    }
    
    // Try to infer method from contract and value
    if (tx.contractName === 'ImpactCreditUSDC') {
      if (tx.value === 0n) {
        return 'Contract Call'
      }
    }
    if (tx.contractName === 'MockUSDC') {
      return 'USDC Transfer'
    }
    return tx.contractName || 'Transaction'
  }

  if (!isConnected) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="bg-white rounded-lg shadow-lg p-8 text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Transaction Explorer</h1>
            <p className="text-gray-600 mb-6">Please connect your wallet to view transactions</p>
            <Link
              href="/"
              className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              Go Home
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Transaction Explorer</h1>
          </div>
          <Link
            href="/"
            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
          >
            ← Back to Home
          </Link>
        </div>

        <div className="mb-4 flex items-center gap-4">
          <label className="text-sm font-medium text-gray-700">
            Show last{' '}
            <select
              value={blockRange}
              onChange={(e) => setBlockRange(Number(e.target.value))}
              className="px-2 py-1 border border-gray-300 rounded"
            >
              <option value={20}>20</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
              <option value={200}>200</option>
            </select>{' '}
            blocks
          </label>
          <span className="text-sm text-gray-500">
            {transactions.length} transactions found
          </span>
        </div>

        {isLoading ? (
          <div className="bg-white rounded-lg shadow-lg p-8 text-center">
            <p className="text-gray-600">Loading transactions...</p>
          </div>
        ) : transactions.length === 0 ? (
          <div className="bg-white rounded-lg shadow-lg p-8 text-center">
            <p className="text-gray-600">No transactions found in the last {blockRange} blocks.</p>
            <p className="text-sm text-gray-500 mt-2">Try creating a program or purchasing credits to see transactions.</p>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Hash
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Block
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      From
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      To
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Value
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Gas Used
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Time
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {transactions.map((tx) => (
                    <tr key={tx.hash} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        {tx.status === 'success' ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Success
                          </span>
                        ) : tx.status === 'failed' ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800">
                            <XCircle className="h-3 w-3 mr-1" />
                            Failed
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
                            <Clock className="h-3 w-3 mr-1" />
                            Pending
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <code className="text-xs font-mono text-gray-900">
                            {tx.hash.slice(0, 10)}...{tx.hash.slice(-8)}
                          </code>
                          <button
                            onClick={() => copyToClipboard(tx.hash)}
                            className="text-gray-400 hover:text-gray-600"
                            title="Copy hash"
                          >
                            {copiedHash === tx.hash ? (
                              <CheckCircle className="h-4 w-4 text-green-500" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {tx.blockNumber.toString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <code className="text-xs font-mono text-gray-600">
                          {formatAddress(tx.from)}
                        </code>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {tx.eventType === 'payment_released' && tx.eventData?.recipient ? (
                          <div>
                            <code className="text-xs font-mono text-gray-600">
                              {formatAddress(tx.eventData.recipient)}
                            </code>
                            <div className="text-xs text-green-600 mt-1">💰 Payment Recipient</div>
                          </div>
                        ) : tx.eventType === 'issuer_payment' && tx.eventData?.issuer ? (
                          <div>
                            <code className="text-xs font-mono text-gray-600">
                              {formatAddress(tx.eventData.issuer)}
                            </code>
                            <div className="text-xs text-green-600 mt-1">💵 Issuer Receiving Payment</div>
                          </div>
                        ) : tx.to ? (
                          <div>
                            <code className="text-xs font-mono text-gray-600">
                              {formatAddress(tx.to)}
                            </code>
                            {tx.contractName && (
                              <div className="text-xs text-blue-600 mt-1">
                                {tx.eventType === 'payment_released' ? '💰 Escrow Release' : 
                                 tx.eventType === 'issuer_payment' ? '💵 Issuer Payment' :
                                 tx.contractName}
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">Contract Creation</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {tx.eventType === 'payment_released' && tx.eventData?.amount ? (
                          <div>
                            <div className="font-semibold text-green-600">
                              {parseFloat(formatUnits(BigInt(tx.eventData.amount), 6)).toLocaleString('en-US', {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 6
                              })} USDC
                            </div>
                            {tx.eventData.tokenId && tx.eventData.tokenId !== '0' && (
                              <div className="text-xs text-gray-500">
                                Token #{tx.eventData.tokenId}
                              </div>
                            )}
                          </div>
                        ) : tx.eventType === 'issuer_payment' && tx.eventData?.amount ? (
                          <div>
                            <div className="font-semibold text-green-600">
                              {parseFloat(formatUnits(BigInt(tx.eventData.amount), 6)).toLocaleString('en-US', {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 6
                              })} USDC
                            </div>
                            <div className="text-xs text-green-600 mt-1">
                              💵 To Issuer
                            </div>
                          </div>
                        ) : tx.value > 0n ? (
                          `${parseFloat(formatEther(tx.value)).toLocaleString('en-US', {
                            minimumFractionDigits: 4,
                            maximumFractionDigits: 6
                          })} ETH`
                        ) : (
                          '-'
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {tx.gasUsed.toString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {new Date(tx.timestamp).toLocaleTimeString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
