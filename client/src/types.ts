// Re-export types from backend
export interface Approval {
  type: 'ERC20_APPROVAL' | 'ERC721_APPROVAL' | 'ERC1155_APPROVAL';
  tokenAddress: string;
  tokenSymbol?: string;
  tokenName?: string;
  spender: string;
  spenderName?: string;
  amount?: string;
  tokenId?: string;
  transactionHash: string;
  blockNumber: number;
  timestamp: number;
  isActive: boolean;
  isUnlimited: boolean;
}

export interface OperatorPermission {
  type: 'ERC721_OPERATOR' | 'ERC1155_OPERATOR';
  contractAddress: string;
  contractName?: string;
  operator: string;
  operatorName?: string;
  transactionHash: string;
  blockNumber: number;
  timestamp: number;
  isActive: boolean;
}

export interface PermitAuthorization {
  type: 'EIP2612_PERMIT' | 'EIP3009_PERMIT';
  tokenAddress: string;
  tokenSymbol?: string;
  tokenName?: string;
  spender: string;
  spenderName?: string;
  amount?: string;
  deadline: number;
  transactionHash: string;
  blockNumber: number;
  timestamp: number;
  isActive: boolean;
  isExpired: boolean;
}

export type Permission = Approval | OperatorPermission | PermitAuthorization;

export interface InterpretedPermission {
  permission: Permission;
  summary: string;
  description: string;
  riskLevel: 'low' | 'medium' | 'high';
  revocationSteps: string[];
  currentStatus: string;
  lastUpdated: number;
}

export interface WalletPaperTrail {
  address: string;
  permissions: InterpretedPermission[];
  lastScanned: number;
  totalActive: number;
  totalRevoked: number;
}

