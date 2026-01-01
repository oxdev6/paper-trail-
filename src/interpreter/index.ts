/**
 * Interpretation layer - converts raw permissions into human-readable descriptions
 */

import { Permission, InterpretedPermission } from '../types/index.js';
import { Contract, providers } from 'ethers';

export class PermissionInterpreter {
  private provider: providers.Provider;
  private knownContracts: Map<string, { name: string; verified: boolean }> = new Map();

  constructor(provider: providers.Provider) {
    this.provider = provider;
  }

  /**
   * Interpret a permission into human-readable format
   */
  async interpret(permission: Permission): Promise<InterpretedPermission> {
    switch (permission.type) {
      case 'ERC20_APPROVAL':
        return this.interpretERC20Approval(permission);
      case 'ERC721_APPROVAL':
        return this.interpretERC721Approval(permission);
      case 'ERC1155_APPROVAL':
        return this.interpretERC1155Approval(permission);
      case 'ERC721_OPERATOR':
        return this.interpretERC721Operator(permission);
      case 'ERC1155_OPERATOR':
        return this.interpretERC1155Operator(permission);
      case 'EIP2612_PERMIT':
      case 'EIP3009_PERMIT':
        return this.interpretPermit(permission);
      default:
        throw new Error(`Unknown permission type: ${(permission as any).type}`);
    }
  }

  /**
   * Interpret multiple permissions
   */
  async interpretAll(permissions: Permission[]): Promise<InterpretedPermission[]> {
    return Promise.all(permissions.map(p => this.interpret(p)));
  }

  private async interpretERC20Approval(permission: Permission): Promise<InterpretedPermission> {
    const approval = permission as any;
    const tokenName = await this.getTokenName(approval.tokenAddress);
    const spenderName = await this.getContractName(approval.spender);
    
    const isUnlimited = approval.isUnlimited || approval.amount === 'unlimited';
    const amount = isUnlimited ? 'unlimited' : approval.amount;
    
    const summary = isUnlimited
      ? `Unlimited ${tokenName || 'token'} spending permission`
      : `${amount} ${tokenName || 'tokens'} spending permission`;
    
    const description = isUnlimited
      ? `You have granted ${spenderName || this.formatAddress(approval.spender)} unlimited permission to spend your ${tokenName || 'tokens'} from this wallet. This means they can transfer any amount of tokens at any time without your explicit approval.`
      : `You have granted ${spenderName || this.formatAddress(approval.spender)} permission to spend up to ${amount} ${tokenName || 'tokens'} from this wallet. They can transfer tokens up to this limit without your explicit approval.`;
    
    const riskLevel = this.assessERC20Risk(approval);
    
    const revocationSteps = [
      `Connect your wallet to a dApp that supports token approval management (like Revoke.cash or Etherscan)`,
      `Navigate to the token approval section`,
      `Find the approval for ${spenderName || this.formatAddress(approval.spender)}`,
      `Click "Revoke" or set the allowance to 0`,
      `Confirm the transaction in your wallet`
    ];
    
    const currentStatus = approval.isActive
      ? `Active - ${spenderName || this.formatAddress(approval.spender)} can currently spend your tokens`
      : `Revoked - This approval has been removed`;
    
    return {
      permission,
      summary,
      description,
      riskLevel,
      revocationSteps,
      currentStatus,
      lastUpdated: approval.timestamp,
    };
  }

  private async interpretERC721Approval(permission: Permission): Promise<InterpretedPermission> {
    const approval = permission as any;
    const tokenName = await this.getTokenName(approval.tokenAddress);
    const spenderName = await this.getContractName(approval.spender);
    
    const summary = `NFT transfer permission for token #${approval.tokenId}`;
    
    const description = `You have granted ${spenderName || this.formatAddress(approval.spender)} permission to transfer your NFT (token #${approval.tokenId}) from the ${tokenName || 'NFT collection'} contract. They can transfer this specific NFT to any address without your explicit approval.`;
    
    const riskLevel = 'medium';
    
    const revocationSteps = [
      `Connect your wallet to a dApp that supports NFT approval management`,
      `Navigate to the NFT approval section for ${tokenName || 'this collection'}`,
      `Find the approval for token #${approval.tokenId}`,
      `Click "Revoke" or set the approval to the zero address`,
      `Confirm the transaction in your wallet`
    ];
    
    const currentStatus = approval.isActive
      ? `Active - ${spenderName || this.formatAddress(approval.spender)} can currently transfer this NFT`
      : `Revoked - This approval has been removed`;
    
    return {
      permission,
      summary,
      description,
      riskLevel,
      revocationSteps,
      currentStatus,
      lastUpdated: approval.timestamp,
    };
  }

  private async interpretERC1155Approval(permission: Permission): Promise<InterpretedPermission> {
    // Similar to ERC721 but for ERC1155
    return this.interpretERC721Approval(permission);
  }

  private async interpretERC721Operator(permission: Permission): Promise<InterpretedPermission> {
    const op = permission as any;
    const contractName = await this.getContractName(op.contractAddress);
    const operatorName = await this.getContractName(op.operator);
    
    const summary = `Operator permission for all NFTs in collection`;
    
    const description = `You have granted ${operatorName || this.formatAddress(op.operator)} operator permission for all NFTs you own in the ${contractName || 'NFT collection'} contract. This means they can transfer any of your NFTs from this collection to any address without your explicit approval for each transfer.`;
    
    const riskLevel = 'high';
    
    const revocationSteps = [
      `Connect your wallet to a dApp that supports operator permission management`,
      `Navigate to the operator permissions section`,
      `Find the operator permission for ${operatorName || this.formatAddress(op.operator)}`,
      `Click "Revoke" to remove the operator permission`,
      `Confirm the transaction in your wallet`
    ];
    
    const currentStatus = op.isActive
      ? `Active - ${operatorName || this.formatAddress(op.operator)} can currently transfer any of your NFTs from this collection`
      : `Revoked - This operator permission has been removed`;
    
    return {
      permission,
      summary,
      description,
      riskLevel,
      revocationSteps,
      currentStatus,
      lastUpdated: op.timestamp,
    };
  }

  private async interpretERC1155Operator(permission: Permission): Promise<InterpretedPermission> {
    const op = permission as any;
    const contractName = await this.getContractName(op.contractAddress);
    const operatorName = await this.getContractName(op.operator);
    
    const summary = `Operator permission for all tokens in collection`;
    
    const description = `You have granted ${operatorName || this.formatAddress(op.operator)} operator permission for all tokens you own in the ${contractName || 'token collection'} contract. This means they can transfer any amount of any token IDs you own from this collection without your explicit approval.`;
    
    const riskLevel = 'high';
    
    const revocationSteps = [
      `Connect your wallet to a dApp that supports operator permission management`,
      `Navigate to the operator permissions section`,
      `Find the operator permission for ${operatorName || this.formatAddress(op.operator)}`,
      `Click "Revoke" to remove the operator permission`,
      `Confirm the transaction in your wallet`
    ];
    
    const currentStatus = op.isActive
      ? `Active - ${operatorName || this.formatAddress(op.operator)} can currently transfer any of your tokens from this collection`
      : `Revoked - This operator permission has been removed`;
    
    return {
      permission,
      summary,
      description,
      riskLevel,
      revocationSteps,
      currentStatus,
      lastUpdated: op.timestamp,
    };
  }

  private async interpretPermit(permission: Permission): Promise<InterpretedPermission> {
    const permit = permission as any;
    const tokenName = await this.getTokenName(permit.tokenAddress);
    const spenderName = await this.getContractName(permit.spender);
    
    const isExpired = permit.isExpired || (permit.deadline && Date.now() / 1000 > permit.deadline);
    
    const summary = `Permit authorization for ${tokenName || 'token'} spending`;
    
    const description = `You have signed a permit that grants ${spenderName || this.formatAddress(permit.spender)} permission to spend your ${tokenName || 'tokens'}. Permits are gasless approvals that expire after a certain time. ${isExpired ? 'This permit has expired and is no longer valid.' : `This permit will expire on ${new Date(permit.deadline * 1000).toLocaleString()}.`}`;
    
    const riskLevel = isExpired ? 'low' : 'medium';
    
    const revocationSteps = [
      `Permits expire automatically after their deadline`,
      isExpired ? `This permit has already expired` : `Wait for the permit to expire on ${new Date(permit.deadline * 1000).toLocaleString()}`,
      `Alternatively, you can revoke the underlying token approval if one exists`
    ];
    
    const currentStatus = isExpired
      ? `Expired - This permit is no longer valid`
      : `Active until ${new Date(permit.deadline * 1000).toLocaleString()}`;
    
    return {
      permission,
      summary,
      description,
      riskLevel,
      revocationSteps,
      currentStatus,
      lastUpdated: permit.timestamp,
    };
  }

  private assessERC20Risk(approval: any): 'low' | 'medium' | 'high' {
    if (!approval.isActive) return 'low';
    
    if (approval.isUnlimited) return 'high';
    
    // Check if it's a well-known contract
    const wellKnownContracts = [
      '0x7a250d5630b4cf539739df2c5dacb4c659f2488d', // Uniswap V2 Router
      '0xe592427a0aece92de3edee1f18e0157c05861564', // Uniswap V3 Router
    ];
    
    if (wellKnownContracts.includes(approval.spender.toLowerCase())) {
      return 'medium';
    }
    
    return 'high'; // Unknown contracts are high risk
  }

  private async getTokenName(address: string): Promise<string | undefined> {
    try {
      const tokenAbi = [
        'function name() view returns (string)',
        'function symbol() view returns (string)',
      ];
      const contract = new Contract(address, tokenAbi, this.provider);
      const [name, symbol] = await Promise.all([
        contract.name().catch(() => null),
        contract.symbol().catch(() => null),
      ]);
      return name || symbol || undefined;
    } catch {
      return undefined;
    }
  }

  private async getContractName(address: string): Promise<string | undefined> {
    if (this.knownContracts.has(address.toLowerCase())) {
      return this.knownContracts.get(address.toLowerCase())?.name;
    }
    
    try {
      // Try to get contract name
      const contractAbi = ['function name() view returns (string)'];
      const contract = new Contract(address, contractAbi, this.provider);
      const name = await contract.name().catch(() => null);
      
      if (name) {
        this.knownContracts.set(address.toLowerCase(), { name, verified: false });
        return name;
      }
    } catch {
      // Contract might not have a name function
    }
    
    return undefined;
  }

  private formatAddress(address: string): string {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  }
}

