import { useState, useEffect } from 'react';
import { fetchEmployees, updateEmployee, deleteEmployee } from '@/services/api';
import { supabase } from '@/integrations/supabase/client';
import type { Employee } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Clock, UserPlus, Pencil, Trash2, ArrowLeft } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { useProfile } from '@/hooks/useProfile';

const emptyForm = { nome: '', email: '', cargo: '', hora_inicio_jornada: '08:00', hora_fim_jornada: '17:00', password: '' };

export default function EmployeesPage() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { isAdmin, loading: profileLoading } = useProfile();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!profileLoading && !isAdmin) {
      navigate('/');
      toast({ title: 'Acesso negado', description: 'Apenas administradores podem gerenciar funcionários.', variant: 'destructive' });
    }
  }, [isAdmin, profileLoading, navigate, toast]);

  useEffect(() => { if (isAdmin) loadEmployees(); }, [isAdmin]);

  if (!profileLoading && !isAdmin) return null;

  const loadEmployees = async () => {
    try {
      setEmployees(await fetchEmployees());
    } catch (error: any) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (editingId) {
        const { password, ...updateData } = form;
        await updateEmployee(editingId, updateData);
        toast({ title: 'Funcionário atualizado!' });
      } else {
        // Call edge function to create auth account + employee record
        const { data: { session } } = await supabase.auth.getSession();
        const response = await supabase.functions.invoke('create-employee-account', {
          body: form,
        });
        if (response.error) throw new Error(response.error.message);
        if (response.data?.error) throw new Error(response.data.error);
        toast({ title: 'Funcionário cadastrado!', description: 'O funcionário já pode fazer login com o e-mail e senha definidos.' });
      }
      setForm(emptyForm);
      setEditingId(null);
      setDialogOpen(false);
      await loadEmployees();
    } catch (error: any) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (emp: Employee) => {
    setForm({
      nome: emp.nome,
      email: emp.email,
      cargo: emp.cargo,
      hora_inicio_jornada: emp.hora_inicio_jornada,
      hora_fim_jornada: emp.hora_fim_jornada,
      password: '',
    });
    setEditingId(emp.id);
    setDialogOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Deseja realmente excluir este funcionário?')) return;
    try {
      await deleteEmployee(id);
      toast({ title: 'Funcionário excluído!' });
      await loadEmployees();
    } catch (error: any) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="page-container flex items-center justify-between py-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate('/')}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <h1 className="text-xl font-bold font-heading text-foreground">Funcionários</h1>
          </div>
          <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) { setForm(emptyForm); setEditingId(null); } }}>
            <DialogTrigger asChild>
              <Button><UserPlus className="w-4 h-4 mr-2" />Novo funcionário</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editingId ? 'Editar' : 'Novo'} funcionário</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label>Nome</Label>
                  <Input required value={form.nome} onChange={e => setForm(f => ({ ...f, nome: e.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label>E-mail</Label>
                  <Input type="email" required value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
                </div>
                <div className="space-y-2">
                  <Label>Cargo</Label>
                  <Input required value={form.cargo} onChange={e => setForm(f => ({ ...f, cargo: e.target.value }))} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Início jornada</Label>
                    <Input type="time" required value={form.hora_inicio_jornada} onChange={e => setForm(f => ({ ...f, hora_inicio_jornada: e.target.value }))} />
                  </div>
                  <div className="space-y-2">
                    <Label>Fim jornada</Label>
                    <Input type="time" required value={form.hora_fim_jornada} onChange={e => setForm(f => ({ ...f, hora_fim_jornada: e.target.value }))} />
                  </div>
                </div>
                {!editingId && (
                  <div className="space-y-2">
                    <Label>Senha de acesso</Label>
                    <Input type="password" required={!editingId} minLength={6} value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} placeholder="Mínimo 6 caracteres" />
                    <p className="text-xs text-muted-foreground">O funcionário usará este e-mail e senha para fazer login e bater ponto.</p>
                  </div>
                )}
                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? 'Salvando...' : 'Salvar'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </header>

      <main className="page-container">
        {employees.length === 0 ? (
          <div className="text-center py-16 space-y-3">
            <Clock className="w-16 h-16 mx-auto text-muted-foreground/30" />
            <p className="text-muted-foreground text-lg">Nenhum funcionário cadastrado</p>
            <Button onClick={() => setDialogOpen(true)}>
              <UserPlus className="w-4 h-4 mr-2" />Cadastrar primeiro funcionário
            </Button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {employees.map(emp => (
              <Card key={emp.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">{emp.nome}</CardTitle>
                      <p className="text-sm text-muted-foreground">{emp.cargo}</p>
                    </div>
                    <div className="flex gap-1">
                      <Button variant="ghost" size="icon" onClick={() => handleEdit(emp)}>
                        <Pencil className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(emp.id)}>
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <p className="text-sm text-muted-foreground">{emp.email}</p>
                  <div className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock className="w-3.5 h-3.5" />
                    <span>{emp.hora_inicio_jornada} - {emp.hora_fim_jornada}</span>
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
