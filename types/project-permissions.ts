// LEGENDARY PROJECT PERMISSIONS TYPES
// Type-safe definitions for the project permissions system

export type ProjectRole = 'owner' | 'admin' | 'editor' | 'viewer';

export type ProjectVisibility = 'private' | 'team' | 'public';

// All project permissions - lowercase with : and _ only
export type ProjectPermission =
  // Project Management
  | 'delete_project'
  | 'update_project'
  | 'manage_project_members'
  | 'read_project_members'
  
  // Fragment Management
  | 'create_fragments'
  | 'read_fragments'
  | 'update_fragments'
  | 'delete_fragments'
  
  // API Key Management
  | 'create_api_keys'
  | 'read_api_keys'
  | 'update_api_keys'
  | 'delete_api_keys'
  | 'use_api_keys'
  
  // Session Management
  | 'create_sessions'
  | 'read_sessions'
  | 'update_sessions'
  | 'delete_sessions'
  
  // Execution & Monitoring
  | 'create_executions'
  | 'read_executions'
  | 'create_audit_logs'
  | 'read_audit_logs'
  
  // Advanced Features
  | 'manage_project_settings'
  | 'change_project_visibility'
  | 'manage_billing'
  | 'view_analytics'
  | 'export_data'
  | 'import_data'
  | 'manage_integrations'
  | 'manage_webhooks'
  | 'read_webhooks'
  | 'manage_templates'
  | 'use_templates'
  | 'manage_environments'
  | 'use_environments';

// Role-based permission matrix
export const ROLE_PERMISSIONS: Record<ProjectRole, ProjectPermission[]> = {
  owner: [
    'delete_project',
    'update_project',
    'manage_project_members',
    'read_project_members',
    'create_fragments',
    'read_fragments',
    'update_fragments',
    'delete_fragments',
    'create_api_keys',
    'read_api_keys',
    'update_api_keys',
    'delete_api_keys',
    'use_api_keys',
    'create_sessions',
    'read_sessions',
    'update_sessions',
    'delete_sessions',
    'create_executions',
    'read_executions',
    'create_audit_logs',
    'read_audit_logs',
    'manage_project_settings',
    'change_project_visibility',
    'manage_billing',
    'view_analytics',
    'export_data',
    'import_data',
    'manage_integrations',
    'manage_webhooks',
    'read_webhooks',
    'manage_templates',
    'use_templates',
    'manage_environments',
    'use_environments'
  ],
  admin: [
    'update_project',
    'manage_project_members',
    'read_project_members',
    'create_fragments',
    'read_fragments',
    'update_fragments',
    'delete_fragments',
    'create_api_keys',
    'read_api_keys',
    'update_api_keys',
    'create_sessions',
    'read_sessions',
    'update_sessions',
    'delete_sessions',
    'create_executions',
    'read_executions',
    'create_audit_logs',
    'read_audit_logs',
    'manage_project_settings',
    'change_project_visibility',
    'view_analytics',
    'export_data',
    'import_data',
    'manage_integrations',
    'manage_webhooks',
    'read_webhooks',
    'manage_templates',
    'use_templates',
    'manage_environments',
    'use_environments'
  ],
  editor: [
    'read_project_members',
    'create_fragments',
    'read_fragments',
    'update_fragments',
    'delete_fragments',
    'create_api_keys',
    'read_api_keys',
    'update_api_keys',
    'use_api_keys',
    'create_sessions',
    'read_sessions',
    'update_sessions',
    'delete_sessions',
    'create_executions',
    'read_executions',
    'create_audit_logs',
    'read_audit_logs',
    'view_analytics',
    'export_data',
    'import_data',
    'manage_webhooks',
    'read_webhooks',
    'manage_templates',
    'use_templates',
    'manage_environments',
    'use_environments'
  ],
  viewer: [
    'read_project_members',
    'read_fragments',
    'read_api_keys',
    'read_sessions',
    'read_executions',
    'read_audit_logs',
    'read_webhooks',
    'use_templates',
    'use_environments'
  ]
};

// Database schema types
export interface Project {
  id: string;
  team_id: string;
  name: string;
  description: string | null;
  visibility: ProjectVisibility;
  metadata: Record<string, any> | null;
  created_by: string;
  created_at: Date;
  updated_at: Date;
}

export interface ProjectMember {
  id: string;
  project_id: string;
  user_id: string;
  role: ProjectRole;
  permissions: ProjectPermission[] | null;
  created_at: Date;
  updated_at: Date;
}

// Permission checking utilities
export interface PermissionCheck {
  hasPermission: boolean;
  role: ProjectRole | null;
  projectId: string;
  userId: string;
}

// API request/response types
export interface CreateProjectRequest {
  name: string;
  description?: string;
  visibility?: ProjectVisibility;
  metadata?: Record<string, any>;
}

export interface UpdateProjectRequest {
  name?: string;
  description?: string;
  visibility?: ProjectVisibility;
  metadata?: Record<string, any>;
}

export interface AddProjectMemberRequest {
  userId: string;
  role: ProjectRole;
  permissions?: ProjectPermission[];
}

export interface UpdateProjectMemberRequest {
  role?: ProjectRole;
  permissions?: ProjectPermission[];
}

// Utility functions for permission checking
export function hasPermission(
  userRole: ProjectRole,
  permission: ProjectPermission
): boolean {
  return ROLE_PERMISSIONS[userRole].includes(permission);
}

export function getRolePermissions(role: ProjectRole): ProjectPermission[] {
  return ROLE_PERMISSIONS[role];
}

export function isValidPermission(permission: string): permission is ProjectPermission {
  const allPermissions = Object.values(ROLE_PERMISSIONS).flat();
  return allPermissions.includes(permission as ProjectPermission);
}

export function validatePermissions(permissions: string[]): ProjectPermission[] {
  return permissions.filter(isValidPermission);
}

// SQL helper function signatures (for reference)
export interface SQLPermissionHelpers {
  has_project_permission: (projectId: string, permission: string) => boolean;
  get_project_role: (projectId: string) => ProjectRole | null;
  get_internal_user_id: () => string;
}

// Error types
export interface PermissionError {
  code: 'INSUFFICIENT_PERMISSIONS' | 'PROJECT_NOT_FOUND' | 'USER_NOT_FOUND';
  message: string;
  projectId?: string;
  permission?: ProjectPermission;
  role?: ProjectRole;
}

// Frontend state types
export interface ProjectPermissionsState {
  projectId: string;
  role: ProjectRole;
  permissions: ProjectPermission[];
  loading: boolean;
  error: PermissionError | null;
}

// Database query result types
export interface ProjectWithPermissions extends Project {
  userRole: ProjectRole;
  userPermissions: ProjectPermission[];
}

export interface ProjectMemberWithUser extends ProjectMember {
  user: {
    id: string;
    email: string;
    name: string;
    avatar_url: string | null;
  };
}