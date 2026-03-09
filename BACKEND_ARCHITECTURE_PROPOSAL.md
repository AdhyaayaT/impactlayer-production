# Backend Architecture Proposal

## Current Issues

### 1. **Wallet Management Confusion**
- Programs created with one wallet, but issuer stored as different address
- No centralized wallet management
- Users don't know which wallet owns what
- Balance tracking is scattered

### 2. **State Synchronization**
- Frontend relies on direct blockchain reads
- No caching or state management
- Wallet sessions lost on refresh
- No transaction history tracking

### 3. **Data Persistence**
- Verification service uses in-memory storage (lost on restart)
- No database for attendance records, confirmations, audits
- No user accounts or authentication

### 4. **Transaction Management**
- No transaction queue or retry logic
- No status tracking (pending, confirmed, failed)
- No notification system

---

## Proposed Backend Architecture

### Core Components

```
┌─────────────────────────────────────────────────────────────┐
│                    Backend API Server                       │
│                  (Node.js + Express)                        │
└─────────────────────────────────────────────────────────────┘
                            │
        ┌───────────────────┼───────────────────┐
        │                   │                   │
        ▼                   ▼                   ▼
┌──────────────┐   ┌──────────────┐   ┌──────────────┐
│  Database    │   │  Blockchain  │   │   Queue      │
│  (PostgreSQL)│   │   Service    │   │  (Redis/Bull)│
└──────────────┘   └──────────────┘   └──────────────┘
```

### 1. **Database Schema**

#### Users Table
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY,
  wallet_address VARCHAR(42) UNIQUE NOT NULL,
  email VARCHAR(255),
  role VARCHAR(50), -- TEACHER, PARENT, AUDITOR, PROGRAM_MANAGER, ADMIN
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

#### Programs Table
```sql
CREATE TABLE programs (
  id UUID PRIMARY KEY,
  program_id_on_chain BIGINT NOT NULL,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  location VARCHAR(255),
  issuer_wallet VARCHAR(42) NOT NULL,
  issuer_user_id UUID REFERENCES users(id),
  price_per_credit DECIMAL(18, 6),
  total_credits INTEGER,
  credits_issued INTEGER DEFAULT 0,
  credits_purchased INTEGER DEFAULT 0,
  credits_verified INTEGER DEFAULT 0,
  attendance_threshold INTEGER,
  semester_start_date TIMESTAMP,
  semester_end_date TIMESTAMP,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

#### Credits Table
```sql
CREATE TABLE credits (
  id UUID PRIMARY KEY,
  token_id BIGINT UNIQUE NOT NULL,
  program_id UUID REFERENCES programs(id),
  student_id VARCHAR(255),
  status VARCHAR(50), -- ISSUED, PURCHASED, VERIFIED, FAILED
  purchaser_wallet VARCHAR(42),
  purchaser_user_id UUID REFERENCES users(id),
  price DECIMAL(18, 6),
  purchase_time TIMESTAMP,
  verification_time TIMESTAMP,
  verified BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

#### Attendance Records Table
```sql
CREATE TABLE attendance_records (
  id UUID PRIMARY KEY,
  credit_id UUID REFERENCES credits(id),
  student_id VARCHAR(255) NOT NULL,
  program_id UUID REFERENCES programs(id),
  teacher_wallet VARCHAR(42),
  teacher_user_id UUID REFERENCES users(id),
  date DATE NOT NULL,
  present BOOLEAN NOT NULL,
  notes TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### Parent Confirmations Table
```sql
CREATE TABLE parent_confirmations (
  id UUID PRIMARY KEY,
  credit_id UUID REFERENCES credits(id),
  student_id VARCHAR(255) NOT NULL,
  parent_wallet VARCHAR(42),
  parent_user_id UUID REFERENCES users(id),
  confirmed BOOLEAN NOT NULL,
  confirmation_date DATE,
  sms_sent BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW()
);
```

#### Audit Reports Table
```sql
CREATE TABLE audit_reports (
  id UUID PRIMARY KEY,
  program_id UUID REFERENCES programs(id),
  auditor_wallet VARCHAR(42),
  auditor_user_id UUID REFERENCES users(id),
  attendance_rate DECIMAL(5, 2),
  audit_data JSONB,
  submitted_at TIMESTAMP DEFAULT NOW()
);
```

#### Transactions Table
```sql
CREATE TABLE transactions (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  type VARCHAR(50), -- PURCHASE, ISSUE, VERIFY, REFUND
  credit_id UUID REFERENCES credits(id),
  program_id UUID REFERENCES programs(id),
  tx_hash VARCHAR(66),
  status VARCHAR(50), -- PENDING, CONFIRMED, FAILED
  amount DECIMAL(18, 6),
  from_address VARCHAR(42),
  to_address VARCHAR(42),
  block_number BIGINT,
  created_at TIMESTAMP DEFAULT NOW(),
  confirmed_at TIMESTAMP
);
```

#### Oracle Verifications Table
```sql
CREATE TABLE oracle_verifications (
  id UUID PRIMARY KEY,
  token_id BIGINT NOT NULL,
  credit_id UUID REFERENCES credits(id),
  attendance_hash VARCHAR(66),
  parent_confirmation_hash VARCHAR(66),
  audit_hash VARCHAR(66),
  attendance_rate DECIMAL(5, 2),
  verified BOOLEAN DEFAULT false,
  tx_hash VARCHAR(66),
  block_number BIGINT,
  created_at TIMESTAMP DEFAULT NOW()
);
```

### 2. **Backend API Endpoints**

#### Authentication & Users
```
POST   /api/auth/connect-wallet     # Connect wallet, create/get user
GET    /api/users/me                 # Get current user
GET    /api/users/:wallet            # Get user by wallet
PUT    /api/users/me                 # Update user profile
```

#### Programs
```
GET    /api/programs                 # List all programs
GET    /api/programs/:id             # Get program details
POST   /api/programs                 # Create program (requires PROGRAM_MANAGER)
GET    /api/programs/:id/credits    # Get credits for program
GET    /api/programs/:id/progress   # Get program progress
```

#### Credits
```
GET    /api/credits                  # List user's credits
GET    /api/credits/:tokenId        # Get credit details
POST   /api/credits/:tokenId/purchase # Purchase credit
POST   /api/programs/:id/credits/issue # Issue credits (requires PROGRAM_MANAGER)
```

#### Verification
```
POST   /api/verification/attendance      # Record attendance (requires TEACHER)
GET    /api/verification/attendance/:studentId # Get attendance records
POST   /api/verification/parent-confirm # Parent confirmation (requires PARENT)
POST   /api/verification/audit          # Submit audit (requires AUDITOR)
GET    /api/verification/:tokenId       # Get verification status
POST   /api/verification/:tokenId/submit # Submit to blockchain
```

#### Transactions
```
GET    /api/transactions              # Get user's transactions
GET    /api/transactions/:txHash      # Get transaction details
POST   /api/transactions/:txHash/retry # Retry failed transaction
```

### 3. **Blockchain Service**

```typescript
class BlockchainService {
  // Contract interactions
  async createProgram(data: ProgramData): Promise<string>
  async purchaseCredit(tokenId: number): Promise<string>
  async issueCredits(programId: number, studentIds: string[]): Promise<string>
  async submitVerification(tokenId: number, data: VerificationData): Promise<string>
  
  // Read operations
  async getProgram(programId: number): Promise<Program>
  async getCreditInfo(tokenId: number): Promise<CreditInfo>
  async getVerification(tokenId: number): Promise<VerificationData>
  
  // Event listeners
  async listenToEvents(): Promise<void>
  async syncBlockchainState(): Promise<void>
}
```

### 4. **Transaction Queue**

```typescript
// Using Bull (Redis-based queue)
class TransactionQueue {
  async addTransaction(job: TransactionJob): Promise<void>
  async processTransactions(): Promise<void>
  async retryFailedTransactions(): Promise<void>
  async getTransactionStatus(txHash: string): Promise<TransactionStatus>
}
```

### 5. **Event Listener Service**

```typescript
// Listen to blockchain events and update database
class EventListenerService {
  async listenToProgramCreated(): Promise<void>
  async listenToCreditPurchased(): Promise<void>
  async listenToCreditVerified(): Promise<void>
  async listenToPaymentReleased(): Promise<void>
}
```

---

## Benefits

### 1. **Centralized State Management**
- Single source of truth (database)
- Blockchain as verification layer
- Fast queries without blockchain calls

### 2. **Better User Experience**
- Persistent sessions
- Transaction history
- Real-time updates via WebSockets
- Email/SMS notifications

### 3. **Reliability**
- Transaction retry logic
- Failed transaction handling
- State synchronization
- Backup and recovery

### 4. **Scalability**
- Database indexes for fast queries
- Caching layer (Redis)
- Queue system for async operations
- Horizontal scaling

### 5. **Security**
- API authentication
- Rate limiting
- Input validation
- SQL injection prevention

---

## Implementation Plan

### Phase 1: Core Backend (Week 1-2)
- [ ] Set up database schema
- [ ] Create basic API endpoints
- [ ] Implement user authentication
- [ ] Sync blockchain state to database

### Phase 2: Transaction Management (Week 2-3)
- [ ] Implement transaction queue
- [ ] Add retry logic
- [ ] Transaction status tracking
- [ ] Event listeners

### Phase 3: Verification System (Week 3-4)
- [ ] Migrate verification service to backend
- [ ] Database storage for attendance/confirmations/audits
- [ ] Oracle submission with queue

### Phase 4: Frontend Integration (Week 4-5)
- [ ] Update frontend to use backend API
- [ ] Remove direct blockchain calls from frontend
- [ ] Add transaction status UI
- [ ] Real-time updates

### Phase 5: Advanced Features (Week 5-6)
- [ ] Email/SMS notifications
- [ ] Analytics dashboard
- [ ] Reporting features
- [ ] Admin panel

---

## Tech Stack

- **Backend:** Node.js + Express + TypeScript
- **Database:** PostgreSQL
- **Queue:** Redis + Bull
- **Blockchain:** ethers.js
- **Authentication:** JWT + Wallet signatures
- **Real-time:** Socket.io
- **Notifications:** Twilio (SMS) + SendGrid (Email)

---

## Migration Strategy

1. **Keep existing contracts** - no changes needed
2. **Deploy backend alongside frontend**
3. **Gradually migrate endpoints** - start with read operations
4. **Add write operations** - queue transactions
5. **Deprecate direct blockchain calls** - move to backend

---

## Next Steps

1. **Set up database** - PostgreSQL with schema
2. **Create backend project** - Express + TypeScript
3. **Implement core endpoints** - Users, Programs, Credits
4. **Add blockchain service** - Contract interactions
5. **Set up event listeners** - Sync blockchain to database
6. **Update frontend** - Use backend API instead of direct calls
