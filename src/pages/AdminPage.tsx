import { useState, useEffect } from 'react';
import { useProfile } from '@/hooks/useProfile';
import { fetchEmployees, fetchTimeEntries, calculateWorkedHours, formatHours, calculateOvertime, calculateLateMinutes } from '@/services/api';
import type { Employee, WorkSummary } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Users, TrendingUp, AlertTriangle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';
import AppHeader from '@/components/AppHeader';
import AIInsightsPanel from '@/components/AIInsightsPanel';
import AdminAdjustmentRequests from '@/components/AdminAdjustmentRequests';
import LockedAccountsPanel from '@/components/LockedAccountsPanel';

export default function AdminPage() {
  const { isAdmin, loading: profileLoading } = useProfile();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [summaries, setSummaries] = useState<WorkSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<'today' | 'week' | 'month'>('today');

  useEffect(() => {
    if (!profileLoading && !isAdmin) {
      navigate('/');
      toast({ title: 'Acesso negado', description: 'Apenas administradores podem acessar esta página.', variant: 'destructive' });
    }
  }, [isAdmin, profileLoading, navigate, toast]);

  useEffect(() => {
    if (isAdmin) loadSummaries();
  }, [isAdmin, period]);

  const getDateRange = () => {
    const now = new Date();
    const today = now.toISOString().split('T')[0];

    if (period === 'today') return { start: today, end: today };

    if (period === 'week') {
      const weekStart = new Date(now);
      weekStart.setDate(now.getDate() - now.getDay());
      return { start: weekStart.toISOString().split('T')[0], end: today };
    }

    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    return { start: monthStart.toISOString().split('T')[0], end: today };
  };

  const loadSummaries = async () => {
    setLoading(true);
    try {
      const employees = await fetchEmployees();
      const { start, end } = getDateRange();

      const results: WorkSummary[] = await Promise.all(
        employees.map(async (emp) => {
          const entries = await fetchTimeEntries(emp.id, start, end);
          const totalHours = calculateWorkedHours(entries);

          const uniqueDates = [...new Set(entries.map(e => e.data))];
          const workDays = uniqueDates.length;

          const [expectedH1, expectedM1] = emp.hora_inicio_jornada.split(':').map(Number);
          const [expectedH2, expectedM2] = emp.hora_fim_jornada.split(':').map(Number);
          const expectedHoursPerDay = (expectedH2 * 60 + expectedM2 - expectedH1 * 60 - expectedM1) / 60;

          const overtime = calculateOvertime(totalHours, expectedHoursPerDay, workDays);
          const lateMinutes = calculateLateMinutes(entries, emp.hora_inicio_jornada);

          return {
            employee: emp,
            totalHours,
            overtime,
            lateMinutes,
            absences: 0,
            entries,
          };
        })
      );

      setSummaries(results);
    } catch (error: any) {
      toast({ title: 'Erro ao carregar dados', description: error.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  if (profileLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAdmin) return null;

  const periodLabels = { today: 'Hoje', week: 'Esta semana', month: 'Este mês' };

  return (
    <div className="min-h-screen bg-background">
      <AppHeader />

      <main className="page-container space-y-6 py-6">
        {/* Period filter */}
        <div className="flex gap-2">
          {(['today', 'week', 'month'] as const).map((p) => (
            <Button
              key={p}
              variant={period === p ? 'default' : 'outline'}
              size="sm"
              onClick={() => setPeriod(p)}
            >
              {periodLabels[p]}
            </Button>
          ))}
        </div>

        {/* AI Insights */}
        <AIInsightsPanel summaries={summaries} periodLabel={periodLabels[period]} />

        {/* Summary cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="stat-card">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Users className="w-5 h-5 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total funcionários</p>
                <p className="text-2xl font-bold text-foreground">{summaries.length}</p>
              </div>
            </div>
          </div>
          <div className="stat-card">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-accent" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Horas extras totais</p>
                <p className="text-2xl font-bold text-foreground">
                  {formatHours(summaries.reduce((acc, s) => acc + s.overtime, 0))}
                </p>
              </div>
            </div>
          </div>
          <div className="stat-card">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-warning/10 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-warning" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Atrasos totais</p>
                <p className="text-2xl font-bold text-foreground">
                  {summaries.reduce((acc, s) => acc + s.lateMinutes, 0)} min
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Employee table */}
        {loading ? (
          <div className="flex justify-center py-12">
            <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
          </div>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Horas por funcionário — {periodLabels[period]}</CardTitle>
            </CardHeader>
            <CardContent>
              {summaries.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">Nenhum funcionário cadastrado.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-3 px-2 text-muted-foreground font-medium">Funcionário</th>
                        <th className="text-left py-3 px-2 text-muted-foreground font-medium">Cargo</th>
                        <th className="text-right py-3 px-2 text-muted-foreground font-medium">Horas trabalhadas</th>
                        <th className="text-right py-3 px-2 text-muted-foreground font-medium">Horas extras</th>
                        <th className="text-right py-3 px-2 text-muted-foreground font-medium">Atrasos</th>
                        <th className="text-right py-3 px-2 text-muted-foreground font-medium">Registros</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summaries.map(({ employee, totalHours, overtime, lateMinutes, entries }) => (
                        <tr key={employee.id} className="border-b border-border/50 hover:bg-secondary/30 transition-colors">
                          <td className="py-3 px-2 font-medium text-foreground">{employee.nome}</td>
                          <td className="py-3 px-2 text-muted-foreground">{employee.cargo}</td>
                          <td className="py-3 px-2 text-right text-foreground">{formatHours(totalHours)}</td>
                          <td className="py-3 px-2 text-right">
                            <span className={overtime > 0 ? 'text-accent font-medium' : 'text-muted-foreground'}>
                              {formatHours(overtime)}
                            </span>
                          </td>
                          <td className="py-3 px-2 text-right">
                            <span className={lateMinutes > 0 ? 'text-warning font-medium' : 'text-muted-foreground'}>
                              {lateMinutes} min
                            </span>
                          </td>
                          <td className="py-3 px-2 text-right text-muted-foreground">{entries.length}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Locked accounts management */}
        <LockedAccountsPanel />

        {/* Adjustment requests */}
        <AdminAdjustmentRequests />
      </main>
    </div>
  );
}
