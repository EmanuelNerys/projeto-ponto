import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { TimeEntry } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Pencil, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface TimeEntryActionsProps {
  entry: TimeEntry;
  onUpdate: () => void;
}

export default function TimeEntryActions({ entry, onUpdate }: TimeEntryActionsProps) {
  const { toast } = useToast();
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [editHora, setEditHora] = useState(entry.hora.slice(0, 5));
  const [editTipo, setEditTipo] = useState(entry.tipo);

  const handleEdit = async () => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from('time_entries')
        .update({ hora: editHora + ':00', tipo: editTipo })
        .eq('id', entry.id);
      if (error) throw error;
      toast({ title: 'Registro atualizado com sucesso' });
      setEditOpen(false);
      onUpdate();
    } catch (error: any) {
      toast({ title: 'Erro ao atualizar', description: error.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from('time_entries')
        .delete()
        .eq('id', entry.id);
      if (error) throw error;
      toast({ title: 'Registro excluído com sucesso' });
      setDeleteOpen(false);
      onUpdate();
    } catch (error: any) {
      toast({ title: 'Erro ao excluir', description: error.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center gap-1">
      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setEditOpen(true)}>
        <Pencil className="w-3.5 h-3.5 text-muted-foreground" />
      </Button>
      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setDeleteOpen(true)}>
        <Trash2 className="w-3.5 h-3.5 text-destructive" />
      </Button>

      {/* Edit dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar registro de ponto</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label>Horário</Label>
              <Input type="time" value={editHora} onChange={e => setEditHora(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Tipo</Label>
              <select
                value={editTipo}
                onChange={e => setEditTipo(e.target.value as 'entrada' | 'saida')}
                className="w-full px-3 py-2 rounded-lg border border-input bg-background text-foreground"
              >
                <option value="entrada">Entrada</option>
                <option value="saida">Saída</option>
              </select>
            </div>
            <p className="text-xs text-muted-foreground">
              Data: {new Date(entry.data + 'T00:00:00').toLocaleDateString('pt-BR')}
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)}>Cancelar</Button>
            <Button onClick={handleEdit} disabled={loading}>
              {loading ? 'Salvando...' : 'Salvar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete confirmation dialog */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Excluir registro</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Tem certeza que deseja excluir o registro de <strong className="text-foreground">{entry.tipo}</strong> às{' '}
            <strong className="text-foreground">{entry.hora.slice(0, 5)}</strong> do dia{' '}
            <strong className="text-foreground">{new Date(entry.data + 'T00:00:00').toLocaleDateString('pt-BR')}</strong>?
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>Cancelar</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={loading}>
              {loading ? 'Excluindo...' : 'Excluir'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
