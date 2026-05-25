import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Lock, Unlock, KeyRound } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';

interface EmployeeProfile {
  id: string;
  full_name: string;
  is_locked: boolean;
  role: string;
}

export default function LockedAccountsPanel() {
  const { toast } = useToast();
  const [employees, setEmployees] = useState<EmployeeProfile[]>([]);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeProfile | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => { loadEmployees(); }, []);

  const loadEmployees = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: profile } = await supabase
      .from('profiles')
      .select('company_id')
      .eq('id', user.id)
      .single();

    if (!profile) return;

    const { data } = await supabase
      .from('profiles')
      .select('id, full_name, is_locked, role')
      .eq('company_id', profile.company_id)
      .eq('role', 'employee');

    setEmployees((data as EmployeeProfile[]) ?? []);
  };

  const handleResetPassword = async () => {
    if (!selectedEmployee || newPassword.length < 6) {
      toast({ title: 'Senha deve ter no mínimo 6 caracteres', variant: 'destructive' });
      return;
    }

    setLoading(true);
    try {
      const response = await supabase.functions.invoke('reset-employee-password', {
        body: { employee_user_id: selectedEmployee.id, new_password: newPassword },
      });

      if (response.error || response.data?.error) {
        throw new Error(response.data?.error || response.error?.message);
      }

      toast({ title: '✅ Senha resetada!', description: `Conta de ${selectedEmployee.full_name} desbloqueada.` });
      setResetDialogOpen(false);
      setNewPassword('');
      setSelectedEmployee(null);
      await loadEmployees();
    } catch (error: any) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const lockedCount = employees.filter(e => e.is_locked).length;

  if (employees.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <KeyRound className="w-5 h-5" />
          Contas de Funcionários
          {lockedCount > 0 && (
            <Badge variant="destructive" className="ml-2">{lockedCount} bloqueada{lockedCount > 1 ? 's' : ''}</Badge>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {employees.map(emp => (
            <div key={emp.id} className="flex items-center justify-between py-3 px-4 rounded-lg bg-secondary/30">
              <div className="flex items-center gap-3">
                {emp.is_locked ? (
                  <Lock className="w-4 h-4 text-destructive" />
                ) : (
                  <Unlock className="w-4 h-4 text-success" />
                )}
                <div>
                  <p className="font-medium text-foreground text-sm">{emp.full_name}</p>
                  <p className="text-xs text-muted-foreground">
                    {emp.is_locked ? 'Conta bloqueada' : 'Conta ativa'}
                  </p>
                </div>
              </div>
              <Button
                variant={emp.is_locked ? 'destructive' : 'outline'}
                size="sm"
                onClick={() => {
                  setSelectedEmployee(emp);
                  setNewPassword('');
                  setResetDialogOpen(true);
                }}
              >
                <KeyRound className="w-3.5 h-3.5 mr-1.5" />
                Resetar senha
              </Button>
            </div>
          ))}
        </div>

        <Dialog open={resetDialogOpen} onOpenChange={setResetDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Resetar senha — {selectedEmployee?.full_name}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              {selectedEmployee?.is_locked && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>Esta conta está bloqueada por tentativa de login em outro dispositivo. Ao resetar a senha, a conta será desbloqueada.</span>
                </div>
              )}
              <div className="space-y-2">
                <Label>Nova senha</Label>
                <Input
                  type="password"
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  minLength={6}
                />
              </div>
              <Button onClick={handleResetPassword} className="w-full" disabled={loading}>
                {loading ? 'Resetando...' : 'Resetar senha e desbloquear'}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
