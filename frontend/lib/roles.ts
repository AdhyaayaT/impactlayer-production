// User role management utilities
export enum UserRole {
  NONE = 0,
  TEACHER = 1,
  PARENT = 2,
  AUDITOR = 3,
  PROGRAM_MANAGER = 4,
  ADMIN = 5,
}

export const roleLabels: Record<UserRole, string> = {
  [UserRole.NONE]: 'No Role',
  [UserRole.TEACHER]: 'Teacher',
  [UserRole.PARENT]: 'Parent',
  [UserRole.AUDITOR]: 'Auditor',
  [UserRole.PROGRAM_MANAGER]: 'Program Manager',
  [UserRole.ADMIN]: 'Admin',
}

export const roleColors: Record<UserRole, string> = {
  [UserRole.NONE]: 'gray',
  [UserRole.TEACHER]: 'blue',
  [UserRole.PARENT]: 'green',
  [UserRole.AUDITOR]: 'purple',
  [UserRole.PROGRAM_MANAGER]: 'indigo',
  [UserRole.ADMIN]: 'red',
}

// Role-based access control checks
export function canRecordAttendance(role: UserRole): boolean {
  return role === UserRole.TEACHER || role === UserRole.ADMIN
}

export function canConfirmAttendance(role: UserRole): boolean {
  return role === UserRole.PARENT || role === UserRole.ADMIN
}

export function canSubmitAudit(role: UserRole): boolean {
  return role === UserRole.AUDITOR || role === UserRole.ADMIN
}

export function canManagePrograms(role: UserRole): boolean {
  return role === UserRole.PROGRAM_MANAGER || role === UserRole.ADMIN
}

export function canManageRoles(role: UserRole): boolean {
  return role === UserRole.ADMIN
}
