# ImpactLayer Frontend Features Guide

## 🎨 Overview

The ImpactLayer frontend is a modern, responsive web application built with Next.js 14, React, and TailwindCSS. It provides a complete marketplace interface for browsing, purchasing, and tracking impact credits.

## 📍 Access the Frontend

**URL**: http://localhost:3000

## 🎯 Main Features

### 1. **Homepage Dashboard** (`/`)

#### Header Section
- **ImpactLayer Branding**: Logo and tagline
- **Wallet Connection**: RainbowKit ConnectButton for MetaMask/wallet connection
- Clean, professional header with shadow and border

#### Dashboard Statistics (4 Key Metrics)
- **Total Credits Issued**: 2,500 credits
- **Credits Verified**: 1,850 credits (with +8% change indicator)
- **Funds Escrowed**: Real-time ETH balance from smart contract (or 0 ETH if not connected)
- **Children Supported**: 1,850 children

Each stat card includes:
- Icon (Users, CheckCircle, DollarSign, TrendingUp)
- Large number display
- Percentage change indicator (green for positive)
- Responsive grid layout (1 column mobile, 2 tablet, 4 desktop)

#### Programs Marketplace Section
- **Section Header**: "Available Programs" with description
- **Program Cards**: Display available impact programs
- **Wallet Gate**: Shows "Please connect your wallet" message when not connected

### 2. **Program Card Component**

Each program card displays:

**Program Information:**
- Program name (e.g., "Rural Education Continuity Program")
- Description
- Location icon with country name (Nepal)
- Price per credit ($30)
- Total credits issued
- Credits verified with percentage

**Visual Elements:**
- Progress bar showing purchase progress (credits purchased / credits issued)
- Hover effect (shadow increases on hover)
- Clean white card with rounded corners

**Action Button:**
- "Purchase Credits" button
- Blue gradient background
- Hover state transition
- Opens purchase modal

### 3. **Credit Purchase Modal**

**Features:**
- Overlay modal with semi-transparent background
- Close button (X icon)
- Quantity input (number field)
- Price display:
  - Price per credit: $30
  - Total calculation (quantity × $30)
- Transaction status:
  - "Processing..." during transaction
  - Success message when complete
- Action buttons:
  - Cancel (gray border)
  - Purchase (blue, disabled during processing)

**Smart Contract Integration:**
- Uses Wagmi hooks for contract interaction
- `writeContract` for purchase transaction
- `useWaitForTransactionReceipt` for transaction status
- Converts price to wei for blockchain transaction

### 4. **Verification Status Page** (`/verification`)

#### Credit Verification Checker
- Token ID input field
- "Check Status" button
- Fetches verification data from oracle API

#### Verification Status Display
- Status icon (CheckCircle for verified, Clock for pending)
- Token ID display
- Status text (Verified/Pending)
- Attendance rate percentage
- Threshold display (85%)

#### Verification Layers Explanation
Visual guide showing 4-layer verification system:

1. **School Attendance Records**
   - Teachers record daily attendance digitally
   - Numbered badge (1)

2. **Parent Confirmation**
   - Parents verify via SMS or mobile app
   - Numbered badge (2)

3. **Independent Audits**
   - Third-party partners perform random spot checks
   - Numbered badge (3)

4. **Oracle Submission**
   - Verified data hashed and submitted to blockchain
   - Numbered badge (4)

## 🎨 Design Features

### Color Scheme
- **Primary Blue**: #0ea5e9 (blue-500)
- **Background**: Gradient from blue-50 to indigo-100
- **Cards**: White with shadow
- **Text**: Gray scale (gray-900, gray-600, gray-500)
- **Success**: Green (green-600, green-50)
- **Pending**: Yellow (yellow-600)

### Typography
- **Headings**: Bold, large sizes (text-2xl, text-3xl)
- **Body**: Regular weight, readable sizes
- **Labels**: Medium weight, smaller sizes

### Responsive Design
- Mobile-first approach
- Breakpoints: sm (640px), md (768px), lg (1024px)
- Grid layouts adapt to screen size
- Cards stack on mobile, grid on desktop

### Interactive Elements
- Hover effects on buttons and cards
- Transition animations
- Disabled states for buttons
- Loading states during transactions
- Success/error feedback

## 🔌 Integration Points

### Wallet Connection (RainbowKit)
- Supports multiple wallets (MetaMask, WalletConnect, etc.)
- Network switching
- Account display
- Connection status management

### Smart Contract Integration (Wagmi)
- Read contract data (escrow balance, program info)
- Write contract functions (purchase credits)
- Transaction status tracking
- Real-time updates

### API Integration
- Verification service API (`http://localhost:3001`)
- REST endpoints for verification data
- Error handling

## 🚀 User Flow

1. **Landing**: User sees dashboard stats and programs
2. **Connect Wallet**: Click "Connect Wallet" button
3. **Browse Programs**: View available impact programs
4. **Select Program**: Click "Purchase Credits" on a program card
5. **Purchase**: Enter quantity, review price, confirm purchase
6. **Transaction**: Wait for blockchain confirmation
7. **Verification**: Check verification status on `/verification` page

## 📱 Pages Structure

```
/ (Home)
├── Header (with wallet connection)
├── Dashboard Stats (4 cards)
└── Programs Section
    └── Program Cards
        └── Purchase Modal (when clicked)

/verification
├── Header
├── Verification Checker
├── Status Display
└── Verification Layers Guide
```

## 🛠️ Technical Stack

- **Framework**: Next.js 14 (App Router)
- **UI Library**: React 18
- **Styling**: TailwindCSS
- **Web3**: Wagmi v2, RainbowKit
- **Icons**: Lucide React
- **Type Safety**: TypeScript

## 🎯 Key Components

1. **DashboardStats**: Displays platform metrics
2. **ProgramCard**: Shows program information and purchase option
3. **CreditPurchaseModal**: Handles credit purchase flow
4. **VerificationPage**: Shows verification status and layers

## 💡 Future Enhancements

- Program creation interface for NGOs
- Credit issuance interface
- Transaction history
- Impact visualization charts
- Filter and search for programs
- Program details page
- User profile/dashboard
- Notification system
