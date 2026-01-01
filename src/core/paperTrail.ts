/**
 * Main Paper Trail engine that combines indexing and interpretation
 */

import { providers } from 'ethers';
import { WalletIndexer } from './indexer.js';
import { PermissionInterpreter } from '../interpreter/index.js';
import { WalletPaperTrail, Permission, InterpretedPermission } from '../types/index.js';

export class PaperTrailEngine {
  private indexer: WalletIndexer;
  private interpreter: PermissionInterpreter;
  private provider: providers.Provider;

  constructor(provider: providers.Provider) {
    this.provider = provider;
    this.indexer = new WalletIndexer(provider);
    this.interpreter = new PermissionInterpreter(provider);
  }

  /**
   * Generate a complete paper trail for a wallet
   */
  async generatePaperTrail(
    address: string,
    fromBlock?: number
  ): Promise<WalletPaperTrail> {
    // Index all permissions
    const permissions = await this.indexer.indexWallet(address, fromBlock);
    
    // Interpret all permissions
    const interpreted = await this.interpreter.interpretAll(permissions);
    
    // Sort by risk level and timestamp
    const sorted = this.sortPermissions(interpreted);
    
    // Calculate statistics
    const active = sorted.filter(p => {
      if (p.permission.type.includes('PERMIT')) {
        return !(p.permission as any).isExpired;
      }
      return (p.permission as any).isActive;
    });
    
    const revoked = sorted.length - active.length;
    
    return {
      address,
      permissions: sorted,
      lastScanned: Date.now(),
      totalActive: active.length,
      totalRevoked: revoked,
    };
  }

  /**
   * Get changes in permissions over time
   */
  async getChanges(
    address: string,
    previousTrail: WalletPaperTrail,
    currentTrail: WalletPaperTrail
  ) {
    const changes = [];
    
    // Create maps for comparison
    const previousMap = new Map(
      previousTrail.permissions.map(p => [
        this.getPermissionKey(p.permission),
        p,
      ])
    );
    
    const currentMap = new Map(
      currentTrail.permissions.map(p => [
        this.getPermissionKey(p.permission),
        p,
      ])
    );
    
    // Find new permissions
    for (const [key, current] of currentMap) {
      if (!previousMap.has(key)) {
        changes.push({
          type: 'CREATED' as const,
          permission: current,
          timestamp: Date.now(),
          blockNumber: (current.permission as any).blockNumber || 0,
        });
      } else {
        const previous = previousMap.get(key)!;
        const prevActive = this.isActive(previous.permission);
        const currActive = this.isActive(current.permission);
        
        if (prevActive !== currActive) {
          changes.push({
            type: currActive ? 'CREATED' as const : 'REVOKED' as const,
            permission: current,
            timestamp: Date.now(),
            blockNumber: (current.permission as any).blockNumber || 0,
          });
        }
      }
    }
    
    // Find revoked permissions
    for (const [key, previous] of previousMap) {
      if (!currentMap.has(key) && this.isActive(previous.permission)) {
        changes.push({
          type: 'REVOKED' as const,
          permission: previous,
          timestamp: Date.now(),
          blockNumber: (previous.permission as any).blockNumber || 0,
        });
      }
    }
    
    return changes;
  }

  private sortPermissions(permissions: InterpretedPermission[]): InterpretedPermission[] {
    const riskOrder = { high: 0, medium: 1, low: 2 };
    
    return permissions.sort((a, b) => {
      // First sort by risk level
      const riskDiff = riskOrder[a.riskLevel] - riskOrder[b.riskLevel];
      if (riskDiff !== 0) return riskDiff;
      
      // Then by active status (active first)
      const aActive = this.isActive(a.permission);
      const bActive = this.isActive(b.permission);
      if (aActive !== bActive) return aActive ? -1 : 1;
      
      // Finally by timestamp (newest first)
      return b.lastUpdated - a.lastUpdated;
    });
  }

  private getPermissionKey(permission: Permission): string {
    if (permission.type.includes('APPROVAL')) {
      const p = permission as any;
      return `${p.type}:${p.tokenAddress}:${p.spender}:${p.tokenId || ''}`;
    } else if (permission.type.includes('OPERATOR')) {
      const p = permission as any;
      return `${p.type}:${p.contractAddress}:${p.operator}`;
    } else {
      const p = permission as any;
      return `${p.type}:${p.tokenAddress}:${p.spender}:${p.deadline || ''}`;
    }
  }

  private isActive(permission: Permission): boolean {
    if (permission.type.includes('PERMIT')) {
      const p = permission as any;
      return !p.isExpired && p.isActive;
    }
    return (permission as any).isActive;
  }
}

