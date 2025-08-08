'use client'

import { useAuth } from '@/lib/auth'
import { isAdmin, getAdminStats, getAllUsers, getApiKeysStatus, type AdminStats, type UserManagement, type ApiKeyInfo } from '@/lib/admin'
import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Progress } from '@/components/ui/progress'
import { 
  Shield, 
  Users, 
  Activity, 
  Database, 
  Key, 
  Settings, 
  AlertTriangle,
  CheckCircle,
  XCircle,
  TrendingUp,
  Server,
  Eye,
  EyeOff,
  RefreshCw,
  Download,
  UserX,
  UserCheck,
  Crown,
  Zap
} from 'lucide-react'
import Link from 'next/link'

export default function AdminPage() {
  const { session } = useAuth(() => {}, () => {})
  const [adminStats, setAdminStats] = useState<AdminStats | null>(null)
  const [users, setUsers] = useState<UserManagement[]>([])
  const [apiKeys, setApiKeys] = useState<ApiKeyInfo[]>([])
  const [loading, setLoading] = useState(true)
  const [showApiKeys, setShowApiKeys] = useState(false)

  useEffect(() => {
    const loadAdminData = async () => {
      try {
        const [stats, userList, keyStatus] = await Promise.all([
          getAdminStats(),
          getAllUsers(),
          getApiKeysStatus()
        ])
        
        setAdminStats(stats)
        setUsers(userList)
        setApiKeys(keyStatus)
      } catch (error) {
        console.error('Failed to load admin data:', error)
      } finally {
        setLoading(false)
      }
    }

    if (session && isAdmin(session)) {
      loadAdminData()
    } else {
      setLoading(false)
    }
  }, [session])

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="w-96">
          <CardHeader className="text-center">
            <CardTitle>Access Required</CardTitle>
            <CardDescription>Please sign in to access the admin panel</CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <Link href="/sign-in">
              <Button>Sign In</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (!isAdmin(session)) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="w-96">
          <CardHeader className="text-center">
            <CardTitle className="flex items-center justify-center space-x-2">
              <Shield className="h-6 w-6 text-red-500" />
              <span>Access Denied</span>
            </CardTitle>
            <CardDescription>You don&apos;t have permission to access the admin panel</CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <Link href="/dashboard">
              <Button variant="outline">Go to Dashboard</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    )
  }

  const getHealthIcon = (status: 'healthy' | 'warning' | 'error') => {
    switch (status) {
      case 'healthy':
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case 'warning':
        return <AlertTriangle className="h-5 w-5 text-yellow-500" />
      case 'error':
        return <XCircle className="h-5 w-5 text-red-500" />
    }
  }

  const getStatusBadge = (status: 'active' | 'suspended' | 'pending') => {
    const variants = {
      active: 'default',
      suspended: 'destructive',
      pending: 'secondary'
    } as const
    
    return <Badge variant={variants[status]}>{status}</Badge>
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-4">
            <div className="p-3 bg-red-100 dark:bg-red-900/20 rounded-lg">
              <Shield className="h-8 w-8 text-red-600 dark:text-red-400" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-slate-900 dark:text-slate-100">
                Admin Dashboard
              </h1>
              <p className="text-slate-600 dark:text-slate-400">
                System administration and management
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Link href="/dashboard">
              <Button variant="outline">User Dashboard</Button>
            </Link>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => window.location.reload()}
              className="flex items-center space-x-2"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Refresh</span>
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {[...Array(4)].map((_, i) => (
              <Card key={i} className="animate-pulse">
                <CardHeader className="pb-2">
                  <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded" />
                </CardHeader>
                <CardContent>
                  <div className="h-8 bg-slate-200 dark:bg-slate-700 rounded mb-2" />
                  <div className="h-3 bg-slate-200 dark:bg-slate-700 rounded" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <>
            {/* System Overview */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <Card className="bg-gradient-to-r from-blue-500 to-blue-600 text-white">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium opacity-90 flex items-center space-x-2">
                    <Users className="h-4 w-4" />
                    <span>Total Users</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{adminStats?.totalUsers.toLocaleString()}</div>
                  <p className="text-xs opacity-75">Registered accounts</p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-r from-green-500 to-green-600 text-white">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium opacity-90 flex items-center space-x-2">
                    <Activity className="h-4 w-4" />
                    <span>Active Sessions</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{adminStats?.totalSessions.toLocaleString()}</div>
                  <p className="text-xs opacity-75">Current sessions</p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-r from-purple-500 to-purple-600 text-white">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium opacity-90 flex items-center space-x-2">
                    <TrendingUp className="h-4 w-4" />
                    <span>API Calls</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {Object.values(adminStats?.apiUsage || {}).reduce((a, b) => a + b, 0).toLocaleString()}
                  </div>
                  <p className="text-xs opacity-75">This month</p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-r from-orange-500 to-orange-600 text-white">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium opacity-90 flex items-center space-x-2">
                    <Server className="h-4 w-4" />
                    <span>System Health</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">Healthy</div>
                  <p className="text-xs opacity-75">All systems operational</p>
                </CardContent>
              </Card>
            </div>

            {/* System Health Status */}
            <Card className="mb-8">
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Server className="h-5 w-5" />
                  <span>System Health</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <Database className="h-6 w-6 text-slate-600 dark:text-slate-400" />
                      <span className="font-medium">Database</span>
                    </div>
                    {getHealthIcon(adminStats?.systemHealth.database || 'healthy')}
                  </div>
                  <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <Key className="h-6 w-6 text-slate-600 dark:text-slate-400" />
                      <span className="font-medium">APIs</span>
                    </div>
                    {getHealthIcon(adminStats?.systemHealth.apis || 'healthy')}
                  </div>
                  <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <Activity className="h-6 w-6 text-slate-600 dark:text-slate-400" />
                      <span className="font-medium">Storage</span>
                    </div>
                    {getHealthIcon(adminStats?.systemHealth.storage || 'healthy')}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Main Admin Content */}
            <Tabs defaultValue="users" className="space-y-6">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="users" className="flex items-center space-x-2">
                  <Users className="h-4 w-4" />
                  <span>Users</span>
                </TabsTrigger>
                <TabsTrigger value="analytics" className="flex items-center space-x-2">
                  <TrendingUp className="h-4 w-4" />
                  <span>Analytics</span>
                </TabsTrigger>
                <TabsTrigger value="api-keys" className="flex items-center space-x-2">
                  <Key className="h-4 w-4" />
                  <span>API Keys</span>
                </TabsTrigger>
                <TabsTrigger value="settings" className="flex items-center space-x-2">
                  <Settings className="h-4 w-4" />
                  <span>Settings</span>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="users" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>User Management</CardTitle>
                    <CardDescription>Manage user accounts and permissions</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {users.map((user) => (
                        <div key={user.id} className="flex items-center justify-between p-4 border rounded-lg">
                          <div className="flex items-center space-x-4">
                            <Avatar>
                              <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <div>
                              <div className="font-medium">{user.name}</div>
                              <div className="text-sm text-slate-500">{user.email}</div>
                              <div className="text-xs text-slate-400">
                                Joined {user.createdAt} • Last active {user.lastActive}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center space-x-3">
                            <Badge variant={user.tier === 'pro' ? 'default' : 'secondary'} className="flex items-center space-x-1">
                              {user.tier === 'pro' ? <Crown className="h-3 w-3" /> : <Zap className="h-3 w-3" />}
                              <span>{user.tier.toUpperCase()}</span>
                            </Badge>
                            {getStatusBadge(user.status)}
                            <div className="text-sm text-slate-500">
                              {user.apiUsage} calls
                            </div>
                            <Button variant="outline" size="sm">
                              {user.status === 'active' ? <UserX className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="analytics" className="space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>API Usage by Provider</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {adminStats && Object.entries(adminStats.apiUsage).map(([provider, usage]) => (
                        <div key={provider} className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="capitalize">{provider}</span>
                            <span>{usage.toLocaleString()} calls</span>
                          </div>
                          <Progress value={(usage / Math.max(...Object.values(adminStats.apiUsage))) * 100} />
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>System Metrics</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-slate-600 dark:text-slate-400">Uptime</span>
                        <span className="text-sm font-medium">99.9%</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-slate-600 dark:text-slate-400">Response Time</span>
                        <span className="text-sm font-medium">245ms</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-slate-600 dark:text-slate-400">Error Rate</span>
                        <span className="text-sm font-medium">0.1%</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-slate-600 dark:text-slate-400">Active Connections</span>
                        <span className="text-sm font-medium">1,247</span>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </TabsContent>

              <TabsContent value="api-keys" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center justify-between">
                      <span>API Key Management</span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowApiKeys(!showApiKeys)}
                        className="flex items-center space-x-2"
                      >
                        {showApiKeys ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        <span>{showApiKeys ? 'Hide' : 'Show'} Keys</span>
                      </Button>
                    </CardTitle>
                    <CardDescription>Monitor and manage API key status</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {apiKeys.map((apiKey) => (
                        <div key={apiKey.name} className="flex items-center justify-between p-4 border rounded-lg">
                          <div className="flex items-center space-x-4">
                            <div className="p-2 bg-slate-100 dark:bg-slate-800 rounded">
                              <Key className="h-4 w-4" />
                            </div>
                            <div>
                              <div className="font-medium">{apiKey.name}</div>
                              <div className="text-sm text-slate-500 font-mono">
                                {showApiKeys ? apiKey.key : '••••••••••••••••'}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center space-x-3">
                            <Badge variant={apiKey.status === 'active' ? 'default' : 'secondary'}>
                              {apiKey.status}
                            </Badge>
                            <div className="text-sm text-slate-500">
                              {apiKey.usage} calls
                            </div>
                            <div className="text-xs text-slate-400">
                              Last used: {apiKey.lastUsed}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="settings" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>System Settings</CardTitle>
                    <CardDescription>Configure system-wide settings and preferences</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between p-4 border rounded-lg">
                        <div>
                          <div className="font-medium">Maintenance Mode</div>
                          <div className="text-sm text-slate-500">Enable maintenance mode for system updates</div>
                        </div>
                        <Button variant="outline" size="sm">
                          Disabled
                        </Button>
                      </div>
                      
                      <div className="flex items-center justify-between p-4 border rounded-lg">
                        <div>
                          <div className="font-medium">Rate Limiting</div>
                          <div className="text-sm text-slate-500">Configure API rate limits</div>
                        </div>
                        <Button variant="outline" size="sm">
                          Configure
                        </Button>
                      </div>

                      <div className="flex items-center justify-between p-4 border rounded-lg">
                        <div>
                          <div className="font-medium">Backup System</div>
                          <div className="text-sm text-slate-500">Manage automated backups</div>
                        </div>
                        <Button variant="outline" size="sm" className="flex items-center space-x-2">
                          <Download className="h-4 w-4" />
                          <span>Download</span>
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </>
        )}
      </div>
    </div>
  )
}
