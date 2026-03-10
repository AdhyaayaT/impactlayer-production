'use client'

import Link from 'next/link'
import { 
  Layers, 
  Shield, 
  Users, 
  CheckCircle, 
  Code, 
  Zap,
  ArrowRight,
  FileText,
  Database,
  Smartphone,
  Globe,
  Info
} from 'lucide-react'

export default function DocumentationPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Table of Contents */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
            <FileText className="h-6 w-6 text-blue-600" />
            Table of Contents
          </h2>
          <ul className="space-y-2 text-gray-700">
            <li><a href="#overview" className="text-blue-600 hover:underline">1. Overview</a></li>
            <li><a href="#scenarios" className="text-blue-600 hover:underline">2. Use Cases & Scenarios</a></li>
            <li><a href="#how-it-works" className="text-blue-600 hover:underline">3. How It Works</a></li>
            <li><a href="#verification" className="text-blue-600 hover:underline">4. Verification System</a></li>
            <li><a href="#smart-contracts" className="text-blue-600 hover:underline">5. Smart Contracts</a></li>
            <li><a href="#api" className="text-blue-600 hover:underline">6. API Reference</a></li>
            <li><a href="#getting-started" className="text-blue-600 hover:underline">7. Getting Started</a></li>
          </ul>
        </div>

        {/* Overview Section */}
        <section id="overview" className="bg-white rounded-lg shadow-md p-8 mb-8">
          <h2 className="text-3xl font-bold mb-4 flex items-center gap-3">
            <Info className="h-8 w-8 text-blue-600" />
            1. Overview
          </h2>
          <div className="prose max-w-none">
            <p className="text-gray-700 text-lg mb-4">
              ImpactLayer is a blockchain-based marketplace that enables transparent, outcome-based financing 
              for social impact programs. Instead of traditional upfront funding, donors purchase "Impact Credits" 
              that represent verifiable outcomes, ensuring funds are only released when results are achieved.
            </p>
            <div className="bg-blue-50 border-l-4 border-blue-500 p-4 my-6">
              <p className="text-blue-800 font-semibold mb-2">Key Benefits:</p>
              <ul className="list-disc list-inside text-blue-700 space-y-1">
                <li>Transparency: All transactions and verifications are recorded on-chain</li>
                <li>Accountability: Funds are held in escrow until outcomes are verified</li>
                <li>Efficiency: Automated payment release reduces administrative overhead</li>
                <li>Trust: Multi-layer verification ensures accurate outcome reporting</li>
              </ul>
            </div>
          </div>
        </section>

        {/* Scenarios Section */}
        <section id="scenarios" className="bg-white rounded-lg shadow-md p-8 mb-8">
          <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
            <Globe className="h-8 w-8 text-blue-600" />
            2. Use Cases & Scenarios
          </h2>
          
          <div className="space-y-8">
            {/* Scenario 1 */}
            <div className="border-l-4 border-green-500 pl-6">
              <h3 className="text-2xl font-semibold mb-3 text-green-700">Scenario 1: Stay-in-School Program</h3>
              <div className="space-y-3 text-gray-700">
                <p><strong>Location:</strong> Rural Nepal</p>
                <p><strong>Goal:</strong> Reducing the high dropout rate of girls in secondary school</p>
                <p><strong>Problem:</strong> Donors worry that money sent to schools is spent on administration rather than keeping kids in desks</p>
                <p><strong>Impact Credit:</strong> 1 Credit = 1 Girl maintains 90% attendance for a full semester</p>
                <div className="bg-green-50 p-4 rounded mt-4">
                  <p className="font-semibold mb-2">How it Works:</p>
                  <ul className="list-disc list-inside space-y-1 text-sm">
                    <li>A donor purchases 100 Credits for $5,000 (money sits in Smart Vault)</li>
                    <li>Teacher taps a tablet daily to mark attendance</li>
                    <li>Parent receives weekly SMS and confirms their daughter was in school</li>
                    <li>At end of term: 92 girls hit the goal → $4,600 sent to school</li>
                    <li>Remaining $400 automatically refunded to donor</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Scenario 2 */}
            <div className="border-l-4 border-blue-500 pl-6">
              <h3 className="text-2xl font-semibold mb-3 text-blue-700">Scenario 2: Healthy Start Nutrition Initiative</h3>
              <div className="space-y-3 text-gray-700">
                <p><strong>Location:</strong> Urban Slums in Nairobi, Kenya</p>
                <p><strong>Goal:</strong> Ensuring infants receive critical vaccinations and nutrition check-ups</p>
                <p><strong>Problem:</strong> International health organizations struggle to verify if "mobile clinics" are actually visiting families</p>
                <p><strong>Impact Credit:</strong> 1 Credit = 1 Infant receives their full schedule of basic vaccinations in their first year</p>
                <div className="bg-blue-50 p-4 rounded mt-4">
                  <p className="font-semibold mb-2">How it Works:</p>
                  <ul className="list-disc list-inside space-y-1 text-sm">
                    <li>Philanthropic Foundation puts $50,000 into ImpactLayer system</li>
                    <li>Nurse scans digital ID when giving a vaccine</li>
                    <li>Third-Party Auditor randomly visits 5% of families to verify treatment</li>
                    <li>Foundation sees real-time map of protected neighborhoods</li>
                    <li>Payment only released for successful, verified vaccinations</li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Scenario 3 */}
            <div className="border-l-4 border-purple-500 pl-6">
              <h3 className="text-2xl font-semibold mb-3 text-purple-700">Scenario 3: Clean Water Maintenance Loop</h3>
              <div className="space-y-3 text-gray-700">
                <p><strong>Location:</strong> Remote villages in Malawi</p>
                <p><strong>Goal:</strong> Keeping water pumps functional (not just building them and leaving)</p>
                <p><strong>Problem:</strong> 40% of water pumps break within a year because there is no incentive to fix them</p>
                <p><strong>Impact Credit:</strong> 1 Credit = 1 Water Pump provides clean water for 30 consecutive days</p>
                <div className="bg-purple-50 p-4 rounded mt-4">
                  <p className="font-semibold mb-2">How it Works:</p>
                  <ul className="list-disc list-inside space-y-1 text-sm">
                    <li>Donors buy "Maintenance Credits" instead of just "Building Credits"</li>
                    <li>Smart Sensor on pump sends signal to blockchain every time water flows</li>
                    <li>Local Villagers use simple app to rate water quality once a month</li>
                    <li>Repairman gets steady monthly paycheck as long as pump keeps working</li>
                    <li>If pump breaks for a week, payment stops automatically</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section id="how-it-works" className="bg-white rounded-lg shadow-md p-8 mb-8">
          <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
            <Zap className="h-8 w-8 text-blue-600" />
            3. How It Works
          </h2>
          
          <div className="space-y-6">
            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                <span className="text-blue-600 font-bold text-lg">1</span>
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Program Creation</h3>
                <p className="text-gray-700">
                  Program managers create impact programs on the blockchain, defining the outcome criteria, 
                  price per credit, and verification requirements. Each program is assigned a unique ID and 
                  stored as an ERC721-compatible smart contract.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                <span className="text-green-600 font-bold text-lg">2</span>
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Credit Issuance</h3>
                <p className="text-gray-700">
                  Credits are issued as NFTs (ERC721 tokens) representing individual outcomes. Each credit 
                  is linked to a specific program and student/beneficiary. Credits start in "Issued" status 
                  and are available for purchase.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                <span className="text-purple-600 font-bold text-lg">3</span>
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Credit Purchase</h3>
                <p className="text-gray-700">
                  Donors purchase credits using USDC (ERC20 stablecoin). Funds are held in escrow in the 
                  smart contract. Credits can be purchased individually or in batches. Upon purchase, the 
                  NFT is transferred to the donor's wallet.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center">
                <span className="text-orange-600 font-bold text-lg">4</span>
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Outcome Verification</h3>
                <p className="text-gray-700">
                  Multi-layer verification system collects evidence of outcomes:
                  <ul className="list-disc list-inside mt-2 space-y-1 text-sm">
                    <li>Primary data collection (teacher/nurse/sensor records)</li>
                    <li>Parent/beneficiary confirmation</li>
                    <li>Third-party audit verification</li>
                  </ul>
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <div className="flex-shrink-0 w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                <span className="text-red-600 font-bold text-lg">5</span>
              </div>
              <div>
                <h3 className="text-xl font-semibold mb-2">Payment Release or Refund</h3>
                <p className="text-gray-700">
                  Once verification is complete, the smart contract automatically:
                  <ul className="list-disc list-inside mt-2 space-y-1 text-sm">
                    <li><strong>If verified:</strong> Releases payment to program operator</li>
                    <li><strong>If failed:</strong> Refunds donor automatically</li>
                  </ul>
                  All transactions are transparent and recorded on-chain.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Verification System Section */}
        <section id="verification" className="bg-white rounded-lg shadow-md p-8 mb-8">
          <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
            <Shield className="h-8 w-8 text-blue-600" />
            4. Verification System
          </h2>
          
          <p className="text-gray-700 mb-6">
            ImpactLayer uses a four-layer verification system to ensure accuracy and transparency:
          </p>

          <div className="space-y-4">
            <div className="flex items-start gap-4 p-4 bg-blue-50 rounded-lg">
              <div className="flex-shrink-0 w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                <span className="text-blue-600 font-semibold">1</span>
              </div>
              <div>
                <h3 className="font-semibold text-lg mb-1">Primary Data Collection</h3>
                <p className="text-sm text-gray-600">
                  Teachers, nurses, or sensors record daily activities (attendance, vaccinations, water flow). 
                  Data is stored securely and linked to specific credits.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-4 bg-green-50 rounded-lg">
              <div className="flex-shrink-0 w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                <span className="text-green-600 font-semibold">2</span>
              </div>
              <div>
                <h3 className="font-semibold text-lg mb-1">Parent/Beneficiary Confirmation</h3>
                <p className="text-sm text-gray-600">
                  Parents or beneficiaries verify outcomes via SMS or mobile app. This adds a layer of 
                  accountability and ensures data accuracy.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-4 bg-purple-50 rounded-lg">
              <div className="flex-shrink-0 w-8 h-8 bg-purple-100 rounded-full flex items-center justify-center">
                <span className="text-purple-600 font-semibold">3</span>
              </div>
              <div>
                <h3 className="font-semibold text-lg mb-1">Independent Audits</h3>
                <p className="text-sm text-gray-600">
                  Third-party auditors perform random spot checks (typically 5% of cases) to verify 
                  outcomes independently. Audit reports are recorded on-chain.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 p-4 bg-orange-50 rounded-lg">
              <div className="flex-shrink-0 w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
                <span className="text-orange-600 font-semibold">4</span>
              </div>
              <div>
                <h3 className="font-semibold text-lg mb-1">Blockchain Verification</h3>
                <p className="text-sm text-gray-600">
                  All verification data is hashed and stored on-chain, creating an immutable record. 
                  Smart contracts automatically process verification results and trigger payments.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Smart Contracts Section */}
        <section id="smart-contracts" className="bg-white rounded-lg shadow-md p-8 mb-8">
          <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
            <Code className="h-8 w-8 text-blue-600" />
            5. Smart Contracts
          </h2>
          
          <div className="space-y-6">
            <div>
              <h3 className="text-xl font-semibold mb-3">ImpactCreditUSDC Contract</h3>
              <p className="text-gray-700 mb-4">
                The main smart contract that manages impact credits as ERC721 NFTs and handles USDC payments.
              </p>
              
              <div className="bg-gray-50 p-4 rounded-lg mb-4">
                <h4 className="font-semibold mb-2">Key Functions:</h4>
                <ul className="list-disc list-inside space-y-1 text-sm text-gray-700">
                  <li><code className="bg-gray-200 px-1 rounded">createProgram()</code> - Create a new impact program</li>
                  <li><code className="bg-gray-200 px-1 rounded">issueCredits()</code> - Issue credits for a program</li>
                  <li><code className="bg-gray-200 px-1 rounded">purchaseCredit()</code> - Purchase a single credit</li>
                  <li><code className="bg-gray-200 px-1 rounded">batchPurchaseCredits()</code> - Purchase multiple credits at once</li>
                  <li><code className="bg-gray-200 px-1 rounded">verifyCredit()</code> - Verify that an outcome was achieved</li>
                  <li><code className="bg-gray-200 px-1 rounded">refundCredit()</code> - Refund a failed credit</li>
                </ul>
              </div>

              <div className="bg-gray-50 p-4 rounded-lg">
                <h4 className="font-semibold mb-2">Credit Statuses:</h4>
                <ul className="space-y-2 text-sm text-gray-700">
                  <li><strong>Issued (0):</strong> Credit created but not yet purchased</li>
                  <li><strong>Purchased (1):</strong> Credit purchased, funds in escrow</li>
                  <li><strong>Verified (2):</strong> Outcome verified, payment released</li>
                  <li><strong>Failed (3):</strong> Outcome not achieved, refund initiated</li>
                </ul>
              </div>
            </div>

            <div>
              <h3 className="text-xl font-semibold mb-3">Contract Address</h3>
              <p className="text-gray-700 text-sm">
                The contract address is configured via environment variables. For local development, 
                deploy using Hardhat and update <code className="bg-gray-200 px-1 rounded">NEXT_PUBLIC_IMPACT_CREDIT_USDC_ADDRESS</code>.
              </p>
            </div>
          </div>
        </section>

        {/* API Reference Section */}
        <section id="api" className="bg-white rounded-lg shadow-md p-8 mb-8">
          <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
            <Database className="h-8 w-8 text-blue-600" />
            6. API Reference
          </h2>
          
          <div className="space-y-6">
            <div>
              <h3 className="text-xl font-semibold mb-3">Verification Service API</h3>
              <p className="text-gray-700 mb-4">
                The verification service runs on <code className="bg-gray-200 px-1 rounded">http://localhost:3001</code> 
                and provides REST endpoints for program and verification management.
              </p>

              <div className="space-y-4">
                <div className="border-l-4 border-blue-500 pl-4">
                  <h4 className="font-semibold mb-2">Program Management</h4>
                  <ul className="space-y-2 text-sm text-gray-700">
                    <li><code className="bg-gray-200 px-1 rounded">GET /api/programs</code> - List all programs</li>
                    <li><code className="bg-gray-200 px-1 rounded">GET /api/programs/:id</code> - Get program details</li>
                    <li><code className="bg-gray-200 px-1 rounded">POST /api/programs/:programId/images</code> - Upload program images</li>
                    <li><code className="bg-gray-200 px-1 rounded">GET /api/programs/:programId/images</code> - Get program images</li>
                  </ul>
                </div>

                <div className="border-l-4 border-green-500 pl-4">
                  <h4 className="font-semibold mb-2">Student Management</h4>
                  <ul className="space-y-2 text-sm text-gray-700">
                    <li><code className="bg-gray-200 px-1 rounded">POST /api/students/generate-ids</code> - Generate student IDs for a program</li>
                    <li><code className="bg-gray-200 px-1 rounded">GET /api/students/program/:programId</code> - Get students for a program</li>
                  </ul>
                </div>

                <div className="border-l-4 border-purple-500 pl-4">
                  <h4 className="font-semibold mb-2">Verification</h4>
                  <ul className="space-y-2 text-sm text-gray-700">
                    <li><code className="bg-gray-200 px-1 rounded">POST /api/attendance/record</code> - Record attendance</li>
                    <li><code className="bg-gray-200 px-1 rounded">POST /api/attendance/parent-confirm</code> - Parent confirmation</li>
                    <li><code className="bg-gray-200 px-1 rounded">POST /api/attendance/audit</code> - Submit audit report</li>
                    <li><code className="bg-gray-200 px-1 rounded">GET /api/attendance/student/:studentId</code> - Get attendance records</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Getting Started Section */}
        <section id="getting-started" className="bg-white rounded-lg shadow-md p-8 mb-8">
          <h2 className="text-3xl font-bold mb-6 flex items-center gap-3">
            <Smartphone className="h-8 w-8 text-blue-600" />
            7. Getting Started
          </h2>
          
          <div className="space-y-6">
            <div>
              <h3 className="text-xl font-semibold mb-3">Prerequisites</h3>
              <ul className="list-disc list-inside space-y-2 text-gray-700">
                <li>Node.js 18+ and npm</li>
                <li>PostgreSQL database</li>
                <li>MetaMask or compatible Web3 wallet</li>
                <li>Hardhat for local blockchain development</li>
              </ul>
            </div>

            <div>
              <h3 className="text-xl font-semibold mb-3">Setup Steps</h3>
              <ol className="list-decimal list-inside space-y-3 text-gray-700">
                <li>
                  <strong>Clone and install dependencies:</strong>
                  <pre className="bg-gray-100 p-3 rounded mt-2 text-sm overflow-x-auto">
{`npm install
cd frontend && npm install
cd ../verification-service && npm install`}
                  </pre>
                </li>
                <li>
                  <strong>Set up environment variables:</strong>
                  <p className="text-sm mt-1">Configure <code className="bg-gray-200 px-1 rounded">.env.local</code> files with contract addresses and API URLs.</p>
                </li>
                <li>
                  <strong>Start local blockchain:</strong>
                  <pre className="bg-gray-100 p-3 rounded mt-2 text-sm overflow-x-auto">
{`npx hardhat node`}
                  </pre>
                </li>
                <li>
                  <strong>Deploy contracts:</strong>
                  <pre className="bg-gray-100 p-3 rounded mt-2 text-sm overflow-x-auto">
{`npx hardhat run scripts/deploy-all.ts --network localhost`}
                  </pre>
                </li>
                <li>
                  <strong>Start services:</strong>
                  <pre className="bg-gray-100 p-3 rounded mt-2 text-sm overflow-x-auto">
{`# Terminal 1: Frontend
cd frontend && npm run dev

# Terminal 2: Verification Service
cd verification-service && npm run dev`}
                  </pre>
                </li>
              </ol>
            </div>

            <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded">
              <p className="text-blue-800 font-semibold mb-2">💡 Tip</p>
              <p className="text-blue-700 text-sm">
                Make sure your wallet is connected to the Hardhat local network (Chain ID: 31337) 
                and you have test USDC tokens. You can mint test USDC using the deployment scripts.
              </p>
            </div>
          </div>
        </section>

        {/* Navigation Links */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-8">
          <div className="flex flex-col sm:flex-row gap-4 justify-between">
            <Link 
              href="/"
              className="flex items-center gap-2 text-blue-600 hover:text-blue-700 font-semibold"
            >
              <ArrowRight className="h-4 w-4 rotate-180" />
              Back to Programs
            </Link>
            <Link 
              href="/programs/manage"
              className="flex items-center gap-2 text-blue-600 hover:text-blue-700 font-semibold"
            >
              Create a Program
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
