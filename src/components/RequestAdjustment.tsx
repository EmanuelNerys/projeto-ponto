import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { TimeEntry } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { FileEdit } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface RequestAdjustmentProps {
  entry: TimeEntry;
}

export default function RequestAdjustment({ entry }: RequestAdjustmentProps) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [hora, setHora] = useState(entry.hora.slice(0, 5));
  const [tipo, setTipo] = useState(entry.tipo);
  const [motivo, setMotivo] = useState('');

  const handleSubmit = async () => {
    if (!motivo.trim()) {
      toast({ title: 'Informe o motivo da solicitação', variant: 'destructive' });
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase
        .from('adjustment_requests')
        .insert({
          time_entry_id: entry.id,
          employee_id: entry.employee_id,
          requested_hora: hora + ':00',
          requested_tipo: tipo,
          motivo: motivo.trim(),
        });
      if (error) throw error;
      toast({ title: '📝 Solicitação enviada!', description: 'O administrador irá analisar sua solicitação.' });
      setOpen(false);
      setMotivo('');
    } catch (error: any) {
      toast({ title: 'Erro ao enviar solicitação', description: error.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setOpen(true)} title="Solicitar correção">
        <FileEdit className="w-3.5 h-3.5 text-muted-foreground" />
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Solicitar correção de ponto</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground">
              Registro atual: <strong className="text-foreground">{entry.tipo}</strong> às{' '}
              <strong className="text-foreground">{entry.hora.slice(0, 5)}</strong> em{' '}
              <strong className="text-foreground">{new Date(entry.data + 'T00:00:00').toLocaleDateString('pt-BR')}</strong>
            </p>
            <div className="space-y-2">
              <Label>Horário correto</Label>
              <Input type="time" value={hora} onChange={e => setHora(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Tipo correto</Label>
              <select
                value={tipo}
                onChange={e => setTipo(e.target.value as 'entrada' | 'saida')}
                className="w-full px-3 py-2 rounded-lg border border-input bg-background text-foreground"
              >
                <option value="entrada">Entrada</option>
                <option value="saida">Saída</option>
              </select>
            </div>
            <div className="space-y-2">
              <Label>Motivo da correção *</Label>
              <Textarea
                value={motivo}
                onChange={e => setMotivo(e.target.value)}
                placeholder="Ex: Mudança de horário nesta semana, bati o ponto no horário errado..."
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button onClick={handleSubmit} disabled={loading}>
              {loading ? 'Enviando...' : 'Enviar solicitação'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
