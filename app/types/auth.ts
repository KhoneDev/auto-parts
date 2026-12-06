export type UserRole = 'admin' | 'cashier' | 'stock'

export interface User {
  id: number
  name: string
  username: string
  role: UserRole
  is_active: boolean
  created_at: string
}
