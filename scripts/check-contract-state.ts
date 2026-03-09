import { ethers } from 'ethers'
import * as dotenv from 'dotenv'

dotenv.config()

async function main() {
  const provider = new ethers.JsonRpcProvider('http://127.0.0.1:8545')
  const contractAddress = process.env.IMPACT_CREDIT_USDC_ADDRESS || process.env.NEXT_PUBLIC_IMPACT_CREDIT_USDC_ADDRESS
  
  if (!contractAddress) {
    console.error('❌ Contract address not found in env')
    process.exit(1)
  }

  console.log('📋 Checking contract state...')
  console.log('Contract address:', contractAddress)

  // Get contract ABI (minimal for what we need)
  // Note: _programIdCounter is private, so we need to try reading programs mapping directly
  const abi = [
    'function getProgram(uint256) view returns (tuple(uint256 id, string name, string description, string location, address issuer, uint256 pricePerCredit, uint256 totalCredits, uint256 creditsIssued, uint256 creditsPurchased, uint256 creditsVerified, bool active))',
    'function programs(uint256) view returns (tuple(uint256 id, string name, string description, string location, address issuer, uint256 pricePerCredit, uint256 totalCredits, uint256 creditsIssued, uint256 creditsPurchased, uint256 creditsVerified, bool active))',
  ]

  const contract = new ethers.Contract(contractAddress, abi, provider)

  try {
    // Try to find programs by checking sequentially
    // Since _programIdCounter is private, we'll try reading programs until we hit an error
    console.log('\n🔍 Scanning for programs...\n')
    
    let foundPrograms = 0
    const maxCheck = 100 // Safety limit
    
    for (let i = 0; i < maxCheck; i++) {
      try {
        const program = await contract.getProgram(i)
        
        // Check if program is valid (has a name and is active)
        if (program.name && program.name.length > 0) {
          foundPrograms++
          console.log(`✅ Program ${i}:`)
          console.log(`  ID: ${program.id.toString()}`)
          console.log(`  Name: ${program.name}`)
          console.log(`  Description: ${program.description}`)
          console.log(`  Location: ${program.location}`)
          console.log(`  Issuer: ${program.issuer}`)
          console.log(`  Price: ${ethers.formatUnits(program.pricePerCredit, 6)} USDC`)
          console.log(`  Total Credits: ${program.totalCredits.toString()}`)
          console.log(`  Active: ${program.active}`)
          console.log('')
        } else {
          // Empty program, likely end of list
          break
        }
      } catch (error: any) {
        // If we get an error, we've likely reached the end
        if (i === 0) {
          console.log('⚠️  No programs found. Create a program first.')
        }
        break
      }
    }
    
    console.log(`\n📊 Total programs found: ${foundPrograms}`)
  } catch (error: any) {
    console.error('❌ Error:', error.message)
    if (error.message.includes('network')) {
      console.error('💡 Make sure Hardhat node is running: npx hardhat node')
    }
  }
}

main().catch(console.error)
