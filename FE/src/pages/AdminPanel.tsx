import { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'

interface Role {
  id: number
  name: string
  permissions: { id: number; codename: string }[]
}

interface User {
  id: number
  username: string
  email: string
  roles: { id: number; name: string }[]
  is_active: boolean
}

interface Permission {
  id: number
  codename: string
  description: string
}

export default function AdminPanel() {
  const [tab, setTab] = useState<'users' | 'roles'>('users')
  const [users, setUsers] = useState<User[]>([])
  const [roles, setRoles] = useState<Role[]>([])
  const [permissions, setPermissions] = useState<Permission[]>([])

  const [userDialogOpen, setUserDialogOpen] = useState(false)
  const [newUsername, setNewUsername] = useState('')
  const [newEmail, setNewEmail] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [newRoleIds, setNewRoleIds] = useState<number[]>([])
  const [userError, setUserError] = useState('')

  const [assignDialogOpen, setAssignDialogOpen] = useState(false)
  const [assignUserId, setAssignUserId] = useState<number | null>(null)
  const [assignRoleIds, setAssignRoleIds] = useState<number[]>([])

  const [roleDialogOpen, setRoleDialogOpen] = useState(false)
  const [newRoleName, setNewRoleName] = useState('')
  const [newRolePermIds, setNewRolePermIds] = useState<number[]>([])
  const [roleError, setRoleError] = useState('')

  useEffect(() => {
    fetchUsers()
    fetchRoles()
    fetchPermissions()
  }, [])

  const fetchUsers = async () => {
    const res = await api('/accounts/users/')
    if (res.ok) {
      const data = await res.json()
      setUsers(data.results ?? data)
    }
  }

  const fetchRoles = async () => {
    const res = await api('/accounts/roles/')
    if (res.ok) {
      const data = await res.json()
      setRoles(data.results ?? data)
    }
  }

  const fetchPermissions = async () => {
    const res = await api('/accounts/permissions/')
    if (res.ok) setPermissions(await res.json())
  }

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault()
    setUserError('')
    const res = await api('/accounts/users/', {
      method: 'POST',
      body: JSON.stringify({ username: newUsername, email: newEmail, password: newPassword, role_ids: newRoleIds }),
    })
    if (res.ok) {
      setUserDialogOpen(false)
      setNewUsername(''); setNewEmail(''); setNewPassword(''); setNewRoleIds([])
      fetchUsers()
    } else {
      const data = await res.json()
      setUserError(Object.values(data).flat().join(', ') as string)
    }
  }

  const openAssignRoles = (user: User) => {
    setAssignUserId(user.id)
    setAssignRoleIds(user.roles.map(r => r.id))
    setAssignDialogOpen(true)
  }

  const handleAssignRoles = async () => {
    if (!assignUserId) return
    const res = await api(`/accounts/users/${assignUserId}/assign_roles/`, {
      method: 'POST',
      body: JSON.stringify({ role_ids: assignRoleIds }),
    })
    if (res.ok) {
      setAssignDialogOpen(false)
      fetchUsers()
    }
  }

  const handleDeleteUser = async (id: number) => {
    if (!confirm('Deactivate this user?')) return
    await api(`/accounts/users/${id}/`, { method: 'DELETE' })
    fetchUsers()
  }

  const toggleRole = (roleId: number, list: number[], setter: (v: number[]) => void) => {
    if (list.includes(roleId)) {
      setter(list.filter(id => id !== roleId))
    } else {
      setter([...list, roleId])
    }
  }

  const togglePerm = (permId: number) => {
    if (newRolePermIds.includes(permId)) {
      setNewRolePermIds(newRolePermIds.filter(id => id !== permId))
    } else {
      setNewRolePermIds([...newRolePermIds, permId])
    }
  }

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault()
    setRoleError('')
    const res = await api('/accounts/roles/', {
      method: 'POST',
      body: JSON.stringify({ name: newRoleName, permission_ids: newRolePermIds }),
    })
    if (res.ok) {
      setRoleDialogOpen(false)
      setNewRoleName(''); setNewRolePermIds([])
      fetchRoles()
    } else {
      const data = await res.json()
      setRoleError(Object.values(data).flat().join(', ') as string)
    }
  }

  const handleDeleteRole = async (id: number) => {
    if (!confirm('Delete this role?')) return
    await api(`/accounts/roles/${id}/`, { method: 'DELETE' })
    fetchRoles()
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Admin Panel</h1>

      <div className="flex gap-2">
        <Button variant={tab === 'users' ? 'default' : 'outline'} onClick={() => setTab('users')}>Users</Button>
        <Button variant={tab === 'roles' ? 'default' : 'outline'} onClick={() => setTab('roles')}>Roles</Button>
      </div>

      {tab === 'users' && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Users</CardTitle>
            <Dialog open={userDialogOpen} onOpenChange={setUserDialogOpen}>
              <Button onClick={() => setUserDialogOpen(true)}>Create User</Button>
              <DialogContent>
                <DialogHeader><DialogTitle>Create User</DialogTitle></DialogHeader>
                <form onSubmit={handleCreateUser} className="space-y-4">
                  {userError && <p className="text-destructive text-sm">{userError}</p>}
                  <div className="space-y-2">
                    <Label>Username</Label>
                    <Input value={newUsername} onChange={e => setNewUsername(e.target.value)} required />
                  </div>
                  <div className="space-y-2">
                    <Label>Email</Label>
                    <Input type="email" value={newEmail} onChange={e => setNewEmail(e.target.value)} required />
                  </div>
                  <div className="space-y-2">
                    <Label>Password</Label>
                    <Input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} required minLength={6} />
                  </div>
                  <div className="space-y-2">
                    <Label>Roles</Label>
                    <div className="flex flex-wrap gap-2">
                      {roles.map(r => (
                        <Badge
                          key={r.id}
                          variant={newRoleIds.includes(r.id) ? 'default' : 'outline'}
                          className="cursor-pointer"
                          onClick={() => toggleRole(r.id, newRoleIds, setNewRoleIds)}
                        >{r.name}</Badge>
                      ))}
                    </div>
                  </div>
                  <Button type="submit" className="w-full">Create</Button>
                </form>
              </DialogContent>
            </Dialog>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Username</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Roles</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map(u => (
                  <TableRow key={u.id}>
                    <TableCell>{u.username}</TableCell>
                    <TableCell>{u.email}</TableCell>
                    <TableCell>
                      <div className="flex gap-1 flex-wrap">
                        {u.roles.map(r => <Badge key={r.id} variant="secondary">{r.name}</Badge>)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={u.is_active ? 'default' : 'destructive'}>{u.is_active ? 'Active' : 'Inactive'}</Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button variant="outline" size="sm" onClick={() => openAssignRoles(u)}>Roles</Button>
                        <Button variant="destructive" size="sm" onClick={() => handleDeleteUser(u.id)}>Deactivate</Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Assign Roles</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {roles.map(r => (
                <Badge
                  key={r.id}
                  variant={assignRoleIds.includes(r.id) ? 'default' : 'outline'}
                  className="cursor-pointer"
                  onClick={() => toggleRole(r.id, assignRoleIds, setAssignRoleIds)}
                >{r.name}</Badge>
              ))}
            </div>
            <Button onClick={handleAssignRoles} className="w-full">Save</Button>
          </div>
        </DialogContent>
      </Dialog>

      {tab === 'roles' && (
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Roles</CardTitle>
            <Dialog open={roleDialogOpen} onOpenChange={setRoleDialogOpen}>
              <Button onClick={() => setRoleDialogOpen(true)}>Create Role</Button>
              <DialogContent className="max-h-[80vh] overflow-y-auto">
                <DialogHeader><DialogTitle>Create Role</DialogTitle></DialogHeader>
                <form onSubmit={handleCreateRole} className="space-y-4">
                  {roleError && <p className="text-destructive text-sm">{roleError}</p>}
                  <div className="space-y-2">
                    <Label>Name</Label>
                    <Input value={newRoleName} onChange={e => setNewRoleName(e.target.value)} required />
                  </div>
                  <div className="space-y-2">
                    <Label>Permissions</Label>
                    <div className="flex flex-wrap gap-2 max-h-[300px] overflow-y-auto">
                      {permissions.map(p => (
                        <Badge
                          key={p.id}
                          variant={newRolePermIds.includes(p.id) ? 'default' : 'outline'}
                          className="cursor-pointer"
                          onClick={() => togglePerm(p.id)}
                        >{p.codename}</Badge>
                      ))}
                    </div>
                  </div>
                  <Button type="submit" className="w-full">Create</Button>
                </form>
              </DialogContent>
            </Dialog>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Permissions</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {roles.map(r => (
                  <TableRow key={r.id}>
                    <TableCell className="font-medium">{r.name}</TableCell>
                    <TableCell>
                      <div className="flex gap-1 flex-wrap">
                        {r.permissions.map(p => <Badge key={p.id} variant="outline" className="text-xs">{p.codename}</Badge>)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Button variant="destructive" size="sm" onClick={() => handleDeleteRole(r.id)}>Delete</Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
