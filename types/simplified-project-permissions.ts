// Simplified TypeScript types for two-role project permissions system
// This matches the existing codebase with only 'owner' and 'member' roles

export type ProjectRole = 'owner' | 'member';

export type ProjectVisibility = 'private' | 'public';

export type ProjectPermission = 
  | 'view_project'
  | 'create_fragments'
  | 'view_fragments'
  | 'update_own_fragments'
  | 'delete_own_fragments'
  | 'update_all_fragments'
  | 'delete_all_fragments'
  | 'manage_project'
  | 'delete_project'
  | 'manage_members'
  | 'manage_api_keys'
  | 'use_api_keys'
  | 'view_audit_logs';

// Role-based permission matrix for two-role system
export const ROLE_PERMISSIONS: Record<ProjectRole, ProjectPermission[]> = {
  owner: [
    'view_project',
    'create_fragments',
    'view_fragments',
    'update_own_fragments',
    'delete_own_fragments',
    'update_all_fragments',
    'delete_all_fragments',
    'manage_project',
    'delete_project',
    'manage_members',
    'manage_api_keys',
    'view_audit_logs'
  ],
  member: [
    'view_project',
    'create_fragments',
    'view_fragments',
    'update_own_fragments',
    'delete_own_fragments',
    'use_api_keys'
  ]
};

// Database schema types
export interface Project {
  id: string;
  team_id: string;
  name: string;
  description: string | null;
  visibility: ProjectVisibility;
  created_at: string;
  updated_at: string;
}

export interface ProjectMember {
  id: string;
  project_id: string;
  user_id: string;
  role: ProjectRole;
  created_at: string;
  updated_at: string;
}

// Utility functions for permission checking
export function hasPermission(
  userRole: ProjectRole | undefined, 
  permission: ProjectPermission
): boolean {
  if (!userRole) return false;
  return ROLE_PERMISSIONS[userRole]?.includes(permission) || false;
}

export function getUserRole(userId: string, projectId: string): Promise<ProjectRole | null> {
  // This would be implemented in your API layer
  // For now, it's a placeholder
  return Promise.resolve(null);
}

// Frontend hook for checking permissions
export function useProjectPermissions(projectId: string) {
  // This would be implemented with your state management
  // For now, it's a placeholder
  return {
    role: 'member' as ProjectRole,
    hasPermission: (permission: ProjectPermission) => true,
    loading: false
  };
}

// API response types
export interface ProjectWithMembers extends Project {
  members: Array<ProjectMember & { user: { id: string; email: string; name: string } }>;
  fragment_count: number;
}

export interface CreateProjectRequest {
  name: string;
  description?: string;
  visibility?: ProjectVisibility;
}

export interface UpdateProjectRequest {
  name?: string;
  description?: string;
  visibility?: ProjectVisibility;
}

export interface AddProjectMemberRequest {
  user_id: string;
  role: ProjectRole;
}

export interface UpdateProjectMemberRequest {
  role: ProjectRole;
}
