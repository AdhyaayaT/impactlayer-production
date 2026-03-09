# ImpactLayer - Scenario Support Analysis

**Date:** March 7, 2024  
**Purpose:** Evaluate current app support for three real-world use cases

---

## Executive Summary

| Scenario | Support Level | Core Features | Missing Features |
|----------|--------------|---------------|------------------|
| **Scenario 1: Stay-in-School** | 🟢 **85% Supported** | ✅ Most features work | ⚠️ SMS, configurable threshold |
| **Scenario 2: Healthy Start** | 🟡 **60% Supported** | ✅ Basic structure | ❌ Digital ID, real-time map, mobile app |
| **Scenario 3: Clean Water** | 🔴 **30% Supported** | ✅ Program/payment structure | ❌ IoT, continuous monitoring, recurring payments |

---

## Scenario 1: "Stay-in-School" Program (Rural Nepal)

### Requirements
- **Goal**: Reduce dropout rate of girls in secondary school
- **Credit Definition**: 1 Credit = 1 Girl maintains **90% attendance** for a full semester
- **Donor Flow**: Purchase 100 Credits for $5,000 → Money in Smart Vault
- **Daily**: Teacher marks attendance on tablet
- **Weekly**: Parent receives text and confirms
- **Result**: 92/100 girls hit goal → $4,600 to school, $400 refunded

### ✅ What's Currently Supported

#### Core Infrastructure
- ✅ **Program Creation**: Program Manager can create "Stay-in-School" program
- ✅ **Credit Issuance**: Can issue 100 credits for 100 girls
- ✅ **Credit Purchase**: Donor can purchase 100 credits for $5,000 USDC
- ✅ **Smart Vault (Escrow)**: Funds held in smart contract escrow
- ✅ **Automatic Payment**: Contract releases payment on verification
- ✅ **Automatic Refund**: Contract refunds for failed outcomes

#### Verification Layers
- ✅ **Layer 1 - Teacher Attendance**: Teacher can record daily attendance via web interface
  - Current: Web form at `/verification/attendance`
  - Supports: Date, Present/Absent, Notes
  - Can record multiple dates at once
  
- ✅ **Layer 2 - Parent Confirmation**: Parent can confirm attendance
  - Current: Web interface at `/verification/parent-confirm`
  - Supports: Student ID, Program ID, Confirmation status, Notes
  
- ✅ **Layer 3 - Auditor Verification**: Auditor can submit reports
  - Current: Web interface at `/verification/audit`
  - Supports: Audit data, Findings, Recommendations

#### Payment & Refund
- ✅ **Partial Payment**: Contract can verify individual credits
- ✅ **Partial Refund**: Failed credits automatically refunded
- ✅ **USDC Payments**: Uses stablecoin (not volatile ETH)

### ⚠️ What's Partially Supported

#### Threshold Configuration
- ⚠️ **90% Threshold**: Currently hardcoded to **85%** in `VerificationOracle.sol`
  ```solidity
  uint256 public constant MIN_ATTENDANCE_THRESHOLD = 85; // 85% minimum
  ```
  - **Fix Needed**: Make threshold configurable per program
  - **Workaround**: Can modify contract constant, but not per-program

#### SMS Integration
- ⚠️ **Parent Text Messages**: Not implemented
  - Current: Parent must use web interface
  - **Fix Needed**: SMS gateway integration (Twilio, etc.)
  - **Workaround**: Parents can use mobile web browser

#### Tablet Interface
- ⚠️ **Teacher Tablet App**: Not a native app
  - Current: Web interface works on tablets
  - **Enhancement**: Could optimize for tablet, but web works

### ❌ What's Missing

#### Real-Time Tracking
- ❌ **Real-time Dashboard**: No live view of attendance percentages
- ❌ **Progress Tracking**: Can't see "X out of 100 girls at 90%+"

#### Semester Duration
- ❌ **Time-Based Verification**: No automatic "end of semester" trigger
- ❌ **Term Duration**: Program doesn't track semester start/end dates

### Implementation Status: **85% Supported**

**Can it work?** ✅ **YES** - With minor modifications:
1. Change threshold from 85% to 90% (or make configurable)
2. Add SMS integration for parents (or use mobile web)
3. Manual verification at end of semester (or automate with time-based logic)

---

## Scenario 2: "Healthy Start" Nutrition Initiative (Nairobi, Kenya)

### Requirements
- **Goal**: Ensure infants receive critical vaccinations
- **Credit Definition**: 1 Credit = 1 Infant receives **full vaccination schedule** in first year
- **Foundation Flow**: Puts $50,000 into ImpactLayer
- **Nurse Action**: Scans digital ID when giving vaccine
- **Auditor**: Randomly visits 5% of families to verify
- **Result**: Real-time map showing protected neighborhoods, pay only for verified vaccinations

### ✅ What's Currently Supported

#### Core Infrastructure
- ✅ **Program Creation**: Can create "Healthy Start" program
- ✅ **Credit Issuance**: Can issue credits for each infant
- ✅ **Credit Purchase**: Foundation can purchase credits with USDC
- ✅ **Escrow**: Funds held securely
- ✅ **Payment on Verification**: Automatic payment release

#### Verification Layers
- ✅ **Layer 1 - Nurse Recording**: Can use Teacher role to record vaccinations
  - Current: Web interface for attendance/events
  - Can adapt: Use "attendance" to mean "vaccination given"
  
- ✅ **Layer 3 - Auditor Verification**: Auditor can submit reports
  - Current: Full audit interface available
  - Supports: Random spot checks, findings, recommendations

#### Blockchain Storage
- ✅ **Immutable Records**: All data stored on blockchain
- ✅ **Transparency**: Public verification of outcomes

### ⚠️ What's Partially Supported

#### Digital ID Scanning
- ⚠️ **QR Code/Barcode Scanning**: Not implemented
  - Current: Manual entry of student/infant ID
  - **Fix Needed**: Mobile app with camera scanning
  - **Workaround**: Manual ID entry works but slower

#### Nurse Interface
- ⚠️ **Mobile-First Design**: Web interface not optimized for mobile
  - Current: Works on mobile but not ideal
  - **Enhancement**: Mobile-responsive design needed

#### Vaccination Schedule Tracking
- ⚠️ **Multi-Dose Tracking**: Current system tracks single events
  - Current: One "attendance" = one event
  - **Fix Needed**: Track vaccination schedule (dose 1, 2, 3, etc.)
  - **Workaround**: Create separate credits for each dose

### ❌ What's Missing

#### Real-Time Visualization
- ❌ **Real-Time Map**: No geographic visualization
  - Need: Map showing which neighborhoods are protected
  - **Fix Needed**: Integration with mapping service (Google Maps, Mapbox)
  - **Fix Needed**: Geographic data storage (lat/long per credit)

#### Digital ID System
- ❌ **Infant Digital ID**: No digital ID generation/management
  - Need: Unique QR code or digital ID per infant
  - **Fix Needed**: ID generation system
  - **Fix Needed**: ID-to-credit mapping

#### Random Sampling
- ❌ **5% Random Audit**: No automated random sampling
  - Current: Auditor manually selects families
  - **Fix Needed**: Algorithm to randomly select 5% for audit
  - **Fix Needed**: Ensure all selected are audited

#### Vaccination Schedule Logic
- ❌ **Schedule Validation**: No logic to verify "full schedule"
  - Need: Define what "full schedule" means (which vaccines, when)
  - Need: Track which vaccines given, which missing
  - **Fix Needed**: Vaccination schedule database and validation

### Implementation Status: **60% Supported**

**Can it work?** 🟡 **PARTIALLY** - Needs significant additions:
1. Mobile app for nurses with QR scanning
2. Digital ID generation and management
3. Vaccination schedule tracking system
4. Real-time map visualization
5. Random audit selection algorithm

---

## Scenario 3: "Clean Water" Maintenance Loop (Malawi)

### Requirements
- **Goal**: Keep water pumps functional (not just build and leave)
- **Credit Definition**: 1 Credit = 1 Water Pump provides clean water for **30 consecutive days**
- **Donor Flow**: Buy "Maintenance Credits" (not just building credits)
- **Sensor**: Smart sensor on pump sends signal every time water flows
- **Villagers**: Rate water quality once a month via simple app
- **Result**: Repairman gets steady monthly paycheck as long as pump works. Payment stops if broken for a week.

### ✅ What's Currently Supported

#### Core Infrastructure
- ✅ **Program Creation**: Can create "Clean Water Maintenance" program
- ✅ **Credit Issuance**: Can issue credits for each pump
- ✅ **Credit Purchase**: Donors can purchase maintenance credits
- ✅ **Escrow**: Funds held securely

#### Basic Verification
- ✅ **Villager Rating**: Can adapt Parent Confirmation for water quality rating
  - Current: Parent confirms attendance
  - Can adapt: Villager confirms water quality

### ⚠️ What's Partially Supported

#### Recurring Credits
- ⚠️ **Monthly Credits**: Current system is one-time per credit
  - Current: One credit = one verification event
  - **Fix Needed**: Recurring credit system (new credit every 30 days)
  - **Workaround**: Manually issue new credits monthly

#### Continuous Monitoring
- ⚠️ **30-Day Tracking**: No automatic 30-day window tracking
  - Current: Manual date tracking
  - **Fix Needed**: Time-based verification windows

### ❌ What's Missing

#### IoT Integration
- ❌ **Smart Sensor Integration**: No IoT device connection
  - Need: Sensor sends data to blockchain
  - **Fix Needed**: IoT API endpoint
  - **Fix Needed**: Device authentication
  - **Fix Needed**: Data validation from sensors

#### Continuous Flow Monitoring
- ❌ **Water Flow Detection**: No automatic flow detection
  - Need: Sensor detects water flow events
  - Need: Track consecutive days of flow
  - **Fix Needed**: Event stream processing
  - **Fix Needed**: Consecutive day counter

#### Recurring Payments
- ❌ **Monthly Paycheck System**: Current is one-time payment
  - Need: Continuous monthly payments as long as pump works
  - **Fix Needed**: Recurring payment contract
  - **Fix Needed**: Automatic credit issuance every 30 days
  - **Fix Needed**: Payment stops if pump broken for 7 days

#### Failure Detection
- ❌ **Automatic Failure Detection**: No automatic "pump broken" detection
  - Need: Detect if no flow for 7 days
  - **Fix Needed**: Time-based failure logic
  - **Fix Needed**: Automatic payment suspension

#### Simple Villager App
- ❌ **Villager Mobile App**: No simple app for villagers
  - Need: Very simple interface for monthly rating
  - **Fix Needed**: Mobile app (React Native/Flutter)
  - **Fix Needed**: Offline capability (poor connectivity areas)

### Implementation Status: **30% Supported**

**Can it work?** 🔴 **NO** - Requires major new features:
1. IoT sensor integration and API
2. Recurring payment system
3. Continuous monitoring logic
4. Failure detection and automatic suspension
5. Simple mobile app for villagers
6. Offline-capable app for poor connectivity

---

## Feature Gap Analysis

### Missing Features Across All Scenarios

#### High Priority
1. **Configurable Thresholds**: Make attendance/vaccination thresholds configurable per program
2. **SMS Integration**: Text message notifications for parents/villagers
3. **Mobile App**: Native mobile app for field workers (teachers, nurses, villagers)
4. **Real-Time Dashboards**: Live tracking of progress and outcomes
5. **Time-Based Verification**: Automatic verification at end of period (semester, 30 days, etc.)

#### Medium Priority
6. **Digital ID System**: QR code/barcode generation and scanning
7. **Geographic Visualization**: Maps showing program coverage
8. **Recurring Payments**: Support for continuous/recurring credit systems
9. **IoT Integration**: Connect smart sensors and devices
10. **Schedule Tracking**: Multi-step verification (vaccination schedules, etc.)

#### Low Priority
11. **Random Sampling**: Automated random audit selection
12. **Offline Capability**: App works without internet connection
13. **Multi-Language**: Support for local languages
14. **Voice Interface**: Voice commands for low-literacy users

---

## Recommendations

### For Scenario 1 (Stay-in-School)
**Priority: HIGH** - Very close to full support

**Quick Wins:**
1. Make threshold configurable (1-2 days)
2. Add SMS integration via Twilio (3-5 days)
3. Add progress dashboard (2-3 days)

**Timeline to Full Support: 1-2 weeks**

### For Scenario 2 (Healthy Start)
**Priority: MEDIUM** - Needs mobile app and digital IDs

**Required Work:**
1. Mobile app for nurses with QR scanning (2-3 weeks)
2. Digital ID generation system (1 week)
3. Vaccination schedule tracking (1-2 weeks)
4. Real-time map integration (1 week)
5. Random audit algorithm (2-3 days)

**Timeline to Full Support: 6-8 weeks**

### For Scenario 3 (Clean Water)
**Priority: LOW** - Requires IoT and recurring payments

**Required Work:**
1. IoT API and device integration (2-3 weeks)
2. Recurring payment system (2-3 weeks)
3. Continuous monitoring logic (1-2 weeks)
4. Failure detection system (1 week)
5. Simple villager app (2-3 weeks)
6. Offline capability (1-2 weeks)

**Timeline to Full Support: 10-14 weeks**

---

## Conclusion

### Current State
- ✅ **Scenario 1**: **85% supported** - Can work with minor modifications
- 🟡 **Scenario 2**: **60% supported** - Needs mobile app and digital IDs
- 🔴 **Scenario 3**: **30% supported** - Requires IoT and recurring payments

### Path Forward

**Phase 1: Complete Scenario 1 Support (1-2 weeks)**
- Configurable thresholds
- SMS integration
- Progress dashboard

**Phase 2: Add Scenario 2 Support (6-8 weeks)**
- Mobile app development
- Digital ID system
- Real-time mapping

**Phase 3: Add Scenario 3 Support (10-14 weeks)**
- IoT integration
- Recurring payments
- Continuous monitoring

### Recommendation

**Start with Scenario 1** - It's closest to full support and validates the core concept. Then expand to Scenario 2, and finally Scenario 3 as the platform matures.

---

**Document Version**: 1.0  
**Last Updated**: March 7, 2024
