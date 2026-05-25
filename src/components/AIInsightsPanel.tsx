import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Sparkles, X } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { WorkSummary } from '@/types';
import ReactMarkdown from 'react-markdown';

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/employee-insights`;

interface AIInsightsPanelProps {
  summaries: WorkSummary[];
  periodLabel: string;
}

export default function AIInsightsPanel({ summaries, periodLabel }: AIInsightsPanelProps) {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [content, setContent] = useState('');

  const generateInsights = async () => {
    if (summaries.length === 0) {
      toast({ title: 'Sem dados', description: 'Cadastre funcionários primeiro.', variant: 'destructive' });
      return;
    }

    setOpen(true);
    setLoading(true);
    setContent('');

    const employeeData = summaries.map(s => ({
      nome: s.employee.nome,
      cargo: s.employee.cargo,
      jornadaInicio: s.employee.hora_inicio_jornada,
      jornadaFim: s.employee.hora_fim_jornada,
      horasTrabalhadas: Math.round(s.totalHours * 100) / 100,
      horasExtras: Math.round(s.overtime * 100) / 100,
      atrasoMinutos: s.lateMinutes,
      totalRegistros: s.entries.length,
      periodo: periodLabel,
    }));

    try {
      const resp = await fetch(CHAT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ employeeData }),
      });

      if (!resp.ok || !resp.body) {
        if (resp.status === 429) {
          toast({ title: 'Limite excedido', description: 'Tente novamente em alguns minutos.', variant: 'destructive' });
          setOpen(false);
          return;
        }
        if (resp.status === 402) {
          toast({ title: 'Créditos insuficientes', description: 'Adicione créditos ao workspace.', variant: 'destructive' });
          setOpen(false);
          return;
        }
        throw new Error('Erro ao gerar análise');
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let textBuffer = '';
      let fullContent = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        textBuffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf('\n')) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);

          if (line.endsWith('\r')) line = line.slice(0, -1);
          if (line.startsWith(':') || line.trim() === '') continue;
          if (!line.startsWith('data: ')) continue;

          const jsonStr = line.slice(6).trim();
          if (jsonStr === '[DONE]') break;

          try {
            const parsed = JSON.parse(jsonStr);
            const delta = parsed.choices?.[0]?.delta?.content;
            if (delta) {
              fullContent += delta;
              setContent(fullContent);
            }
          } catch {
            textBuffer = line + '\n' + textBuffer;
            break;
          }
        }
      }
    } catch (error: any) {
      toast({ title: 'Erro na análise', description: error.message, variant: 'destructive' });
      if (!content) setOpen(false);
    } finally {
      setLoading(false);
    }
  };

  if (!open) {
    return (
      <Button onClick={generateInsights} className="gap-2 bg-gradient-to-r from-primary to-accent text-primary-foreground hover:opacity-90">
        <Sparkles className="w-4 h-4" />
        Análise IA dos funcionários
      </Button>
    );
  }

  return (
    <Card className="border-primary/30 bg-card/80 backdrop-blur-sm">
      <CardHeader className="flex flex-row items-center justify-between pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-primary" />
          Levantamento IA — {periodLabel}
        </CardTitle>
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setOpen(false)}>
          <X className="w-4 h-4" />
        </Button>
      </CardHeader>
      <CardContent>
        {loading && !content && (
          <div className="flex items-center gap-3 py-8 justify-center">
            <div className="animate-spin w-5 h-5 border-2 border-primary border-t-transparent rounded-full" />
            <span className="text-sm text-muted-foreground">Analisando dados dos funcionários...</span>
          </div>
        )}
        {content && (
          <div className="prose prose-sm prose-invert max-w-none [&_h1]:text-foreground [&_h2]:text-foreground [&_h3]:text-foreground [&_p]:text-muted-foreground [&_li]:text-muted-foreground [&_strong]:text-foreground [&_table]:text-sm [&_th]:text-foreground [&_td]:text-muted-foreground [&_th]:border-border [&_td]:border-border [&_hr]:border-border">
            <ReactMarkdown>{content}</ReactMarkdown>
          </div>
        )}
        {loading && content && (
          <div className="flex items-center gap-2 mt-4 text-xs text-muted-foreground">
            <div className="animate-pulse w-2 h-2 rounded-full bg-primary" />
            Gerando...
          </div>
        )}
      </CardContent>
    </Card>
  );
}
