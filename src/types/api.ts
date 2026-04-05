// Tipos de respuesta del backend NestJS
// Se irán completando a medida que se implementen los módulos

export interface Tenant {
  id: string
  name: string
  slug: string
  logoUrl: string | null
  primaryColor: string
  isActive: boolean
  createdAt: string
}

export interface LoyaltyProgram {
  id: string
  tenantId: string
  programName: string
  pointsPerScan: number
  gwIssuerId: string | null
  gwClassId: string | null
  awPassTypeIdentifier: string | null
  awTeamIdentifier: string | null
  createdAt: string
}

export interface Member {
  id: string
  tenantId: string
  fullName: string
  email: string
  phone: string
  pointsBalance: number
  qrCode: string
  state: 'ACTIVE' | 'INACTIVE'
  createdAt: string
}

export interface PointTransaction {
  id: string
  memberId: string
  tenantId: string
  delta: number
  type: 'scan' | 'manual_add' | 'manual_deduct'
  notes: string | null
  performedBy: string | null
  createdAt: string
}

export interface DashboardStats {
  totalMembers: number
  totalPointsIssued: number
  transactionsLast30Days: number
  recentTransactions: PointTransaction[]
}
