#!/bin/bash

# ImpactLayer Development Startup Script

echo "🚀 Starting ImpactLayer Development Environment..."
echo ""

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Check services
if lsof -ti:8545 > /dev/null; then
    echo -e "${GREEN}✅ Hardhat node is running${NC}"
else
    echo -e "${YELLOW}⚠️  Hardhat node not running${NC}"
    echo "   Run: npx hardhat node"
fi

if lsof -ti:3000 > /dev/null; then
    echo -e "${GREEN}✅ Frontend is running${NC}"
else
    echo -e "${YELLOW}⚠️  Frontend not running${NC}"
    echo "   Run: cd frontend && npm run dev"
fi

if lsof -ti:3001 > /dev/null; then
    echo -e "${GREEN}✅ Verification service is running${NC}"
else
    echo -e "${YELLOW}⚠️  Verification service not running${NC}"
    echo "   Run: cd verification-service && npm run dev"
fi

echo ""
echo "📋 Quick Start:"
echo "   1. Hardhat: npx hardhat node"
echo "   2. Verification: cd verification-service && npm run dev"
echo "   3. Frontend: cd frontend && npm run dev"
echo "   4. Browser: http://localhost:3000"
echo ""
echo "📖 See TESTING_GUIDE.md for detailed instructions"
