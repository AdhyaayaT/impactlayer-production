'use client'

import { ConnectButton } from '@rainbow-me/rainbowkit'
import { useAccount, useBalance, useReadContract } from 'wagmi'
import { formatEther, formatUnits } from 'viem'
import { useEffect } from 'react'

// Get USDC address - ensure it's available at runtime
const getMockUSDCAddress = () => {
  if (typeof window !== 'undefined') {
    // Client-side: try to get from window or env
    return (window as any).__MOCK_USDC_ADDRESS__ || process.env.NEXT_PUBLIC_MOCK_USDC_ADDRESS || ''
  }
  return process.env.NEXT_PUBLIC_MOCK_USDC_ADDRESS || ''
}

const MOCK_USDC_ADDRESS = getMockUSDCAddress()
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

export default function CustomConnectButton() {
  const { address, isConnected } = useAccount()

  // Fetch ETH balance
  const { data: ethBalance, isLoading: ethLoading } = useBalance({
    address: address,
    enabled: isConnected && !!address,
  })

  // Check if USDC address is configured
  const hasUSDCAddress = !!MOCK_USDC_ADDRESS && MOCK_USDC_ADDRESS.length > 0 && MOCK_USDC_ADDRESS.startsWith('0x')

  // Fetch USDC balance
  const { data: usdcBalance, isLoading: usdcLoading, error: usdcError } = useReadContract({
    address: hasUSDCAddress ? (MOCK_USDC_ADDRESS as `0x${string}`) : undefined,
    abi: ERC20_ABI,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    enabled: isConnected && !!address && hasUSDCAddress,
    query: {
      refetchInterval: 5000,
    },
  })

  // Debug logging
  useEffect(() => {
    if (typeof window !== 'undefined' && console.log) {
      console.log('[CustomConnectButton] MOCK_USDC_ADDRESS:', MOCK_USDC_ADDRESS)
      console.log('[CustomConnectButton] USDC Balance:', usdcBalance)
      console.log('[CustomConnectButton] USDC Loading:', usdcLoading)
      console.log('[CustomConnectButton] USDC Error:', usdcError)
    }
  }, [usdcBalance, usdcLoading, usdcError])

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

  // Inject balance into RainbowKit's account modal
  useEffect(() => {
    if (!isConnected) return

    const hasUSDC = !!MOCK_USDC_ADDRESS && MOCK_USDC_ADDRESS.length > 0 && MOCK_USDC_ADDRESS.startsWith('0x')
    
    if (typeof window !== 'undefined' && console.log) {
      console.log('[CustomConnectButton] Injecting balance')
      console.log('[CustomConnectButton] hasUSDC:', hasUSDC)
      console.log('[CustomConnectButton] USDC Address:', MOCK_USDC_ADDRESS)
      console.log('[CustomConnectButton] USDC Balance:', usdcBalance)
      console.log('[CustomConnectButton] USDC Loading:', usdcLoading)
      console.log('[CustomConnectButton] USDC Error:', usdcError)
    }

    const updateBalance = () => {
      const balanceDiv = document.querySelector('[data-balance-injected]') as HTMLElement
      if (!balanceDiv) {
        if (typeof window !== 'undefined' && console.log) {
          console.log('[CustomConnectButton] updateBalance: balance div not found')
        }
        return
      }

      const ethValue = balanceDiv.querySelector('[data-eth-value]')
      const usdcValue = balanceDiv.querySelector('[data-usdc-value]')
      
      if (typeof window !== 'undefined' && console.log) {
        console.log('[CustomConnectButton] updateBalance: ethValue exists:', !!ethValue)
        console.log('[CustomConnectButton] updateBalance: usdcValue exists:', !!usdcValue)
        console.log('[CustomConnectButton] updateBalance: hasUSDC:', hasUSDC)
      }
      
      if (ethValue) {
        ethValue.textContent = ethLoading ? '...' : formatETH(ethBalance?.value)
      }
      
      // If USDC element doesn't exist but should, add it
      if (hasUSDC && !usdcValue) {
        if (typeof window !== 'undefined' && console.log) {
          console.log('[CustomConnectButton] USDC element missing, adding it to existing balance div')
        }
        const balancesContainer = balanceDiv.querySelector('div[style*="justify-content"]')
        if (balancesContainer) {
          const usdcHtml = `
            <div style="display: flex; align-items: center; gap: 8px;">
              <div style="width: 8px; height: 8px; background-color: #10b981; border-radius: 50%;"></div>
              <div style="display: flex; flex-direction: column;">
                <span style="font-size: 12px; color: #6b7280;">USDC</span>
                <span data-usdc-value style="font-size: 14px; font-weight: 600; color: #111827;">${usdcLoading ? '...' : (usdcBalance ? formatUSDC(usdcBalance) : '0.00')}</span>
              </div>
            </div>`
          balancesContainer.insertAdjacentHTML('beforeend', usdcHtml)
          balancesContainer.setAttribute('style', balancesContainer.getAttribute('style')?.replace('flex-start', 'space-between') || '')
        }
      } else if (usdcValue && hasUSDC) {
        const usdcText = usdcLoading ? '...' : formatUSDC(usdcBalance)
        usdcValue.textContent = usdcText
        if (typeof window !== 'undefined' && console.log) {
          console.log('[CustomConnectButton] Updated USDC value:', usdcText)
        }
      }
    }

    const injectBalance = () => {
      // Try multiple selectors to find RainbowKit's account modal
      const modal = document.querySelector('[data-rk]')?.querySelector('[role="dialog"]') ||
                   document.querySelector('[role="dialog"]') ||
                   document.querySelector('[data-rk]')
      
      if (!modal) {
        if (typeof window !== 'undefined' && console.log) {
          console.log('[CustomConnectButton] Modal not found yet')
        }
        return
      }

      if (typeof window !== 'undefined' && console.log) {
        console.log('[CustomConnectButton] Modal found:', modal)
        console.log('[CustomConnectButton] Modal HTML:', modal.innerHTML.substring(0, 200))
      }

      // Check if balance already injected
      let balanceDiv = modal.querySelector('[data-balance-injected]') as HTMLElement
      
      if (!balanceDiv) {
        if (typeof window !== 'undefined' && console.log) {
          console.log('[CustomConnectButton] Balance div not found, creating new one')
        }
        
        // Try multiple strategies to find the account section
        let accountSection = null
        
        // Strategy 1: Look for divs with buttons (account actions)
        accountSection = Array.from(modal.querySelectorAll('div')).find(
          (div) => div.children.length > 0 && div.querySelector('button')
        )
        
        // Strategy 2: Look for the main content area
        if (!accountSection) {
          accountSection = modal.querySelector('div > div > div') || modal.querySelector('div > div')
        }
        
        // Strategy 3: Just use the modal itself
        if (!accountSection) {
          accountSection = modal
        }
        
        if (typeof window !== 'undefined' && console.log) {
          console.log('[CustomConnectButton] Account section:', accountSection)
        }
        
        if (!accountSection) {
          if (typeof window !== 'undefined' && console.log) {
            console.log('[CustomConnectButton] Account section not found!')
          }
          return
        }
        
        if (typeof window !== 'undefined' && console.log) {
          console.log('[CustomConnectButton] Account section found, creating balance div')
        }

        // Create balance element
        balanceDiv = document.createElement('div')
        balanceDiv.setAttribute('data-balance-injected', 'true')
        balanceDiv.style.cssText = `
          padding: 12px 16px;
          border-top: 1px solid #e5e7eb;
          background-color: #f9fafb;
          margin-top: 8px;
        `
        
        const hasUSDC = !!MOCK_USDC_ADDRESS && MOCK_USDC_ADDRESS.length > 0 && MOCK_USDC_ADDRESS.startsWith('0x')
        
        if (typeof window !== 'undefined' && console.log) {
          console.log('[CustomConnectButton] Creating balance div')
          console.log('[CustomConnectButton] hasUSDC:', hasUSDC, 'address:', MOCK_USDC_ADDRESS)
          console.log('[CustomConnectButton] USDC Balance value:', usdcBalance)
          console.log('[CustomConnectButton] USDC Loading:', usdcLoading)
        }
        
        // Always include USDC section if address is configured - show even if balance is 0 or loading
        const usdcDisplayValue = usdcLoading ? '...' : (usdcBalance ? formatUSDC(usdcBalance) : '0.00')
        const justifyContent = hasUSDC ? 'space-between' : 'flex-start'
        
        // Build HTML string - ensure USDC section is always included when hasUSDC is true
        let balanceHtml = `
          <div style="font-size: 12px; font-weight: 600; color: #6b7280; margin-bottom: 8px;">Balances</div>
          <div style="display: flex; align-items: center; justify-content: ${justifyContent}; gap: 16px;">
            <div style="display: flex; align-items: center; gap: 8px;">
              <div style="width: 8px; height: 8px; background-color: #3b82f6; border-radius: 50%;"></div>
              <div style="display: flex; flex-direction: column;">
                <span style="font-size: 12px; color: #6b7280;">ETH</span>
                <span data-eth-value style="font-size: 14px; font-weight: 600; color: #111827;">${ethLoading ? '...' : formatETH(ethBalance?.value)}</span>
              </div>
            </div>`
        
        // Always add USDC section if configured
        if (hasUSDC) {
          balanceHtml += `
            <div style="display: flex; align-items: center; gap: 8px;">
              <div style="width: 8px; height: 8px; background-color: #10b981; border-radius: 50%;"></div>
              <div style="display: flex; flex-direction: column;">
                <span style="font-size: 12px; color: #6b7280;">USDC</span>
                <span data-usdc-value style="font-size: 14px; font-weight: 600; color: #111827;">${usdcDisplayValue}</span>
              </div>
            </div>`
        }
        
        balanceHtml += `
          </div>
        `
        
        balanceDiv.innerHTML = balanceHtml
        
        if (typeof window !== 'undefined' && console.log) {
          console.log('[CustomConnectButton] Balance HTML created')
          console.log('[CustomConnectButton] hasUSDC:', hasUSDC)
          console.log('[CustomConnectButton] USDC value:', usdcDisplayValue)
          console.log('[CustomConnectButton] Full HTML:', balanceDiv.innerHTML)
          console.log('[CustomConnectButton] USDC element exists:', !!balanceDiv.querySelector('[data-usdc-value]'))
        }

        // Insert at the end of the account section
        try {
          accountSection.appendChild(balanceDiv)
          
          if (typeof window !== 'undefined' && console.log) {
            console.log('[CustomConnectButton] ✅ Balance div appended to account section')
            console.log('[CustomConnectButton] Balance div HTML:', balanceDiv.innerHTML)
            console.log('[CustomConnectButton] USDC element exists:', !!balanceDiv.querySelector('[data-usdc-value]'))
            
            // Verify it's actually in the DOM
            const verifyDiv = document.querySelector('[data-balance-injected]')
            console.log('[CustomConnectButton] Verified in DOM:', !!verifyDiv)
            if (verifyDiv) {
              const verifyUSDC = verifyDiv.querySelector('[data-usdc-value]')
              console.log('[CustomConnectButton] Verified USDC in DOM:', !!verifyUSDC)
              if (verifyUSDC) {
                console.log('[CustomConnectButton] USDC value:', verifyUSDC.textContent)
              }
            }
          }
        } catch (error) {
          if (typeof window !== 'undefined' && console.error) {
            console.error('[CustomConnectButton] Error appending balance div:', error)
          }
        }
      } else {
        if (typeof window !== 'undefined' && console.log) {
          console.log('[CustomConnectButton] Balance div already exists, updating values')
        }
        // Update existing balance
        updateBalance()
      }
    }

    // Watch for modal opening and balance updates
    const observer = new MutationObserver(() => {
      setTimeout(injectBalance, 100)
    })

    observer.observe(document.body, { childList: true, subtree: true })

    // Also try immediately
    setTimeout(injectBalance, 500)

    // Update balance when values change
    updateBalance()

    return () => observer.disconnect()
  }, [isConnected, ethBalance, usdcBalance, ethLoading, usdcLoading])

  return (
    <ConnectButton.Custom>
      {({
        account,
        chain,
        openAccountModal,
        openChainModal,
        openConnectModal,
        authenticationStatus,
        mounted,
      }) => {
        const ready = mounted && authenticationStatus !== 'loading'
        const connected =
          ready &&
          account &&
          chain &&
          (!authenticationStatus ||
            authenticationStatus === 'authenticated')

        if (!connected) {
          return (
            <button onClick={openConnectModal} type="button" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
              Connect Wallet
            </button>
          )
        }

        if (chain.unsupported) {
          return (
            <button onClick={openChainModal} type="button" className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700">
              Wrong network
            </button>
          )
        }

        const ethDisplay = ethLoading ? '...' : formatETH(ethBalance?.value)
        const usdcDisplay = hasUSDCAddress 
          ? (usdcLoading ? '...' : (usdcBalance ? formatUSDC(usdcBalance) : '0.00'))
          : null

        return (
          // Button that opens account modal - wallet icon only, no balance
          <button
            onClick={openAccountModal}
            type="button"
            className="flex items-center justify-center w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 hover:from-blue-600 hover:to-purple-600 transition-all shadow-sm"
            title={account.displayName}
          >
            {/* Wallet icon */}
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M16.5 6.5H17.5C18.0523 6.5 18.5 6.94772 18.5 7.5V16.5C18.5 17.0523 18.0523 17.5 17.5 17.5H2.5C1.94772 17.5 1.5 17.0523 1.5 16.5V3.5C1.5 2.94772 1.94772 2.5 2.5 2.5H13.5M16.5 6.5V4.5C16.5 3.94772 16.0523 3.5 15.5 3.5H13.5M16.5 6.5L13.5 3.5M13.5 3.5V6.5M13.5 10.5H13.51" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
        )
      }}
    </ConnectButton.Custom>
  )
}
