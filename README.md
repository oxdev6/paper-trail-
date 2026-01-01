# Paper Trail: A Human-Readable Memory Layer for Ethereum Wallets

Paper Trail is an open-source public good that reconstructs a wallet's ongoing obligations, permissions, and exposures from on-chain history and presents them in clear, human-readable language.

## Overview

Ethereum gives users full control over their assets, but it provides no persistent understanding of what their past actions still allow today. Users approve tokens, delegate rights, sign permits, and interact with contracts, yet quickly lose track of which permissions remain active, who can still act on their behalf, and what risks persist over time.

Paper Trail solves this by:
- Analyzing wallet on-chain history
- Identifying active approvals, permissions, and authorizations
- Presenting findings in human-readable language
- Providing guidance on revocation and risk mitigation
- Tracking changes over time

## Features

### Milestone 1
- ✅ Core interpretation engine
- ✅ ERC-20 approval detection
- ✅ ERC-721/ERC-1155 operator permission detection
- ✅ Permit-style authorization detection (EIP-2612)
- ✅ Human-readable explanations
- ✅ Web interface for wallet analysis

### Milestone 2
- ✅ Change detection and tracking
- ✅ Contextual risk guidance
- ✅ Public API for integration
- ✅ Historical view of permissions

### Professional Standards
- ✅ Professional error handling and logging
- ✅ Input validation and sanitization
- ✅ Rate limiting and security middleware
- ✅ Request/response logging
- ✅ Error boundaries and user feedback
- ✅ Standardized API responses
- ✅ Type-safe error handling
- ✅ Graceful shutdown handling

## Tech Stack

- **Backend**: Node.js, TypeScript, Express
- **Frontend**: React, TypeScript, Vite
- **Ethereum**: ethers.js
- **Database**: (Optional - can use in-memory or add PostgreSQL)

## Getting Started

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

```bash
npm install
cd client && npm install
```

### Development

```bash
npm run dev
```

This starts both the backend server and frontend client.

### Environment Variables

Create a `.env` file:

```
RPC_URL=https://eth-mainnet.g.alchemy.com/v2/YOUR_KEY
PORT=3001
```

## Project Structure

```
paper-trail/
├── src/
│   ├── server/          # Backend API
│   ├── core/            # Core indexing engine
│   ├── interpreter/     # Interpretation layer
│   └── types/           # TypeScript types
├── client/              # React frontend
└── docs/                # Documentation
```

## License

MIT

