import { useState, useEffect } from 'react';
import { fetchEmployees, clockIn, fetchTimeEntries, formatHours, calculateWorkedHours, getGeolocation } from '@/services/api';
import { supabase } from '@/integrations/supabase/client';
import type { Employee, TimeEntry } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Clock, Users, TrendingUp, UserPlus, MapPin, MapPinOff, BarChart3, Shield, LogOut, CalendarDays, Timer, AlertTriangle, Menu } from 'lucide-react';
import LocationMap from '@/components/LocationMap';
import TimeEntryActions from '@/components/TimeEntryActions';
import RequestAdjustment from '@/components/RequestAdjustment';
import { useToast } from '@/hooks/use-toast';
import { useNavigate, useLocation } from 'react-router-dom';
import { useProfile } from '@/hooks/useProfile';
import { useAuth } from '@/hooks/useAuth';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';

export default function Dashboard() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { profile, isAdmin } = useProfile();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [recentEntries, setRecentEntries] = useState<TimeEntry[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState<string>('');
  const [clocking, setClocking] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [expandedEntry, setExpandedEntry] = useState<string | null>(null);
  const [geoStatus, setGeoStatus] = useState<'idle' | 'fetching' | 'success' | 'denied'>('idle');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => { loadData(); }, [profile, isAdmin]);

  const loadData = async () => {
    try {
      if (!profile) return;
      
      if (isAdmin) {
        // Admin sees all employees
        const emps = await fetchEmployees();
        setEmployees(emps);
        if (emps.length > 0) {
          setSelectedEmployee(emps[0].id);
          const entries = await fetchTimeEntries(emps[0].id);
          setRecentEntries(entries.slice(0, 10));
        }
      } else {
        // Employee: find their own employee record via user_id
        const { data: myEmployee } = await supabase
          .from('employees')
          .select('*')
          .eq('user_id', user?.id)
          .single();
        
        if (myEmployee) {
          setEmployees([myEmployee as Employee]);
          setSelectedEmployee(myEmployee.id);
          const entries = await fetchTimeEntries(myEmployee.id);
          setRecentEntries(entries.slice(0, 10));
        }
      }
    } catch (error: any) {
      toast({ title: 'Erro ao carregar dados', description: error.message, variant: 'destructive' });
    }
  };

  const reloadEntries = async () => {
    if (!selectedEmployee) return;
    const entries = await fetchTimeEntries(selectedEmployee);
    setRecentEntries(entries.slice(0, 10));
  };

  const handleClockIn = async () => {
    if (!selectedEmployee) {
      toast({ title: 'Selecione um funcionário', variant: 'destructive' });
      return;
    }
    setClocking(true);
    setGeoStatus('fetching');
    try {
      const coords = await getGeolocation();
      setGeoStatus(coords ? 'success' : 'denied');
      const entry = await clockIn(selectedEmployee, coords);
      const accuracyNote = coords?.accuracy && coords.accuracy > 500 ? ` • ⚠️ Precisão: ~${Math.round(coords.accuracy)}m (Wi-Fi/IP)` : '';
      toast({
        title: entry.tipo === 'entrada' ? '✅ Entrada registrada!' : '🔴 Saída registrada!',
        description: `${entry.hora} - ${entry.data}${coords ? ' • 📍 Localização capturada' + accuracyNote : ' • Sem localização'}`,
      });
      await reloadEntries();
    } catch (error: any) {
      toast({ title: 'Erro ao bater ponto', description: error.message, variant: 'destructive' });
    } finally {
      setClocking(false);
      setTimeout(() => setGeoStatus('idle'), 4000);
    }
  };

  const todayStr = currentTime.toISOString().split('T')[0];
  const todayEntries = recentEntries.filter(e => e.data === todayStr);
  const todayHours = calculateWorkedHours(todayEntries);

  const greeting = () => {
    const h = currentTime.getHours();
    if (h < 12) return 'Bom dia';
    if (h < 18) return 'Boa tarde';
    return 'Boa noite';
  };

  const selectedEmpName = employees.find(e => e.id === selectedEmployee)?.nome ?? '';

  return (
    <div className="min-h-screen bg-dashboard-gradient pb-24 md:pb-8">
      {/* Header */}
      <header className="px-4 sm:px-6 pt-6 pb-4">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-accent/20 flex items-center justify-center">
              <Clock className="w-6 h-6 text-accent" />
            </div>
            <div>
              <h1 className="text-lg font-bold font-heading text-foreground leading-tight">PontoSync</h1>
              <p className="text-sm text-muted-foreground">
                {greeting()}, {profile?.full_name?.split(' ')[0] || 'Usuário'}!
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {/* Desktop nav */}
            <div className="hidden md:flex items-center gap-1">
              {isAdmin && (
                <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground" onClick={() => navigate('/employees')}>
                  <Users className="w-4 h-4 mr-1.5" />Funcionários
                </Button>
              )}
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground" onClick={() => navigate('/reports')}>
                <BarChart3 className="w-4 h-4 mr-1.5" />Relatórios
              </Button>
              {isAdmin && (
                <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground" onClick={() => navigate('/admin')}>
                  <Shield className="w-4 h-4 mr-1.5" />Admin
                </Button>
              )}
              <Button variant="ghost" size="icon" className="text-muted-foreground hover:text-foreground" onClick={signOut}>
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
            {/* Mobile menu */}
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild className="md:hidden">
                <Button variant="ghost" size="icon" className="text-muted-foreground">
                  <Menu className="w-5 h-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="right" className="w-64 bg-card border-border">
                <div className="flex flex-col gap-2 mt-8">
                  {isAdmin && (
                    <Button variant="ghost" className="justify-start" onClick={() => { navigate('/employees'); setMobileMenuOpen(false); }}>
                      <Users className="w-4 h-4 mr-3" />Funcionários
                    </Button>
                  )}
                  <Button variant="ghost" className="justify-start" onClick={() => { navigate('/reports'); setMobileMenuOpen(false); }}>
                    <BarChart3 className="w-4 h-4 mr-3" />Relatórios
                  </Button>
                  {isAdmin && (
                    <Button variant="ghost" className="justify-start" onClick={() => { navigate('/admin'); setMobileMenuOpen(false); }}>
                      <Shield className="w-4 h-4 mr-3" />Admin
                    </Button>
                  )}
                  <div className="border-t border-border my-2" />
                  <Button variant="ghost" className="justify-start text-destructive" onClick={() => { signOut(); setMobileMenuOpen(false); }}>
                    <LogOut className="w-4 h-4 mr-3" />Sair
                  </Button>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <main className="px-4 sm:px-6 max-w-5xl mx-auto space-y-6">
        {/* Employee selector - admin only */}
        {isAdmin && employees.length > 0 && (
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-muted-foreground shrink-0" />
            <select
              value={selectedEmployee}
              onChange={e => {
                setSelectedEmployee(e.target.value);
                fetchTimeEntries(e.target.value).then(entries => setRecentEntries(entries.slice(0, 10)));
              }}
              className="flex-1 px-3 py-2 rounded-xl border border-border/50 bg-card/60 text-foreground text-sm backdrop-blur-sm"
            >
              {employees.map(emp => (
                <option key={emp.id} value={emp.id}>{emp.nome} - {emp.cargo}</option>
              ))}
            </select>
          </div>
        )}

        {/* Stats strip */}
        <div className="glass-card rounded-2xl p-4">
          <div className="grid grid-cols-3 divide-x divide-border/30">
            <div className="text-center px-2">
              <p className="text-xs text-muted-foreground mb-1">Funcionários</p>
              <p className="text-2xl font-bold text-foreground">{employees.length}</p>
              <p className="text-xs text-muted-foreground">Cadastrados</p>
            </div>
            <div className="text-center px-2">
              <p className="text-xs text-muted-foreground mb-1">Registros</p>
              <p className="text-2xl font-bold text-accent">{todayEntries.length}</p>
              <p className="text-xs text-muted-foreground">Hoje</p>
            </div>
            <div className="text-center px-2">
              <p className="text-xs text-muted-foreground mb-1">Horas</p>
              <p className="text-2xl font-bold text-foreground">{formatHours(todayHours)}</p>
              <p className="text-xs text-muted-foreground">Trabalhadas</p>
            </div>
          </div>
        </div>

        {/* Date & time row */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm font-medium text-foreground capitalize">
              {currentTime.toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm tabular-nums text-muted-foreground font-medium">
              {currentTime.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
        </div>

        {/* Feature cards grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {/* Clock in card - featured */}
          <div
            onClick={() => !clocking && selectedEmployee && handleClockIn()}
            className={`glass-card rounded-2xl p-5 col-span-2 sm:col-span-1 cursor-pointer transition-all duration-200 hover:scale-[1.02] active:scale-95 ${clocking ? 'opacity-60 pointer-events-none' : ''} ${!selectedEmployee ? 'opacity-50 pointer-events-none' : ''}`}
          >
            <div className="w-12 h-12 rounded-xl bg-accent/20 flex items-center justify-center mb-3">
              <Clock className="w-6 h-6 text-accent" />
            </div>
            <p className="font-bold text-foreground">{clocking ? 'Registrando...' : 'Bater Ponto'}</p>
            <p className="text-sm text-muted-foreground mt-1">
              {selectedEmpName ? `Para ${selectedEmpName.split(' ')[0]}` : 'Selecione funcionário'}
            </p>
          </div>

          {/* Employees card - admin only */}
          {isAdmin && (
            <div
              onClick={() => navigate('/employees')}
              className="glass-card rounded-2xl p-5 cursor-pointer transition-all duration-200 hover:scale-[1.02] active:scale-95"
            >
              <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center mb-3">
                <Users className="w-6 h-6 text-primary" />
              </div>
              <p className="font-bold text-foreground">Funcionários</p>
              <p className="text-2xl font-bold text-primary mt-1">{employees.length}</p>
              <p className="text-xs text-muted-foreground">Cadastrados</p>
            </div>
          )}

          {/* Reports card */}
          <div
            onClick={() => navigate('/reports')}
            className="glass-card rounded-2xl p-5 cursor-pointer transition-all duration-200 hover:scale-[1.02] active:scale-95"
          >
            <div className="w-12 h-12 rounded-xl bg-info/20 flex items-center justify-center mb-3">
              <BarChart3 className="w-6 h-6 text-info" />
            </div>
            <p className="font-bold text-foreground">Relatórios</p>
            <p className="text-sm text-muted-foreground mt-1">Dados e insights</p>
          </div>

          {/* Hours today card */}
          <div className="glass-card rounded-2xl p-5">
            <div className="w-12 h-12 rounded-xl bg-success/20 flex items-center justify-center mb-3">
              <Timer className="w-6 h-6 text-success" />
            </div>
            <p className="font-bold text-foreground">Horas Hoje</p>
            <p className="text-2xl font-bold text-success mt-1">{formatHours(todayHours)}</p>
            <p className="text-xs text-muted-foreground">{selectedEmpName.split(' ')[0] || 'Funcionário'}</p>
          </div>

          {/* Today entries card */}
          <div className="glass-card rounded-2xl p-5">
            <div className="w-12 h-12 rounded-xl bg-warning/20 flex items-center justify-center mb-3">
              <CalendarDays className="w-6 h-6 text-warning" />
            </div>
            <p className="font-bold text-foreground">Registros</p>
            <p className="text-2xl font-bold text-warning mt-1">{todayEntries.length}</p>
            <p className="text-xs text-muted-foreground">Hoje</p>
          </div>

          {/* Admin card */}
          {isAdmin && (
            <div
              onClick={() => navigate('/admin')}
              className="glass-card rounded-2xl p-5 cursor-pointer transition-all duration-200 hover:scale-[1.02] active:scale-95"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="w-12 h-12 rounded-xl bg-destructive/20 flex items-center justify-center">
                  <Shield className="w-6 h-6 text-destructive" />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-warning bg-warning/20 px-2 py-0.5 rounded-full">Admin</span>
              </div>
              <p className="font-bold text-foreground">Painel Admin</p>
              <p className="text-xs text-muted-foreground mt-1">Gestão completa</p>
            </div>
          )}
        </div>

        {/* Geolocation feedback */}
        {geoStatus !== 'idle' && (
          <div className={`flex items-center gap-2 text-sm px-4 py-3 rounded-xl transition-all ${
            geoStatus === 'fetching' ? 'bg-info/10 text-info' :
            geoStatus === 'success' ? 'bg-success/10 text-success' :
            'bg-warning/10 text-warning'
          }`}>
            {geoStatus === 'fetching' && (
              <>
                <div className="animate-spin w-4 h-4 border-2 border-current border-t-transparent rounded-full" />
                <span>Capturando localização...</span>
              </>
            )}
            {geoStatus === 'success' && (
              <><MapPin className="w-4 h-4" /><span>Localização capturada com sucesso</span></>
            )}
            {geoStatus === 'denied' && (
              <><MapPinOff className="w-4 h-4" /><span>Localização indisponível — ponto registrado sem GPS</span></>
            )}
          </div>
        )}

        {employees.length === 0 && (
          <div className="glass-card rounded-2xl p-8 text-center space-y-3">
            <UserPlus className="w-10 h-10 text-muted-foreground mx-auto" />
            <p className="text-muted-foreground">
              {isAdmin ? 'Nenhum funcionário cadastrado ainda.' : 'Sua conta ainda não está vinculada. Contate o administrador.'}
            </p>
            {isAdmin && (
              <Button onClick={() => navigate('/employees')}>
                <UserPlus className="w-4 h-4 mr-2" />Cadastrar funcionário
              </Button>
            )}
          </div>
        )}

        {/* Recent entries */}
        {recentEntries.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Últimos Registros</h2>
            <div className="space-y-2">
              {recentEntries.map(entry => (
                <div key={entry.id} className="glass-card rounded-xl overflow-hidden">
                  <div className="flex items-center justify-between py-3 px-4">
                    <div
                      className="flex items-center gap-3 flex-1 cursor-pointer"
                      onClick={() => entry.latitude && entry.longitude ? setExpandedEntry(expandedEntry === entry.id ? null : entry.id) : null}
                    >
                       <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${entry.tipo === 'entrada' ? 'bg-success' : 'bg-destructive'}`} />
                       <span className="text-sm font-medium text-foreground capitalize">{entry.tipo}</span>
                       {entry.latitude && entry.longitude && (
                         <div className="flex items-center gap-1">
                           <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
                           {entry.accuracy && entry.accuracy > 500 && (
                             <span className="text-[10px] font-medium text-warning bg-warning/20 px-1.5 py-0.5 rounded-full">~{Math.round(entry.accuracy)}m</span>
                           )}
                         </div>
                       )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground whitespace-nowrap">
                        {entry.hora.slice(0, 5)} • {new Date(entry.data + 'T00:00:00').toLocaleDateString('pt-BR')}
                      </span>
                      {isAdmin ? (
                        <TimeEntryActions entry={entry} onUpdate={reloadEntries} />
                      ) : (
                        <RequestAdjustment entry={entry} />
                      )}
                    </div>
                  </div>
                  {expandedEntry === entry.id && entry.latitude && entry.longitude && (
                    <div className="px-4 pb-3">
                      <LocationMap latitude={entry.latitude} longitude={entry.longitude} accuracy={entry.accuracy} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Bottom tab bar - mobile only */}
      <nav className="fixed bottom-0 left-0 right-0 md:hidden bg-card/90 backdrop-blur-lg border-t border-border/50 z-50">
        <div className="flex items-center justify-around py-2 px-4 max-w-md mx-auto">
          <BottomTab icon={Clock} label="Ponto" active onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} />
          {isAdmin && <BottomTab icon={Users} label="Equipe" onClick={() => navigate('/employees')} />}
          <BottomTab icon={BarChart3} label="Relatórios" onClick={() => navigate('/reports')} />
          {isAdmin && <BottomTab icon={Shield} label="Admin" onClick={() => navigate('/admin')} />}
        </div>
      </nav>
    </div>
  );
}

function BottomTab({ icon: Icon, label, active, onClick }: { icon: any; label: string; active?: boolean; onClick?: () => void }) {
  return (
    <button onClick={onClick} className={`flex flex-col items-center gap-1 px-3 py-1 rounded-lg transition-colors ${active ? 'text-accent' : 'text-muted-foreground hover:text-foreground'}`}>
      <Icon className="w-5 h-5" />
      <span className="text-[10px] font-medium">{label}</span>
    </button>
  );
}
