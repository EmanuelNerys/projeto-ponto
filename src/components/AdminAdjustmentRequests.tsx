import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { AdjustmentRequest, Employee } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Check, X, Clock, FileEdit } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { fetchEmployees } from '@/services/api';

export default function AdminAdjustmentRequests() {
  const { toast } = useToast();
  const [requests, setRequests] = useState<(AdjustmentRequest & { employee_name?: string; entry_data?: string; entry_hora?: string })[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionDialog, setActionDialog] = useState<{ request: AdjustmentRequest; action: 'aprovado' | 'rejeitado' } | null>(null);
  const [adminNotes, setAdminNotes] = useState('');
  const [processing, setProcessing] = useState(false);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const emps = await fetchEmployees();
      setEmployees(emps);

      const { data, error } = await supabase
        .from('adjustment_requests')
        .select('*, time_entries(data, hora)')
        .order('created_at', { ascending: false });

      if (error) throw error;

      const enriched = (data || []).map((r: any) => ({
        ...r,
        employee_name: emps.find(e => e.id === r.employee_id)?.nome ?? 'Desconhecido',
        entry_data: r.time_entries?.data,
        entry_hora: r.time_entries?.hora,
      }));

      setRequests(enriched);
    } catch (error: any) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleAction = async () => {
    if (!actionDialog) return;
    setProcessing(true);
    try {
      const { request, action } = actionDialog;

      // Update the request status
      const { error: reqError } = await supabase
        .from('adjustment_requests')
        .update({
          status: action,
          admin_notes: adminNotes || null,
          resolved_at: new Date().toISOString(),
        })
        .eq('id', request.id);
      if (reqError) throw reqError;

      // If approved, update the time entry
      if (action === 'aprovado') {
        const { error: entryError } = await supabase
          .from('time_entries')
          .update({
            hora: request.requested_hora,
            tipo: request.requested_tipo,
          })
          .eq('id', request.time_entry_id);
        if (entryError) throw entryError;
      }

      toast({ title: action === 'aprovado' ? '✅ Solicitação aprovada' : '❌ Solicitação rejeitada' });
      setActionDialog(null);
      setAdminNotes('');
      await loadData();
    } catch (error: any) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    } finally {
      setProcessing(false);
    }
  };

  const pendingCount = requests.filter(r => r.status === 'pendente').length;

  const statusColors: Record<string, string> = {
    pendente: 'bg-warning/20 text-warning',
    aprovado: 'bg-success/20 text-success',
    rejeitado: 'bg-destructive/20 text-destructive',
  };

  const statusLabels: Record<string, string> = {
    pendente: 'Pendente',
    aprovado: 'Aprovado',
    rejeitado: 'Rejeitado',
  };

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-spin w-6 h-6 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <FileEdit className="w-5 h-5" />
          Solicitações de correção
          {pendingCount > 0 && (
            <span className="text-xs bg-warning/20 text-warning px-2 py-0.5 rounded-full font-medium">
              {pendingCount} pendente{pendingCount > 1 ? 's' : ''}
            </span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {requests.length === 0 ? (
          <p className="text-center text-muted-foreground py-6">Nenhuma solicitação de correção.</p>
        ) : (
          <div className="space-y-3">
            {requests.map(req => (
              <div key={req.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-secondary/50">
                <div className="space-y-1 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-medium text-foreground text-sm">{req.employee_name}</span>
                    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${statusColors[req.status]}`}>
                      {statusLabels[req.status]}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Registro: {req.entry_data && new Date(req.entry_data + 'T00:00:00').toLocaleDateString('pt-BR')} às {req.entry_hora?.slice(0, 5)}
                    {' → '}
                    <span className="text-foreground">{req.requested_tipo} às {req.requested_hora.slice(0, 5)}</span>
                  </p>
                  <p className="text-xs text-muted-foreground italic">"{req.motivo}"</p>
                  {req.admin_notes && (
                    <p className="text-xs text-muted-foreground">Admin: {req.admin_notes}</p>
                  )}
                </div>
                {req.status === 'pendente' && (
                  <div className="flex items-center gap-1 shrink-0">
                    <Button size="sm" variant="outline" className="text-success border-success/30 hover:bg-success/10" onClick={() => { setActionDialog({ request: req, action: 'aprovado' }); setAdminNotes(''); }}>
                      <Check className="w-4 h-4 mr-1" />Aprovar
                    </Button>
                    <Button size="sm" variant="outline" className="text-destructive border-destructive/30 hover:bg-destructive/10" onClick={() => { setActionDialog({ request: req, action: 'rejeitado' }); setAdminNotes(''); }}>
                      <X className="w-4 h-4 mr-1" />Rejeitar
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>

      <Dialog open={!!actionDialog} onOpenChange={(open) => !open && setActionDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionDialog?.action === 'aprovado' ? 'Aprovar solicitação' : 'Rejeitar solicitação'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <p className="text-sm text-muted-foreground">
              {actionDialog?.action === 'aprovado'
                ? 'O registro de ponto será atualizado automaticamente.'
                : 'O registro permanecerá como está.'}
            </p>
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">Observação (opcional)</label>
              <Textarea value={adminNotes} onChange={e => setAdminNotes(e.target.value)} placeholder="Motivo da decisão..." rows={2} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setActionDialog(null)}>Cancelar</Button>
            <Button
              variant={actionDialog?.action === 'aprovado' ? 'default' : 'destructive'}
              onClick={handleAction}
              disabled={processing}
            >
              {processing ? 'Processando...' : actionDialog?.action === 'aprovado' ? 'Confirmar aprovação' : 'Confirmar rejeição'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
