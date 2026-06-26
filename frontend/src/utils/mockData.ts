export interface Contract {
  id: string;
  name: string;
  type: string;
  parties: string[];
  effectiveDate: string;
  expiryDate: string;
  renewalDate: string;
  renewalType: 'automatic' | 'manual' | 'none';
  value: number;
  riskScore: 'low' | 'medium' | 'high';
  status: 'active' | 'expired' | 'pending' | 'renewed';
  risks: {
    title: string;
    description: string;
    severity: 'low' | 'medium' | 'high';
  }[];
  clauses: {
    title: string;
    text: string;
  }[];
  text: string;
  fileId?: string;
  fileName?: string;
}

export const INITIAL_MOCK_CONTRACTS: Contract[] = [];
