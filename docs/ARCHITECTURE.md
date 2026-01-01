# Paper Trail Architecture

## Overview

Paper Trail is built with a modular architecture that separates concerns into distinct layers:

1. **Indexing Layer**: Scans blockchain history for permission events
2. **Interpretation Layer**: Converts raw permissions into human-readable descriptions
3. **API Layer**: Exposes data via REST endpoints
4. **Frontend Layer**: Provides user interface for viewing paper trails

## Core Components

### WalletIndexer (`src/core/indexer.ts`)

The indexing engine scans Ethereum blockchain history to identify:
- ERC-20 token approvals
- ERC-721 NFT approvals
- ERC-721/ERC-1155 operator permissions
- Permit-style authorizations (EIP-2612, EIP-3009)

**Key Features:**
- Event log scanning using ethers.js
- Real-time validation of active permissions
- Support for unlimited approvals detection

### PermissionInterpreter (`src/interpreter/index.ts`)

Converts raw permission data into human-readable format:
- Generates clear summaries and descriptions
- Assesses risk levels (low, medium, high)
- Provides revocation guidance
- Identifies contract names when available

**Risk Assessment:**
- **High**: Unlimited approvals, unknown contracts, operator permissions
- **Medium**: Limited approvals to known contracts (e.g., Uniswap)
- **Low**: Revoked permissions, expired permits

### PaperTrailEngine (`src/core/paperTrail.ts`)

Orchestrates the indexing and interpretation process:
- Coordinates WalletIndexer and PermissionInterpreter
- Sorts permissions by risk and status
- Tracks changes over time
- Generates complete paper trail reports

### API Server (`src/server/index.ts`)

Express.js REST API providing:
- Paper trail generation endpoints
- Change tracking endpoints
- Health check endpoints
- In-memory caching (5-minute TTL)

## Data Flow

```
User Request
    ↓
API Endpoint
    ↓
PaperTrailEngine
    ↓
WalletIndexer → PermissionInterpreter
    ↓
Formatted Paper Trail
    ↓
API Response
```

## Frontend Architecture

### Components

- **App.tsx**: Main application component, handles state and API calls
- **WalletInput.tsx**: Input form for wallet address
- **PaperTrailView.tsx**: Displays paper trail with active/revoked sections
- **PermissionCard.tsx**: Individual permission card with details

### State Management

Uses React hooks for state management:
- `useState` for local component state
- No global state management (can be added if needed)

## Supported Standards

### ERC-20 Approvals
- Detects `Approval` events
- Validates current allowance on-chain
- Identifies unlimited approvals

### ERC-721 Approvals
- Detects `Approval` events for specific token IDs
- Validates current approval status

### ERC-721/ERC-1155 Operator Permissions
- Detects `ApprovalForAll` events
- Validates current operator status

### Permit Authorizations
- EIP-2612: `permit()` function
- EIP-3009: `receiveWithAuthorization()` function
- **Note**: Full permit detection requires additional indexing infrastructure

## Limitations & Future Improvements

### Current Limitations

1. **Permit Detection**: Currently placeholder - requires integration with permit tracking services
2. **Caching**: In-memory only - should use Redis or database for production
3. **Rate Limiting**: Not implemented
4. **Block Range**: Scans from block 0 by default - could be optimized

### Future Improvements

1. **Database Integration**: Store paper trails persistently
2. **TheGraph Integration**: Use subgraphs for efficient event indexing
3. **Multi-chain Support**: Extend to other EVM chains
4. **Real-time Updates**: WebSocket support for live permission tracking
5. **Batch Processing**: Support for multiple wallets
6. **Analytics**: Track permission patterns and risks

## Deployment Considerations

### Environment Variables

- `RPC_URL`: Ethereum RPC endpoint (required)
- `PORT`: Server port (default: 3001)

### Production Checklist

- [ ] Set up persistent database (PostgreSQL/MongoDB)
- [ ] Implement rate limiting
- [ ] Add authentication for API (if needed)
- [ ] Set up monitoring and logging
- [ ] Configure CORS properly
- [ ] Use CDN for frontend assets
- [ ] Implement proper error handling
- [ ] Add comprehensive tests

## Security Considerations

1. **Input Validation**: All addresses are validated before processing
2. **Read-Only Operations**: No write operations to blockchain
3. **No Private Keys**: Never handles or stores private keys
4. **Public Data**: Only reads public blockchain data

## Performance

- **Indexing**: O(n) where n is number of events in block range
- **Caching**: Reduces redundant RPC calls
- **Parallel Processing**: Can be optimized with Promise.all for multiple contracts

## Testing

Tests should cover:
- Indexer accuracy
- Interpreter correctness
- API endpoint functionality
- Frontend component rendering
- Error handling

