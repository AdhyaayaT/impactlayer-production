'use client'

import { ConnectButton } from '@rainbow-me/rainbowkit'
import { useAccount, useBalance, useReadContract } from 'wagmi'
import { formatEther, formatUnits } from 'viem'
import { useEffect } from 'react'

const MOCK_USDC_ADDRESS = process.env.NEXT_PUBLIC_MOCK_USDC_ADDRESS || ''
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

  // Fetch USDC balance
  const { data: usdcBalance, isLoading: usdcLoading } = useReadContract({
    address: MOCK_USDC_ADDRESS as `0x${string}`,
    abi: ERC20_ABI,
    functionName: 'balanceOf',
    args: address ? [address] : undefined,
    enabled: isConnected && !!address && !!MOCK_USDC_ADDRESS,
    query: {
      refetchInterval: 5000,
    },
  })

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

  // Function to inject USDC balance (accessible from button click)
  const injectUSDCBalance = () => {
    let modal: HTMLElement | null = document.querySelector('[data-rk]')?.querySelector('[role="dialog"]') as HTMLElement
    if (!modal) modal = document.querySelector('[role="dialog"]') as HTMLElement
    if (!modal) return

    let targetElement = modal.querySelector('.iekbcc0.ju367va.ju367v15') as HTMLElement
    if (!targetElement) {
      targetElement = Array.from(modal.querySelectorAll('div')).find((el) => {
        const classes = el.className || ''
        return classes.includes('iekbcc0') && classes.includes('ju367va') && classes.includes('ju367v15')
      }) as HTMLElement
    }
    if (!targetElement) {
      console.log('[USDC Balance] Target element not found. Searching for classes...')
      const allDivs = Array.from(modal.querySelectorAll('div'))
      allDivs.forEach((div, idx) => {
        const classes = div.className || ''
        if (classes.includes('iekbcc0') || classes.includes('ju367va') || classes.includes('ju367v15')) {
          console.log(`[USDC Balance] Found div ${idx} with classes:`, classes, div)
        }
      })
      return
    }

    let usdcSpan = targetElement.querySelector('[data-usdc-value]') as HTMLElement
    if (!usdcSpan) {
      usdcSpan = document.createElement('span')
      usdcSpan.setAttribute('data-usdc-value', 'true')
      usdcSpan.style.cssText = `
        display: block;
        text-align: center;
        font-size: 14px;
        font-weight: 600;
        color: inherit;
        width: 100%;
        padding-top: 8px;
        padding-bottom: 8px;
        margin-top: 4px;
        margin-bottom: 4px;
      `
      const usdcDisplay = usdcLoading ? '...' : formatUSDC(usdcBalance)
      usdcSpan.textContent = `${usdcDisplay} USDC`
      targetElement.appendChild(usdcSpan)
      console.log('[USDC Balance] Injected USDC balance:', usdcDisplay)
    } else {
      const usdcDisplay = usdcLoading ? '...' : formatUSDC(usdcBalance)
      usdcSpan.textContent = `${usdcDisplay} USDC`
    }
  }

  // Inject USDC balance into RainbowKit's account modal
  useEffect(() => {
    if (!isConnected) return

    const injectBalances = () => {
      // Find RainbowKit's account modal - try multiple strategies
      let modal: HTMLElement | null = null
      
      // Strategy 1: data-rk attribute
      modal = document.querySelector('[data-rk]')?.querySelector('[role="dialog"]') as HTMLElement
      
      // Strategy 2: Look for RainbowKit portal
      if (!modal) {
        modal = document.querySelector('[data-rk]') as HTMLElement
      }
      
      // Strategy 3: Look for dialog role anywhere
      if (!modal) {
        modal = document.querySelector('[role="dialog"]') as HTMLElement
      }
      
      // Strategy 4: Look for RainbowKit root
      if (!modal) {
        const rkRoot = document.querySelector('[data-rk]')
        if (rkRoot) {
          modal = rkRoot.querySelector('div[class*="rk"]') as HTMLElement || rkRoot as HTMLElement
        }
      }
      
      if (!modal) {
        // Don't log error if modal is just not open yet
        return
      }

      // Try multiple selector strategies for target element
      let targetElement = modal.querySelector('.iekbcc0.ju367va.ju367v15') as HTMLElement
      
      // If not found, try finding by class containing these patterns
      if (!targetElement) {
        targetElement = Array.from(modal.querySelectorAll('div')).find((el) => {
          const classes = el.className || ''
          return classes.includes('iekbcc0') && classes.includes('ju367va') && classes.includes('ju367v15')
        }) as HTMLElement
      }

      // If still not found, try finding any element with these classes (partial match)
      if (!targetElement) {
        targetElement = modal.querySelector('[class*="iekbcc0"][class*="ju367va"][class*="ju367v15"]') as HTMLElement
      }

      // Debug: log all elements with these classes
      if (!targetElement) {
        console.log('[USDC Balance] Target element not found. Searching for classes...')
        const allDivs = Array.from(modal.querySelectorAll('div'))
        allDivs.forEach((div, idx) => {
          const classes = div.className || ''
          if (classes.includes('iekbcc0') || classes.includes('ju367va') || classes.includes('ju367v15')) {
            console.log(`[USDC Balance] Found div ${idx} with classes:`, classes, div)
          }
        })
        return
      }

      console.log('[USDC Balance] Found target element:', targetElement)

      // Check if USDC balance already injected
      let usdcSpan = targetElement.querySelector('[data-usdc-value]') as HTMLElement

      if (!usdcSpan) {
        // Create USDC balance element
        usdcSpan = document.createElement('span')
        usdcSpan.setAttribute('data-usdc-value', 'true')
        usdcSpan.style.cssText = `
          display: block;
          text-align: center;
          font-size: 14px;
          font-weight: 600;
          color: inherit;
          width: 100%;
          padding-top: 8px;
          padding-bottom: 8px;
          margin-top: 4px;
          margin-bottom: 4px;
        `
        
        const usdcDisplay = usdcLoading ? '...' : formatUSDC(usdcBalance)
        usdcSpan.textContent = `${usdcDisplay} USDC`
        
        // Append to target element
        targetElement.appendChild(usdcSpan)
        console.log('[USDC Balance] Injected USDC balance:', usdcDisplay)
      } else {
        // Update existing USDC balance
        const usdcDisplay = usdcLoading ? '...' : formatUSDC(usdcBalance)
        usdcSpan.textContent = `${usdcDisplay} USDC`
      }
    }

    // Watch for modal opening with more aggressive detection
    const observer = new MutationObserver(() => {
      // Try multiple times with delays to catch modal at different stages
      setTimeout(injectBalances, 50)
      setTimeout(injectBalances, 200)
      setTimeout(injectBalances, 500)
    })

    observer.observe(document.body, { childList: true, subtree: true })

    // Try immediately with multiple attempts
    setTimeout(injectBalances, 100)
    setTimeout(injectBalances, 300)
    setTimeout(injectBalances, 800)
    setTimeout(injectBalances, 1500)

    // Update balance when values change
    const updateInterval = setInterval(() => {
      // Try to find modal and update balance
      let modal: HTMLElement | null = document.querySelector('[data-rk]')?.querySelector('[role="dialog"]') as HTMLElement
      if (!modal) {
        modal = document.querySelector('[role="dialog"]') as HTMLElement
      }
      if (modal) {
        const usdcSpan = modal.querySelector('[data-usdc-value]') as HTMLElement
        if (usdcSpan) {
          const usdcDisplay = usdcLoading ? '...' : formatUSDC(usdcBalance)
          usdcSpan.textContent = `${usdcDisplay} USDC`
        }
      }
    }, 1000)

    return () => {
      observer.disconnect()
      clearInterval(updateInterval)
    }
  }, [isConnected, usdcBalance, usdcLoading])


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

        return (
          // Button that opens account modal - wallet icon only
          <button
            onClick={(e) => {
              openAccountModal()
              // Trigger balance injection after modal opens
              setTimeout(() => {
                injectUSDCBalance()
              }, 100)
              setTimeout(() => {
                injectUSDCBalance()
              }, 300)
              setTimeout(() => {
                injectUSDCBalance()
              }, 600)
            }}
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
