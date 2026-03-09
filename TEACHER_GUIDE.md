# 👨‍🏫 Teacher Portal Guide

## Overview
Teachers use the portal to record daily student attendance, which forms **Layer 1** of the multi-layer verification system for impact credits.

---

## 🚀 Getting Started

### Step 1: Get Teacher Role Assigned

**Option A: Using Admin Portal (Recommended)**
1. Connect as **Admin** wallet:
   - Address: `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266`
   - Private Key: `0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80`
2. Navigate to: **http://localhost:3000/admin/roles**
3. Enter your wallet address (the one you want to use as Teacher)
4. Select **"Teacher"** from the role dropdown
5. Click **"Assign Role"**
6. Confirm the transaction in MetaMask

**Option B: Using Pre-configured Test Account**
- The test account already has Teacher role:
  - Address: `0x70997970C51812dc3A010C7d01b50e0d17dc79C8`
  - Private Key: `0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d2`
- Import this account into MetaMask to use it directly

### Step 2: Connect Your Wallet
1. Open the portal: **http://localhost:3000**
2. Click **"Connect Wallet"** (top right)
3. Select your Teacher account in MetaMask
4. Approve the connection

---

## 📝 Recording Attendance

### Access the Attendance Page
1. Navigate to: **http://localhost:3000/verification/attendance**
   - Or click **"Verification"** in the header → **"Attendance Recording"**

### Record Attendance Steps

1. **Select Program**
   - Choose the program from the dropdown
   - Only active programs are shown

2. **Enter Student ID**
   - Enter a unique student identifier (e.g., `STU-001`, `STU-002`)
   - This links the attendance record to a specific student

3. **Add Attendance Records**
   - Click **"Add Record"** button
   - For each record, fill in:
     - **Date**: Select the date of attendance
     - **Status**: Choose "Present" or "Absent"
     - **Notes** (optional): Add any additional context
   - You can add multiple records at once (e.g., for a week)

4. **Submit**
   - Click **"Submit Attendance"**
   - Confirm the transaction in MetaMask (if required)
   - Wait for success confirmation

### Example Attendance Record
```
Program: Program #0 (Rural Education)
Student ID: STU-001
Records:
  - Date: 2024-01-15, Status: Present, Notes: "On time"
  - Date: 2024-01-16, Status: Present, Notes: "Late by 10 minutes"
  - Date: 2024-01-17, Status: Absent, Notes: "Sick leave"
```

---

## 🔐 Access Control

### Who Can Record Attendance?
- ✅ **Teachers** (Role = 1)
- ✅ **Administrators** (Role = 5)
- ❌ Parents, Auditors, Program Managers cannot record attendance

### What Happens If You Don't Have Access?
- You'll see an **"Access Restricted"** message
- The page will show your current role
- Contact an administrator to assign you the Teacher role

---

## 📊 What Teachers Can Do

### ✅ Available Features
1. **Record Daily Attendance**
   - Submit attendance records for students
   - Track present/absent status
   - Add notes for context

2. **View Programs**
   - Browse available programs
   - See program details

3. **View Verification Hub**
   - Access the verification dashboard
   - See the multi-layer verification system

### ❌ Not Available to Teachers
- Cannot create programs (Program Manager only)
- Cannot confirm attendance (Parent only)
- Cannot submit audits (Auditor only)
- Cannot manage roles (Admin only)

---

## 🔄 Workflow Example

### Daily Routine
1. **Morning**: Connect wallet as Teacher
2. **During Class**: Record attendance for each student
3. **Submit**: Submit all records at once or individually
4. **Verify**: Check success message

### Weekly Routine
1. Record attendance daily
2. Review records at end of week
3. Ensure all students have records

---

## 🐛 Troubleshooting

### "Access Restricted" Error
- **Problem**: Your wallet doesn't have Teacher role
- **Solution**: 
  1. Check your role at `/admin/roles` (if you're admin)
  2. Ask an admin to assign you Teacher role
  3. Make sure you're connected with the correct wallet

### "No Programs Available"
- **Problem**: No programs have been created yet
- **Solution**: Ask a Program Manager to create a program first

### "Failed to Submit Attendance"
- **Problem**: Network or contract error
- **Solution**:
  1. Check Hardhat node is running: `lsof -ti:8545`
  2. Check you're on the correct network (Hardhat Local, Chain ID: 31337)
  3. Try refreshing the page
  4. Check browser console for errors

### "Verification API Error"
- **Problem**: Backend verification service not running
- **Solution**: 
  1. Check if verification service is running on port 3001
  2. Start it if needed: `cd verification-service && npm start`

---

## 📱 Quick Reference

### Teacher Account (Pre-configured)
```
Address: 0x70997970C51812dc3A010C7d01b50e0d17dc79C8
Private Key: 0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d2
Role: Teacher (already assigned)
```

### Key URLs
- **Homepage**: http://localhost:3000
- **Attendance Recording**: http://localhost:3000/verification/attendance
- **Verification Hub**: http://localhost:3000/verification
- **Role Management** (Admin only): http://localhost:3000/admin/roles

### Role Values
- `0` = No Role
- `1` = Teacher ✅
- `2` = Parent
- `3` = Auditor
- `4` = Program Manager
- `5` = Admin

---

## 💡 Best Practices

1. **Consistent Student IDs**: Use the same ID format for each student (e.g., `STU-001`)
2. **Daily Records**: Record attendance daily, not in bulk
3. **Clear Notes**: Add notes for absences or special circumstances
4. **Verify Before Submit**: Double-check dates and statuses before submitting
5. **Keep Records**: The system stores records, but keep your own backup

---

## 🎯 Next Steps After Recording

After you record attendance:
1. **Parents** can confirm attendance via `/verification/parent-confirm`
2. **Auditors** can review and submit audit reports via `/verification/audit`
3. **Verification Dashboard** shows all layers of verification for each credit

---

## 📞 Need Help?

- **Role Issues**: Contact Admin at `/admin/roles`
- **Technical Issues**: Check browser console and Hardhat node logs
- **Questions**: Refer to `TESTING_GUIDE.md` for detailed test scenarios

---

**Remember**: Your attendance records are the foundation of the verification system. Accurate, timely records ensure proper verification of impact credits! 🎓
