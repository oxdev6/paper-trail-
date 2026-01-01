# Paper Trail API Documentation

## Base URL

```
http://localhost:3001/api
```

## Endpoints

### GET /paper-trail/:address

Get the complete paper trail for a wallet address.

**Parameters:**
- `address` (path): Ethereum wallet address (0x...)
- `fromBlock` (query, optional): Block number to start scanning from (default: 0)

**Response:**
```json
{
  "address": "0x...",
  "permissions": [
    {
      "permission": {
        "type": "ERC20_APPROVAL",
        "tokenAddress": "0x...",
        "tokenName": "USDC",
        "spender": "0x...",
        "spenderName": "Uniswap V2 Router",
        "amount": "unlimited",
        "transactionHash": "0x...",
        "blockNumber": 12345678,
        "timestamp": 1234567890,
        "isActive": true,
        "isUnlimited": true
      },
      "summary": "Unlimited USDC spending permission",
      "description": "You have granted Uniswap V2 Router unlimited permission...",
      "riskLevel": "high",
      "revocationSteps": [
        "Connect your wallet to a dApp...",
        "..."
      ],
      "currentStatus": "Active - Uniswap V2 Router can currently spend your tokens",
      "lastUpdated": 1234567890
    }
  ],
  "lastScanned": 1234567890123,
  "totalActive": 5,
  "totalRevoked": 2
}
```

**Example:**
```bash
curl http://localhost:3001/api/paper-trail/0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb
```

### GET /paper-trail/:address/changes

Get changes in permissions over time for a wallet.

**Parameters:**
- `address` (path): Ethereum wallet address

**Response:**
```json
{
  "address": "0x...",
  "changes": [
    {
      "type": "CREATED",
      "permission": { ... },
      "timestamp": 1234567890123,
      "blockNumber": 12345678
    }
  ],
  "previousTotal": 3,
  "currentTotal": 5
}
```

**Note:** Requires a previous paper trail to be cached. Generate a paper trail first, then check for changes.

### GET /permission/:address/:permissionId

Get details for a specific permission.

**Parameters:**
- `address` (path): Ethereum wallet address
- `permissionId` (path): Permission identifier (index or unique ID)

**Response:**
```json
{
  "permission": { ... },
  "summary": "...",
  "description": "...",
  "riskLevel": "high",
  "revocationSteps": [ ... ],
  "currentStatus": "...",
  "lastUpdated": 1234567890
}
```

### GET /health

Health check endpoint.

**Response:**
```json
{
  "status": "ok",
  "timestamp": 1234567890123
}
```

## Error Responses

All endpoints may return error responses in the following format:

```json
{
  "error": "Error message",
  "message": "Detailed error message"
}
```

**Status Codes:**
- `400`: Bad Request (invalid address, etc.)
- `404`: Not Found (permission not found, etc.)
- `500`: Internal Server Error

## Rate Limiting

Currently, there is no rate limiting. In production, consider implementing rate limits to prevent abuse.

## Caching

Paper trails are cached in memory for 5 minutes. Subsequent requests within the cache TTL will return cached results.

