import { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { formatDate } from '@/lib/utils'
import { useAuth } from '@/context/AuthContext'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'

interface Transaction {
  id: number
  amount: string
  type: string
  category: number | null
  category_name: string | null
  date: string
  notes: string
}

interface Category {
  id: number
  name: string
}

export default function Transactions() {
  const { hasPerm } = useAuth()
  const canCreate = hasPerm('transactions.create')
  const canEdit = hasPerm('transactions.update')
  const canDelete = hasPerm('transactions.delete')

  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [page, setPage] = useState(1)
  const [hasNext, setHasNext] = useState(false)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Transaction | null>(null)

  const [filterType, setFilterType] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [filterDateFrom, setFilterDateFrom] = useState('')
  const [filterDateTo, setFilterDateTo] = useState('')

  const [formAmount, setFormAmount] = useState('')
  const [formType, setFormType] = useState('expense')
  const [formCategory, setFormCategory] = useState('')
  const [formDate, setFormDate] = useState(new Date().toISOString().split('T')[0])
  const [formNotes, setFormNotes] = useState('')
  const [formError, setFormError] = useState('')

  const getCategoryName = (id: string) => categories.find(c => String(c.id) === id)?.name ?? ''

  useEffect(() => {
    fetchCategories()
  }, [])

  useEffect(() => {
    fetchTransactions()
  }, [page, filterType, filterCategory, filterDateFrom, filterDateTo])

  const fetchCategories = async () => {
    const res = await api('/categories/')
    if (res.ok) setCategories(await res.json())
  }

  const fetchTransactions = async () => {
    const params = new URLSearchParams()
    params.set('page', String(page))
    if (filterType) params.set('type', filterType)
    if (filterCategory) params.set('category', filterCategory)
    if (filterDateFrom) params.set('date_from', filterDateFrom)
    if (filterDateTo) params.set('date_to', filterDateTo)

    const res = await api(`/transactions/?${params}`)
    if (res.ok) {
      const data = await res.json()
      setTransactions(data.results)
      setHasNext(!!data.next)
    }
  }

  const openCreate = () => {
    setEditing(null)
    setFormAmount('')
    setFormType('expense')
    setFormCategory('')
    setFormDate(new Date().toISOString().split('T')[0])
    setFormNotes('')
    setFormError('')
    setDialogOpen(true)
  }

  const openEdit = (t: Transaction) => {
    setEditing(t)
    setFormAmount(t.amount)
    setFormType(t.type)
    setFormCategory(t.category ? String(t.category) : '')
    setFormDate(t.date)
    setFormNotes(t.notes)
    setFormError('')
    setDialogOpen(true)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')
    const body = {
      amount: formAmount,
      type: formType,
      category: formCategory ? Number(formCategory) : null,
      date: formDate,
      notes: formNotes,
    }

    let res
    if (editing) {
      res = await api(`/transactions/${editing.id}/`, { method: 'PUT', body: JSON.stringify(body) })
    } else {
      res = await api('/transactions/', { method: 'POST', body: JSON.stringify(body) })
    }

    if (res.ok) {
      setDialogOpen(false)
      fetchTransactions()
    } else {
      const data = await res.json()
      setFormError(Object.values(data).flat().join(', ') as string)
    }
  }

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this transaction?')) return
    const res = await api(`/transactions/${id}/`, { method: 'DELETE' })
    if (res.ok) fetchTransactions()
  }

  const exportCSV = async () => {
    const res = await api('/transactions/export/csv/')
    if (res.ok) {
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'transactions.csv'
      a.click()
      URL.revokeObjectURL(url)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Transactions</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={exportCSV}>Export CSV</Button>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            {canCreate && <Button onClick={openCreate}>Add Transaction</Button>}
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editing ? 'Edit Transaction' : 'New Transaction'}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                {formError && <p className="text-destructive text-sm">{formError}</p>}
                <div className="space-y-2">
                  <Label>Amount</Label>
                  <Input type="number" step="0.01" min="0.01" value={formAmount} onChange={e => setFormAmount(e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label>Type</Label>
                  <Select value={formType} onValueChange={v => v && setFormType(v)}>
                    <SelectTrigger>
                      <span className="flex flex-1 text-left">{formType === 'income' ? 'Income' : 'Expense'}</span>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="income">Income</SelectItem>
                      <SelectItem value="expense">Expense</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select value={formCategory} onValueChange={v => v && setFormCategory(v)}>
                    <SelectTrigger>
                      <span className="flex flex-1 text-left text-sm">{formCategory ? getCategoryName(formCategory) : <span className="text-muted-foreground">Select category</span>}</span>
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map(c => (
                        <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Date</Label>
                  <Input type="date" value={formDate} onChange={e => setFormDate(e.target.value)} required />
                </div>
                <div className="space-y-2">
                  <Label>Notes</Label>
                  <Input value={formNotes} onChange={e => setFormNotes(e.target.value)} />
                </div>
                <Button type="submit" className="w-full">{editing ? 'Update' : 'Create'}</Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-sm">Filters</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <Label className="text-xs">Type</Label>
              <Select value={filterType || 'all'} onValueChange={v => { setFilterType(!v || v === 'all' ? '' : v); setPage(1) }}>
                <SelectTrigger>
                  <span className="flex flex-1 text-left text-sm">
                    {filterType === 'income' ? 'Income' : filterType === 'expense' ? 'Expense' : 'All'}
                  </span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  <SelectItem value="income">Income</SelectItem>
                  <SelectItem value="expense">Expense</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Category</Label>
              <Select value={filterCategory || 'all'} onValueChange={v => { setFilterCategory(!v || v === 'all' ? '' : v); setPage(1) }}>
                <SelectTrigger>
                  <span className="flex flex-1 text-left text-sm">
                    {filterCategory ? getCategoryName(filterCategory) : 'All'}
                  </span>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  {categories.map(c => (
                    <SelectItem key={c.id} value={String(c.id)}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">From</Label>
              <Input type="date" value={filterDateFrom} onChange={e => { setFilterDateFrom(e.target.value); setPage(1) }} />
            </div>
            <div>
              <Label className="text-xs">To</Label>
              <Input type="date" value={filterDateTo} onChange={e => { setFilterDateTo(e.target.value); setPage(1) }} />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Notes</TableHead>
                {(canEdit || canDelete) && <TableHead>Actions</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions.map(t => (
                <TableRow key={t.id}>
                  <TableCell>{formatDate(t.date)}</TableCell>
                  <TableCell><Badge variant={t.type === 'income' ? 'default' : 'destructive'}>{t.type}</Badge></TableCell>
                  <TableCell>{t.category_name || '-'}</TableCell>
                  <TableCell>${parseFloat(t.amount).toFixed(2)}</TableCell>
                  <TableCell className="max-w-[200px] truncate">{t.notes}</TableCell>
                  {(canEdit || canDelete) && (
                    <TableCell>
                      <div className="flex gap-1">
                        {canEdit && <Button variant="outline" size="sm" onClick={() => openEdit(t)}>Edit</Button>}
                        {canDelete && <Button variant="destructive" size="sm" onClick={() => handleDelete(t.id)}>Delete</Button>}
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))}
              {transactions.length === 0 && (
                <TableRow><TableCell colSpan={6} className="text-center text-muted-foreground">No transactions found</TableCell></TableRow>
              )}
            </TableBody>
          </Table>

          <div className="flex justify-between items-center mt-4">
            <Button variant="outline" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
            <span className="text-sm text-muted-foreground">Page {page}</span>
            <Button variant="outline" disabled={!hasNext} onClick={() => setPage(p => p + 1)}>Next</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
