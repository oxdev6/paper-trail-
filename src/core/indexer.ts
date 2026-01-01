/**
 * Core indexing engine for scanning wallet history
 */

import { ethers, utils, constants, Contract, providers } from 'ethers';
import { Approval, OperatorPermission, PermitAuthorization, Permission } from '../types/index.js';

// ERC-20 Approval event signature
const ERC20_APPROVAL_SIGNATURE = '0x8c5be1e5ebec7d5bd14f71427d1e84f3dd0314c0f7b2291e5b200ac8c7c3b925';
// ERC-721 Approval event signature
const ERC721_APPROVAL_SIGNATURE = '0x8c5be1e5ebec7d5bd14f71427d1e84f3dd0314c0f7b2291e5b200ac8c7c3b925';
// ERC-721 ApprovalForAll event signature
const ERC721_APPROVAL_FOR_ALL_SIGNATURE = '0x17307eab39ab6107e8899845ad3d59bd9653f200f220920489ca2b5937696c31';
// ERC-1155 ApprovalForAll event signature
const ERC1155_APPROVAL_FOR_ALL_SIGNATURE = '0x4a39dc06d4c0dbc64b70af90fd698a233a518aa5d07e595d983b8c0526c8f7fb';

export class WalletIndexer {
  private provider: providers.Provider;
  private blockTimestampCache: Map<number, number> = new Map();

  constructor(provider: providers.Provider) {
    this.provider = provider;
  }

  /**
   * Get block timestamp with caching to avoid duplicate RPC calls
   */
  private async getBlockTimestamp(blockNumber: number): Promise<number> {
    if (this.blockTimestampCache.has(blockNumber)) {
      return this.blockTimestampCache.get(blockNumber)!;
    }
    
    try {
      const block = await this.provider.getBlock(blockNumber);
      const timestamp = block?.timestamp || Math.floor(Date.now() / 1000);
      this.blockTimestampCache.set(blockNumber, timestamp);
      return timestamp;
    } catch {
      // If block fetch fails, use current time as fallback
      const fallback = Math.floor(Date.now() / 1000);
      this.blockTimestampCache.set(blockNumber, fallback);
      return fallback;
    }
  }

  /**
   * Index all permissions for a wallet address
   */
  async indexWallet(address: string, fromBlock: number = 0): Promise<Permission[]> {
    const permissions: Permission[] = [];
    const currentBlock = await this.provider.getBlockNumber();

    // Optimize: If no fromBlock specified, start from a reasonable recent block
    // This prevents scanning from genesis for new wallets
    // Use last 200k blocks (~1 month) for much faster scanning
    const optimizedFromBlock = fromBlock || Math.max(0, currentBlock - 200000);

    // Get all approval events (run in parallel for better performance)
    // Use Promise.allSettled to prevent one failure from stopping all
    const [approvalResult, operatorResult, permitResult] = await Promise.allSettled([
      this.getApprovalEvents(address, optimizedFromBlock, currentBlock),
      this.getOperatorEvents(address, optimizedFromBlock, currentBlock),
      this.getPermitAuthorizations(address, optimizedFromBlock, currentBlock),
    ]);

    const approvalEvents = approvalResult.status === 'fulfilled' ? approvalResult.value : [];
    const operatorEvents = operatorResult.status === 'fulfilled' ? operatorResult.value : [];
    const permitAuths = permitResult.status === 'fulfilled' ? permitResult.value : [];

    permissions.push(...approvalEvents);
    permissions.push(...operatorEvents);
    permissions.push(...permitAuths);

    return permissions;
  }

  /**
   * Get ERC-20 and ERC-721 approval events
   */
  private async getApprovalEvents(
    walletAddress: string,
    fromBlock: number,
    toBlock: number
  ): Promise<Approval[]> {
    const approvals: Approval[] = [];

    // Limit block range to prevent RPC timeouts (max 50k blocks per request for faster scanning)
    const MAX_BLOCK_RANGE = 50000;
    
    // ERC-20 Approvals - batch requests
    let currentFrom = fromBlock;
    const erc20Batches: Promise<any>[] = [];

    while (currentFrom < toBlock) {
      const currentTo = Math.min(currentFrom + MAX_BLOCK_RANGE, toBlock);
      
      const erc20Filter = {
        topics: [
          ERC20_APPROVAL_SIGNATURE,
          utils.hexZeroPad(walletAddress, 32), // owner
        ],
        fromBlock: currentFrom,
        toBlock: currentTo,
      };

      erc20Batches.push(
        this.provider.getLogs(erc20Filter).catch(err => {
          console.error(`Error fetching ERC-20 logs from ${currentFrom} to ${currentTo}:`, err);
          return [];
        })
      );

      currentFrom = currentTo + 1;
    }

    try {
      const allErc20Logs = await Promise.all(erc20Batches);
      const erc20Logs = allErc20Logs.flat();
      
      for (const log of erc20Logs) {
        const iface = new utils.Interface([
          'event Approval(address indexed owner, address indexed spender, uint256 value)',
        ]);
        const parsed = iface.parseLog(log);
        
        if (parsed) {
          const tokenAddress = log.address;
          const spender = parsed.args.spender;
          const amount = parsed.args.value.toString();
          const isUnlimited = amount === constants.MaxUint256.toString();
          
          // Check if still active by querying current allowance
          const isActive = await this.checkERC20ApprovalActive(
            tokenAddress,
            walletAddress,
            spender
          );

          // Get timestamp efficiently (cache block numbers to avoid duplicate fetches)
          const blockTimestamp = await this.getBlockTimestamp(log.blockNumber);
          
          approvals.push({
            type: 'ERC20_APPROVAL',
            tokenAddress,
            spender,
            amount: isUnlimited ? 'unlimited' : utils.formatEther(amount),
            transactionHash: log.transactionHash,
            blockNumber: log.blockNumber,
            timestamp: blockTimestamp,
            isActive,
            isUnlimited,
          });
        }
      }
    } catch (error) {
      console.error('Error fetching ERC-20 approvals:', error);
    }

    // ERC-721 Approvals (batched)
    const erc721ApprovalBatches: Promise<any>[] = [];
    let erc721ApprovalFrom = fromBlock;
    
    while (erc721ApprovalFrom < toBlock) {
      const erc721ApprovalTo = Math.min(erc721ApprovalFrom + MAX_BLOCK_RANGE, toBlock);
      const erc721Filter = {
        topics: [
          ERC721_APPROVAL_SIGNATURE,
          utils.hexZeroPad(walletAddress, 32), // owner
        ],
        fromBlock: erc721ApprovalFrom,
        toBlock: erc721ApprovalTo,
      };
      
      erc721ApprovalBatches.push(
        this.provider.getLogs(erc721Filter).catch(err => {
          console.error(`Error fetching ERC-721 approval logs from ${erc721ApprovalFrom} to ${erc721ApprovalTo}:`, err);
          return [];
        })
      );
      
      erc721ApprovalFrom = erc721ApprovalTo + 1;
    }

    try {
      const allErc721ApprovalLogs = await Promise.all(erc721ApprovalBatches);
      const erc721Logs = allErc721ApprovalLogs.flat();
      
      for (const log of erc721Logs) {
        const iface = new utils.Interface([
          'event Approval(address indexed owner, address indexed approved, uint256 indexed tokenId)',
        ]);
        const parsed = iface.parseLog(log);
        
        if (parsed) {
          const tokenAddress = log.address;
          const spender = parsed.args.approved;
          const tokenId = parsed.args.tokenId.toString();
          
          // Check if still active
          const isActive = await this.checkERC721ApprovalActive(
            tokenAddress,
            walletAddress,
            tokenId,
            spender
          ).catch(() => false); // Default to false if check fails

          approvals.push({
            type: 'ERC721_APPROVAL',
            tokenAddress,
            spender,
            tokenId,
            transactionHash: log.transactionHash,
            blockNumber: log.blockNumber,
            timestamp: await this.getBlockTimestamp(log.blockNumber),
            isActive,
            isUnlimited: false,
          });
        }
      }
    } catch (error) {
      console.error('Error fetching ERC-721 approvals:', error);
    }

    return approvals;
  }

  /**
   * Get operator permission events (ApprovalForAll)
   */
  private async getOperatorEvents(
    walletAddress: string,
    fromBlock: number,
    toBlock: number
  ): Promise<OperatorPermission[]> {
    const permissions: OperatorPermission[] = [];
    const MAX_BLOCK_RANGE = 50000;

    // ERC-721 ApprovalForAll (batched)
    const erc721Batches: Promise<any>[] = [];
    let erc721From = fromBlock;
    
    while (erc721From < toBlock) {
      const erc721To = Math.min(erc721From + MAX_BLOCK_RANGE, toBlock);
      const erc721Filter = {
        topics: [
          ERC721_APPROVAL_FOR_ALL_SIGNATURE,
          utils.hexZeroPad(walletAddress, 32), // owner
        ],
        fromBlock: erc721From,
        toBlock: erc721To,
      };
      
      erc721Batches.push(
        this.provider.getLogs(erc721Filter).catch(err => {
          console.error(`Error fetching ERC-721 operator logs from ${erc721From} to ${erc721To}:`, err);
          return [];
        })
      );
      
      erc721From = erc721To + 1;
    }

    try {
      const allErc721Logs = await Promise.all(erc721Batches);
      const erc721Logs = allErc721Logs.flat();
      
      for (const log of erc721Logs) {
        const iface = new utils.Interface([
          'event ApprovalForAll(address indexed owner, address indexed operator, bool approved)',
        ]);
        const parsed = iface.parseLog(log);
        
        if (parsed && parsed.args.approved) {
          const contractAddress = log.address;
          const operator = parsed.args.operator;
          
          // Check if still active
          const isActive = await this.checkOperatorPermissionActive(
            contractAddress,
            walletAddress,
            operator,
            'ERC721'
          ).catch(() => false); // Default to false if check fails

          permissions.push({
            type: 'ERC721_OPERATOR',
            contractAddress,
            operator,
            transactionHash: log.transactionHash,
            blockNumber: log.blockNumber,
            timestamp: await this.getBlockTimestamp(log.blockNumber),
            isActive,
          });
        }
      }
    } catch (error) {
      console.error('Error fetching ERC-721 operator permissions:', error);
    }

    // ERC-1155 ApprovalForAll (batched)
    const erc1155Batches: Promise<any>[] = [];
    let erc1155From = fromBlock;
    
    while (erc1155From < toBlock) {
      const erc1155To = Math.min(erc1155From + MAX_BLOCK_RANGE, toBlock);
      const erc1155Filter = {
        topics: [
          ERC1155_APPROVAL_FOR_ALL_SIGNATURE,
          utils.hexZeroPad(walletAddress, 32), // owner
        ],
        fromBlock: erc1155From,
        toBlock: erc1155To,
      };
      
      erc1155Batches.push(
        this.provider.getLogs(erc1155Filter).catch(err => {
          console.error(`Error fetching ERC-1155 logs from ${erc1155From} to ${erc1155To}:`, err);
          return [];
        })
      );
      
      erc1155From = erc1155To + 1;
    }

    try {
      const allErc1155Logs = await Promise.all(erc1155Batches);
      const erc1155Logs = allErc1155Logs.flat();
      
      for (const log of erc1155Logs) {
        const iface = new utils.Interface([
          'event ApprovalForAll(address indexed account, address indexed operator, bool approved)',
        ]);
        const parsed = iface.parseLog(log);
        
        if (parsed && parsed.args.approved) {
          const contractAddress = log.address;
          const operator = parsed.args.operator;
          
          // Check if still active
          const isActive = await this.checkOperatorPermissionActive(
            contractAddress,
            walletAddress,
            operator,
            'ERC1155'
          ).catch(() => false); // Default to false if check fails

          permissions.push({
            type: 'ERC1155_OPERATOR',
            contractAddress,
            operator,
            transactionHash: log.transactionHash,
            blockNumber: log.blockNumber,
            timestamp: await this.getBlockTimestamp(log.blockNumber),
            isActive,
          });
        }
      }
    } catch (error) {
      console.error('Error fetching ERC-1155 operator permissions:', error);
    }

    return permissions;
  }

  /**
   * Get permit-style authorizations (EIP-2612, EIP-3009)
   * These are detected from transaction data, not events
   * 
   * Note: Permit detection is complex because permits are typically:
   * 1. Signed off-chain (not in a transaction from the wallet)
   * 2. Used by the spender in a separate transaction
   * 3. Not directly trackable from the owner's transaction history
   * 
   * For full permit detection, you would need:
   * - An indexer that tracks permit signatures and their usage
   * - Integration with services that index permit events
   * - Or tracking permit signatures when they're created
   */
  private async getPermitAuthorizations(
    walletAddress: string,
    fromBlock: number,
    toBlock: number
  ): Promise<PermitAuthorization[]> {
    const permits: PermitAuthorization[] = [];

    try {
      // Permit detection requires more sophisticated indexing
      // This is a placeholder - in production, integrate with:
      // - TheGraph subgraph for permit events
      // - Custom indexer tracking permit signatures
      // - Or a service like Alchemy's Enhanced APIs
      
      // For now, return empty array
      // Permits can be added manually or through integration with permit tracking services
    } catch (error) {
      console.error('Error fetching permit authorizations:', error);
    }

    return permits;
  }

  /**
   * Check if an ERC-20 approval is still active
   */
  private async checkERC20ApprovalActive(
    tokenAddress: string,
    owner: string,
    spender: string
  ): Promise<boolean> {
    try {
      const tokenAbi = ['function allowance(address owner, address spender) view returns (uint256)'];
      const tokenContract = new Contract(tokenAddress, tokenAbi, this.provider);
      const allowance = await tokenContract.allowance(owner, spender);
      return !allowance.isZero();
    } catch {
      return false;
    }
  }

  /**
   * Check if an ERC-721 approval is still active
   */
  private async checkERC721ApprovalActive(
    tokenAddress: string,
    owner: string,
    tokenId: string,
    approved: string
  ): Promise<boolean> {
    try {
      const tokenAbi = ['function getApproved(uint256 tokenId) view returns (address)'];
      const tokenContract = new Contract(tokenAddress, tokenAbi, this.provider);
      const currentApproved = await tokenContract.getApproved(tokenId);
      return currentApproved.toLowerCase() === approved.toLowerCase();
    } catch {
      return false;
    }
  }

  /**
   * Check if an operator permission is still active
   */
  private async checkOperatorPermissionActive(
    contractAddress: string,
    owner: string,
    operator: string,
    standard: 'ERC721' | 'ERC1155'
  ): Promise<boolean> {
    try {
      const abi = standard === 'ERC721'
        ? ['function isApprovedForAll(address owner, address operator) view returns (bool)']
        : ['function isApprovedForAll(address account, address operator) view returns (bool)'];
      
      const contract = new Contract(contractAddress, abi, this.provider);
      return await contract.isApprovedForAll(owner, operator);
    } catch {
      return false;
    }
  }
}

