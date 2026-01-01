# Deployment Guide

## Prerequisites

- Node.js 18+ installed
- npm or yarn
- Ethereum RPC endpoint (Alchemy, Infura, or QuickNode)

## Local Development Setup

### 1. Install Dependencies

```bash
# Install root dependencies
npm install

# Install client dependencies
cd client
npm install
cd ..
```

### 2. Configure Environment

Create a `.env` file in the root directory:

```env
RPC_URL=https://eth-mainnet.g.alchemy.com/v2/YOUR_KEY
PORT=3001
```

### 3. Start Development Servers

```bash
# Start both backend and frontend
npm run dev
```

Or start them separately:

```bash
# Terminal 1: Backend
npm run dev:server

# Terminal 2: Frontend
npm run dev:client
```

The backend will run on `http://localhost:3001`
The frontend will run on `http://localhost:3000`

## Production Build

### 1. Build the Application

```bash
npm run build
```

This will:
- Compile TypeScript backend code to `dist/`
- Build React frontend to `client/dist/`

### 2. Start Production Server

```bash
# Start backend
node dist/server/index.js

# Serve frontend (use a static file server like nginx or serve)
cd client/dist
# Use your preferred static file server
```

## Docker Deployment

### Dockerfile

```dockerfile
FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./
COPY client/package*.json ./client/

# Install dependencies
RUN npm ci
RUN cd client && npm ci && cd ..

# Copy source code
COPY . .

# Build application
RUN npm run build

# Expose ports
EXPOSE 3001

# Start server
CMD ["node", "dist/server/index.js"]
```

### Docker Compose

```yaml
version: '3.8'

services:
  paper-trail:
    build: .
    ports:
      - "3001:3001"
    environment:
      - RPC_URL=${RPC_URL}
      - PORT=3001
    restart: unless-stopped
```

## Environment-Specific Configuration

### Development
- Use local RPC endpoint or public RPC
- Enable detailed logging
- Hot reload enabled

### Production
- Use reliable RPC endpoint (Alchemy, Infura)
- Enable error tracking (Sentry, etc.)
- Set up monitoring
- Use environment variables for secrets

## RPC Provider Setup

### Alchemy

1. Sign up at [alchemy.com](https://www.alchemy.com)
2. Create a new app
3. Copy the HTTP URL
4. Set in `.env`: `RPC_URL=https://eth-mainnet.g.alchemy.com/v2/YOUR_KEY`

### Infura

1. Sign up at [infura.io](https://www.infura.io)
2. Create a new project
3. Copy the endpoint URL
4. Set in `.env`: `RPC_URL=https://mainnet.infura.io/v3/YOUR_KEY`

## Frontend Deployment

### Vercel

1. Install Vercel CLI: `npm i -g vercel`
2. Deploy: `cd client && vercel`
3. Set environment variable: `VITE_API_URL=https://your-api-url.com`

### Netlify

1. Build command: `cd client && npm run build`
2. Publish directory: `client/dist`
3. Set environment variable: `VITE_API_URL=https://your-api-url.com`

### Static Hosting

The frontend can be hosted on any static hosting service:
- GitHub Pages
- AWS S3 + CloudFront
- Cloudflare Pages
- Any CDN

## Backend Deployment

### Railway

1. Connect GitHub repository
2. Set environment variables
3. Deploy automatically

### Heroku

1. Create `Procfile`: `web: node dist/server/index.js`
2. Deploy: `git push heroku main`
3. Set config vars: `RPC_URL`, `PORT`

### AWS EC2

1. Launch EC2 instance
2. Install Node.js
3. Clone repository
4. Build and start server
5. Use PM2 for process management

### PM2 Process Manager

```bash
npm install -g pm2
pm2 start dist/server/index.js --name paper-trail
pm2 save
pm2 startup
```

## Database Setup (Optional)

For production, consider adding a database:

### PostgreSQL

```bash
# Install PostgreSQL client
npm install pg

# Set environment variables
DATABASE_URL=postgresql://user:password@localhost:5432/papertrail
```

### MongoDB

```bash
# Install MongoDB client
npm install mongodb

# Set environment variables
MONGODB_URI=mongodb://localhost:27017/papertrail
```

## Monitoring

### Health Checks

The `/api/health` endpoint can be used for health checks:

```bash
curl http://your-server:3001/api/health
```

### Logging

Consider using:
- Winston for structured logging
- Morgan for HTTP request logging
- Sentry for error tracking

## Security Checklist

- [ ] Use HTTPS in production
- [ ] Set up CORS properly
- [ ] Implement rate limiting
- [ ] Validate all inputs
- [ ] Use environment variables for secrets
- [ ] Keep dependencies updated
- [ ] Set up firewall rules
- [ ] Use reverse proxy (nginx) if needed

## Performance Optimization

1. **Caching**: Use Redis for distributed caching
2. **CDN**: Serve frontend assets via CDN
3. **Database**: Store paper trails in database to avoid re-indexing
4. **RPC Optimization**: Use batch RPC calls where possible
5. **Block Range**: Optimize block range scanning

## Troubleshooting

### Common Issues

1. **RPC Rate Limits**: Use a paid RPC provider for production
2. **Memory Issues**: Implement pagination for large wallets
3. **Timeout Errors**: Increase timeout for large block ranges
4. **CORS Errors**: Configure CORS properly in production

## Support

For issues and questions:
- GitHub Issues: [Create an issue]
- Documentation: See `/docs` directory

