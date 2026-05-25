import { useState, useEffect, useMemo } from 'react';
import { fetchEmployees, fetchTimeEntries, calculateWorkedHours, calculateOvertime, calculateLateMinutes, formatHours } from '@/services/api';
import type { Employee, TimeEntry } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, Clock, TrendingUp, AlertTriangle, CalendarX } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';

export default function ReportsPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [entries, setEntries] = useState<TimeEntry[]>([]);
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return d.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [loading, setLoading] = useState(false);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [emps, ents] = await Promise.all([
        fetchEmployees(),
        fetchTimeEntries(undefined, startDate, endDate),
      ]);
      setEmployees(emps);
      setEntries(ents);
    } catch (error: any) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const reports = useMemo(() => {
    // Count work days in the period
    const start = new Date(startDate);
    const end = new Date(endDate);
    let workDays = 0;
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const day = d.getDay();
      if (day !== 0 && day !== 6) workDays++;
    }

    return employees.map(emp => {
      const empEntries = entries.filter(e => e.employee_id === emp.id);
      const workedHours = calculateWorkedHours(empEntries);
      
      const [startH, startM] = emp.hora_inicio_jornada.split(':').map(Number);
      const [endH, endM] = emp.hora_fim_jornada.split(':').map(Number);
      const expectedHoursPerDay = (endH * 60 + endM - startH * 60 - startM) / 60;
      
      const overtime = calculateOvertime(workedHours, expectedHoursPerDay, workDays);
      const lateMinutes = calculateLateMinutes(empEntries, emp.hora_inicio_jornada);

      // Calculate absences (work days without any entry)
      const datesWithEntries = new Set(empEntries.map(e => e.data));
      let absences = 0;
      for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
        const day = d.getDay();
        if (day !== 0 && day !== 6) {
          const dateStr = d.toISOString().split('T')[0];
          if (!datesWithEntries.has(dateStr)) absences++;
        }
      }

      return { employee: emp, workedHours, overtime, lateMinutes, absences };
    });
  }, [employees, entries, startDate, endDate]);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="page-container flex items-center justify-between py-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate('/')}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="text-xl font-bold font-heading text-foreground">Relatórios</h1>
          </div>
        </div>
      </header>

      <main className="page-container space-y-6">
        {/* Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-wrap gap-4 items-end">
              <div className="space-y-2">
                <Label>Data inicial</Label>
                <Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Data final</Label>
                <Input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} />
              </div>
              <Button onClick={loadData} disabled={loading}>
                {loading ? 'Carregando...' : 'Filtrar'}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Reports */}
        {reports.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-muted-foreground">Nenhum funcionário cadastrado</p>
          </div>
        ) : (
          <div className="space-y-4">
            {reports.map(({ employee, workedHours, overtime, lateMinutes, absences }) => (
              <Card key={employee.id}>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">{employee.nome}</CardTitle>
                  <p className="text-sm text-muted-foreground">{employee.cargo}</p>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
                        <Clock className="w-4 h-4 text-primary" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Horas trabalhadas</p>
                        <p className="font-semibold text-foreground">{formatHours(workedHours)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-success/10 flex items-center justify-center">
                        <TrendingUp className="w-4 h-4 text-success" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Horas extras</p>
                        <p className="font-semibold text-foreground">{formatHours(overtime)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-warning/10 flex items-center justify-center">
                        <AlertTriangle className="w-4 h-4 text-warning" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Atrasos</p>
                        <p className="font-semibold text-foreground">{lateMinutes} min</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-destructive/10 flex items-center justify-center">
                        <CalendarX className="w-4 h-4 text-destructive" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Faltas</p>
                        <p className="font-semibold text-foreground">{absences} dias</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
