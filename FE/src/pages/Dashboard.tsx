import { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { formatDate } from '@/lib/utils'
import { useAuth } from '@/context/AuthContext'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'

interface Summary {
  total_income: number
  total_expenses: number
  balance: number
  transaction_count: number
}

interface RecentItem {
  id: number
  amount: string
  type: string
  category: string | null
  date: string
  notes: string
}

interface MonthlyItem {
  month: string
  income: number
  expense: number
}

interface CategoryItem {
  category: string
  total: number
  count: number
}

interface Transaction {
  id: number
  amount: string
  type: string
  category_name: string | null
  date: string
  notes: string
}

export default function Dashboard() {
  const { hasPerm } = useAuth()
  const canAnalytics = hasPerm('analytics.view')

  const [summary, setSummary] = useState<Summary | null>(null)
  const [recent, setRecent] = useState<RecentItem[]>([])
  const [monthly, setMonthly] = useState<MonthlyItem[]>([])
  const [catBreakdown, setCatBreakdown] = useState<{ income: CategoryItem[]; expense: CategoryItem[] }>({ income: [], expense: [] })
  const [transactions, setTransactions] = useState<Transaction[]>([])

  useEffect(() => {
    fetchData()
  }, [])

  const fetchData = async () => {
    if (canAnalytics) {
      const [sumRes, recentRes, monthlyRes, catRes] = await Promise.all([
        api('/analytics/summary/'),
        api('/analytics/recent-activity/'),
        api('/analytics/monthly-totals/'),
        api('/analytics/category-breakdown/'),
      ])
      if (sumRes.ok) setSummary(await sumRes.json())
      if (recentRes.ok) setRecent(await recentRes.json())
      if (monthlyRes.ok) setMonthly(await monthlyRes.json())
      if (catRes.ok) setCatBreakdown(await catRes.json())
    } else {
      const res = await api('/transactions/?page=1')
      if (res.ok) {
        const data = await res.json()
        setTransactions(data.results)
      }
    }
  }

  if (!canAnalytics) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <Card>
          <CardHeader><CardTitle>Recent Transactions</CardTitle></CardHeader>
          <CardContent>
            {transactions.length === 0 ? (
              <p className="text-muted-foreground">No transactions yet</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Notes</TableHead>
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
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Total Income</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-bold text-green-600">${summary?.total_income?.toFixed(2) ?? '0.00'}</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Total Expenses</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-bold text-red-600">${summary?.total_expenses?.toFixed(2) ?? '0.00'}</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Balance</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-bold">${summary?.balance?.toFixed(2) ?? '0.00'}</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">Transactions</CardTitle></CardHeader>
          <CardContent><p className="text-2xl font-bold">{summary?.transaction_count ?? 0}</p></CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>Recent Activity</CardTitle></CardHeader>
          <CardContent>
            {recent.length === 0 ? (
              <p className="text-muted-foreground">No transactions yet</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Amount</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recent.map(t => (
                    <TableRow key={t.id}>
                      <TableCell>{formatDate(t.date)}</TableCell>
                      <TableCell>{t.category || '-'}</TableCell>
                      <TableCell>
                        <Badge variant={t.type === 'income' ? 'default' : 'destructive'}>
                          {t.type === 'income' ? '+' : '-'}${parseFloat(t.amount).toFixed(2)}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Monthly Totals</CardTitle></CardHeader>
          <CardContent>
            {monthly.length === 0 ? (
              <p className="text-muted-foreground">No data</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Month</TableHead>
                    <TableHead>Income</TableHead>
                    <TableHead>Expense</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {monthly.map(m => (
                    <TableRow key={m.month}>
                      <TableCell>{m.month}</TableCell>
                      <TableCell className="text-green-600">${m.income.toFixed(2)}</TableCell>
                      <TableCell className="text-red-600">${m.expense.toFixed(2)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle>Income by Category</CardTitle></CardHeader>
          <CardContent>
            {catBreakdown.income.length === 0 ? <p className="text-muted-foreground">No income data</p> : (
              <Table>
                <TableHeader><TableRow><TableHead>Category</TableHead><TableHead>Total</TableHead><TableHead>Count</TableHead></TableRow></TableHeader>
                <TableBody>
                  {catBreakdown.income.map(c => (
                    <TableRow key={c.category}><TableCell>{c.category}</TableCell><TableCell className="text-green-600">${c.total.toFixed(2)}</TableCell><TableCell>{c.count}</TableCell></TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Expenses by Category</CardTitle></CardHeader>
          <CardContent>
            {catBreakdown.expense.length === 0 ? <p className="text-muted-foreground">No expense data</p> : (
              <Table>
                <TableHeader><TableRow><TableHead>Category</TableHead><TableHead>Total</TableHead><TableHead>Count</TableHead></TableRow></TableHeader>
                <TableBody>
                  {catBreakdown.expense.map(c => (
                    <TableRow key={c.category}><TableCell>{c.category}</TableCell><TableCell className="text-red-600">${c.total.toFixed(2)}</TableCell><TableCell>{c.count}</TableCell></TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
