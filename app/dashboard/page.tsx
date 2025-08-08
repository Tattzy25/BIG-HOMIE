'use client'

import { useUser } from '@stackframe/stack'
import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { 
  Shield, 
  Key, 
  Users, 
  BarChart3, 
  Settings, 
  Eye, 
  EyeOff, 
  Copy, 
  Plus,
  Trash2,
  AlertTriangle,
  Crown,
  Zap,
  TrendingUp,
  Activity,
  Lock,
  Unlock,
  CreditCard,
  Coins
} from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { toast } from '@/components/ui/use-toast'

// Types for our dashboard data
interface ApiKey {
  id: string
  name: string
  key: string
  permissions: string[]
  lastUsed: string | null
  createdAt: string
  isActive: boolean
  usageCount: number
}

interface TeamMember {
  id: string
  name: string
  email: string
  role: 'owner' | 'member'
  joinedAt: string
  lastActive: string
  avatar?: string
}

interface UsageStats {
  totalCalls: number
  monthlyLimit: number
  tokensUsed: number
  tokensLimit: number
  successRate: number
  avgResponseTime: number
}

interface SubscriptionPlan {
  id: string
  name: string
  price: number
  calls: number
  tokens: number
  features: string[]
  current: boolean
}

export default function DashboardPage() {
  const user = useUser({ or: 'redirect' })
  const [activeTab, setActiveTab] = useState('overview')
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([])
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([])
  const [usageStats, setUsageStats] = useState<UsageStats | null>(null)
  const [showApiKey, setShowApiKey] = useState<string | null>(null)
  const [isCreatingKey, setIsCreatingKey] = useState(false)

  // Mock data - replace with real API calls
  useEffect(() => {
    // Simulate API calls
    setApiKeys([
      {
        id: '1',
        name: 'Production API',
        key: 'sk-proj-abc123...xyz789',
        permissions: ['chat', 'generate', 'fragments'],
        lastUsed: '2024-01-15T10:30:00Z',
        createdAt: '2024-01-01T00:00:00Z',
        isActive: true,
        usageCount: 1250
      },
      {
        id: '2',
        name: 'Development API',
        key: 'sk-proj-def456...uvw012',
        permissions: ['chat', 'generate'],
        lastUsed: null,
        createdAt: '2024-01-10T00:00:00Z',
        isActive: false,
        usageCount: 0
      }
    ])

    setTeamMembers([
      {
        id: '1',
        name: user?.displayName || 'You',
        email: user?.primaryEmail || '',
        role: 'owner',
        joinedAt: '2024-01-01T00:00:00Z',
        lastActive: '2024-01-15T10:30:00Z'
      }
    ])

    setUsageStats({
      totalCalls: 1250,
      monthlyLimit: 2000,
      tokensUsed: 45000,
      tokensLimit: 100000,
      successRate: 98.5,
      avgResponseTime: 1.2
    })
  }, [user])

  const subscriptionPlans: SubscriptionPlan[] = [
    {
      id: 'free',
      name: 'Free',
      price: 0,
      calls: 15,
      tokens: 10000,
      features: ['Basic models', 'Community support', 'Standard rate limits'],
      current: true
    },
    {
      id: 'pro',
      name: 'Pro',
      price: 10,
      calls: 35,
      tokens: 50000,
      features: ['All models', 'Priority support', 'Higher rate limits', 'Advanced analytics'],
      current: false
    },
    {
      id: 'enterprise',
      name: 'Enterprise',
      price: 20,
      calls: 100,
      tokens: 200000,
      features: ['All models', '24/7 support', 'Custom rate limits', 'Advanced analytics', 'Team management'],
      current: false
    }
  ]

  const handleCopyApiKey = (key: string) => {
    navigator.clipboard.writeText(key)
    toast({
      title: 'API Key Copied',
      description: 'The API key has been copied to your clipboard.',
    })
  }

  const handleToggleApiKey = (id: string) => {
    setApiKeys(keys => keys.map(key => 
      key.id === id ? { ...key, isActive: !key.isActive } : key
    ))
    toast({
      title: 'API Key Updated',
      description: 'The API key status has been updated.',
    })
  }

  const handleDeleteApiKey = (id: string) => {
    setApiKeys(keys => keys.filter(key => key.id !== id))
    toast({
      title: 'API Key Deleted',
      description: 'The API key has been permanently deleted.',
      variant: 'destructive'
    })
  }

  return (
    <div className="container mx-auto p-6 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome back, {user?.displayName || 'User'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="flex items-center gap-1">
            <Crown className="h-3 w-3" />
            Free Plan
          </Badge>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview" className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="api-keys" className="flex items-center gap-2">
            <Key className="h-4 w-4" />
            API Keys
          </TabsTrigger>
          <TabsTrigger value="team" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            Team
          </TabsTrigger>
          <TabsTrigger value="analytics" className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4" />
            Analytics
          </TabsTrigger>
          <TabsTrigger value="billing" className="flex items-center gap-2">
            <CreditCard className="h-4 w-4" />
            Billing
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          {/* Usage Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">API Calls</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{usageStats?.totalCalls.toLocaleString()}</div>
                <div className="text-xs text-muted-foreground">
                  of {usageStats?.monthlyLimit.toLocaleString()} this month
                </div>
                <Progress 
                  value={(usageStats?.totalCalls || 0) / (usageStats?.monthlyLimit || 1) * 100} 
                  className="mt-2"
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Tokens Used</CardTitle>
                <Coins className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{usageStats?.tokensUsed.toLocaleString()}</div>
                <div className="text-xs text-muted-foreground">
                  of {usageStats?.tokensLimit.toLocaleString()} available
                </div>
                <Progress 
                  value={(usageStats?.tokensUsed || 0) / (usageStats?.tokensLimit || 1) * 100} 
                  className="mt-2"
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Success Rate</CardTitle>
                <Zap className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{usageStats?.successRate}%</div>
                <div className="text-xs text-muted-foreground">
                  Last 30 days
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Avg Response</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{usageStats?.avgResponseTime}s</div>
                <div className="text-xs text-muted-foreground">
                  Response time
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>Common tasks and shortcuts</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Button variant="outline" className="h-20 flex flex-col gap-2">
                <Key className="h-6 w-6" />
                Create API Key
              </Button>
              <Button variant="outline" className="h-20 flex flex-col gap-2">
                <Users className="h-6 w-6" />
                Invite Team Member
              </Button>
              <Button variant="outline" className="h-20 flex flex-col gap-2">
                <Crown className="h-6 w-6" />
                Upgrade Plan
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* API Keys Tab */}
        <TabsContent value="api-keys" className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold">API Keys</h2>
              <p className="text-muted-foreground">Manage your API keys with bank-vault level security</p>
            </div>
            <Dialog open={isCreatingKey} onOpenChange={setIsCreatingKey}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Create API Key
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Create New API Key</DialogTitle>
                  <DialogDescription>
                    Generate a new encrypted API key for your applications
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="key-name">Key Name</Label>
                    <Input id="key-name" placeholder="e.g., Production API" />
                  </div>
                  <div>
                    <Label htmlFor="key-permissions">Permissions</Label>
                    <Select>
                      <SelectTrigger>
                        <SelectValue placeholder="Select permissions" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="full">Full Access</SelectItem>
                        <SelectItem value="chat">Chat Only</SelectItem>
                        <SelectItem value="generate">Generate Only</SelectItem>
                        <SelectItem value="read">Read Only</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setIsCreatingKey(false)}>
                      Cancel
                    </Button>
                    <Button onClick={() => setIsCreatingKey(false)}>
                      Create Key
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>

          {/* Security Notice */}
          <Alert>
            <Shield className="h-4 w-4" />
            <AlertDescription>
              Your API keys are encrypted using AES-256 encryption and stored in our secure vault. 
              Keys are only decrypted when needed and never logged in plain text.
            </AlertDescription>
          </Alert>

          {/* API Keys List */}
          <div className="space-y-4">
            {apiKeys.map((apiKey) => (
              <Card key={apiKey.id} className="relative">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-primary/10 rounded-lg">
                        <Key className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <CardTitle className="text-lg">{apiKey.name}</CardTitle>
                        <CardDescription>
                          Created {new Date(apiKey.createdAt).toLocaleDateString()}
                          {apiKey.lastUsed && (
                            <> • Last used {new Date(apiKey.lastUsed).toLocaleDateString()}</>
                          )}
                        </CardDescription>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={apiKey.isActive ? 'default' : 'secondary'}>
                        {apiKey.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleToggleApiKey(apiKey.id)}
                      >
                        {apiKey.isActive ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteApiKey(apiKey.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label>API Key</Label>
                    <div className="flex items-center gap-2 mt-1">
                      <Input
                        type={showApiKey === apiKey.id ? 'text' : 'password'}
                        value={apiKey.key}
                        readOnly
                        className="font-mono"
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowApiKey(showApiKey === apiKey.id ? null : apiKey.id)}
                      >
                        {showApiKey === apiKey.id ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleCopyApiKey(apiKey.key)}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-sm text-muted-foreground">
                    <div>
                      Permissions: {apiKey.permissions.join(', ')}
                    </div>
                    <div>
                      Usage: {apiKey.usageCount.toLocaleString()} calls
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Team Tab */}
        <TabsContent value="team" className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold">Team Management</h2>
              <p className="text-muted-foreground">Manage your team members and their permissions</p>
            </div>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Invite Member
            </Button>
          </div>

          <div className="space-y-4">
            {teamMembers.map((member) => (
              <Card key={member.id}>
                <CardContent className="flex items-center justify-between p-6">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                      <Users className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <div className="font-semibold">{member.name}</div>
                      <div className="text-sm text-muted-foreground">{member.email}</div>
                      <div className="text-xs text-muted-foreground">
                        Joined {new Date(member.joinedAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={member.role === 'owner' ? 'default' : 'secondary'}>
                      {member.role}
                    </Badge>
                    {member.role !== 'owner' && (
                      <Button variant="ghost" size="sm">
                        <Settings className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Analytics Tab */}
        <TabsContent value="analytics" className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold">Analytics</h2>
            <p className="text-muted-foreground">Detailed insights into your API usage and performance</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Usage Trends</CardTitle>
                <CardDescription>API calls over time</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-64 flex items-center justify-center text-muted-foreground">
                  Chart placeholder - Usage trends visualization
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Model Usage</CardTitle>
                <CardDescription>Distribution by AI model</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-64 flex items-center justify-center text-muted-foreground">
                  Chart placeholder - Model usage distribution
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Response Times</CardTitle>
                <CardDescription>Performance metrics</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-64 flex items-center justify-center text-muted-foreground">
                  Chart placeholder - Response time metrics
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Error Rates</CardTitle>
                <CardDescription>Success vs error rates</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-64 flex items-center justify-center text-muted-foreground">
                  Chart placeholder - Error rate analysis
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Billing Tab */}
        <TabsContent value="billing" className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold">Billing & Subscription</h2>
            <p className="text-muted-foreground">Manage your subscription and billing preferences</p>
          </div>

          {/* Current Plan */}
          <Card>
            <CardHeader>
              <CardTitle>Current Plan</CardTitle>
              <CardDescription>Your active subscription details</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Crown className="h-8 w-8 text-primary" />
                  <div>
                    <div className="text-xl font-semibold">Free Plan</div>
                    <div className="text-sm text-muted-foreground">
                      15 calls per month • 10,000 tokens • Basic models
                    </div>
                  </div>
                </div>
                <Button>Upgrade Plan</Button>
              </div>
            </CardContent>
          </Card>

          {/* Subscription Plans */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {subscriptionPlans.map((plan) => (
              <Card key={plan.id} className={plan.current ? 'ring-2 ring-primary' : ''}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle>{plan.name}</CardTitle>
                    {plan.current && <Badge>Current</Badge>}
                  </div>
                  <div className="text-3xl font-bold">
                    ${plan.price}
                    <span className="text-sm font-normal text-muted-foreground">/month</span>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>API Calls</span>
                      <span>{plan.calls}/month</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Tokens</span>
                      <span>{plan.tokens.toLocaleString()}</span>
                    </div>
                  </div>
                  <div className="space-y-2">
                    {plan.features.map((feature, index) => (
                      <div key={index} className="flex items-center gap-2 text-sm">
                        <div className="w-1 h-1 bg-primary rounded-full" />
                        {feature}
                      </div>
                    ))}
                  </div>
                  <Button 
                    className="w-full" 
                    variant={plan.current ? 'outline' : 'default'}
                    disabled={plan.current}
                  >
                    {plan.current ? 'Current Plan' : 'Upgrade'}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Token Purchase */}
          <Card>
            <CardHeader>
              <CardTitle>Additional Tokens</CardTitle>
              <CardDescription>Purchase extra tokens for your current plan</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <Card>
                  <CardContent className="p-4 text-center">
                    <div className="text-2xl font-bold">10K</div>
                    <div className="text-sm text-muted-foreground">tokens</div>
                    <div className="text-lg font-semibold mt-2">$5</div>
                    <Button size="sm" className="mt-2">Buy Now</Button>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4 text-center">
                    <div className="text-2xl font-bold">50K</div>
                    <div className="text-sm text-muted-foreground">tokens</div>
                    <div className="text-lg font-semibold mt-2">$20</div>
                    <Button size="sm" className="mt-2">Buy Now</Button>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4 text-center">
                    <div className="text-2xl font-bold">100K</div>
                    <div className="text-sm text-muted-foreground">tokens</div>
                    <div className="text-lg font-semibold mt-2">$35</div>
                    <Button size="sm" className="mt-2">Buy Now</Button>
                  </CardContent>
                </Card>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
