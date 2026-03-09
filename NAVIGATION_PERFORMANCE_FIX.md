# Navigation Performance Issues & Fixes

## Performance Bottlenecks Identified

### 1. **My Credits Page - Sequential Token Scanning** 🔴 CRITICAL
**Problem:** Checks up to 1000 tokens **sequentially** (one by one)
- Each token check = 1 blockchain call
- 1000 tokens = 1000 sequential calls
- **Estimated time: 30-60 seconds** for 1000 tokens

**Current Code:**
```typescript
for (let i = 0; i < MAX_TOKEN_CHECK; i++) {
  const creditInfo = await publicClient.readContract(...) // Sequential!
}
```

**Fix:** Use parallel batching or limit scan range

### 2. **Wallet Reconnection Delays** 🟡 MEDIUM
**Problem:** Multiple reconnection attempts with delays (50ms, 100ms, 200ms, 500ms, 1000ms, 2000ms)
- Total delay: up to 3.85 seconds
- Blocks navigation while reconnecting

**Fix:** Reduce delays, make reconnection non-blocking

### 3. **Program Fetching on Every Page** 🟡 MEDIUM
**Problem:** Multiple pages fetch programs on mount
- Homepage: Fetches all programs
- Manage page: Fetches all programs
- Each fetch = multiple contract calls

**Fix:** Better caching, shared state

### 4. **No Loading States** 🟢 LOW
**Problem:** Pages wait for data before showing anything
- User sees blank screen while loading
- Feels slower than it is

**Fix:** Show loading skeletons immediately

---

## Fixes to Implement

### Fix 1: Optimize My Credits Page (CRITICAL)

**Current:** Sequential scanning of 1000 tokens
**Fix:** 
- Reduce scan range (0-100 instead of 0-1000)
- Use parallel batching (check 10 tokens at a time)
- Add early exit if no tokens found in range
- Cache results

### Fix 2: Reduce Wallet Reconnection Delays

**Current:** 6 attempts with delays up to 2000ms
**Fix:**
- Reduce to 3 attempts (0ms, 100ms, 500ms)
- Make reconnection non-blocking
- Don't block navigation

### Fix 3: Optimize Program Fetching

**Current:** Fetches on every page load
**Fix:**
- Use React Query caching (already configured)
- Share program data across pages
- Fetch in background, show cached data immediately

### Fix 4: Add Loading States

**Current:** Blank screen while loading
**Fix:**
- Show loading skeletons immediately
- Progressive loading (show what's ready)
- Optimistic UI updates

---

## Quick Wins (Can Do Now)

1. **Reduce token scan range** (1000 → 100)
2. **Reduce reconnection delays** (6 attempts → 3 attempts)
3. **Add loading skeletons**
4. **Batch token checks** (parallel instead of sequential)

---

## Expected Performance Improvements

**Before:**
- My Credits page: 30-60 seconds
- Navigation: 2-4 seconds (reconnection delays)
- Program pages: 1-2 seconds

**After:**
- My Credits page: 2-5 seconds (with batching)
- Navigation: < 500ms (reduced delays)
- Program pages: < 500ms (cached)

---

## Implementation Priority

1. **Fix My Credits page** (biggest impact)
2. **Reduce reconnection delays** (affects all navigation)
3. **Add loading states** (better UX)
4. **Optimize program fetching** (nice to have)
