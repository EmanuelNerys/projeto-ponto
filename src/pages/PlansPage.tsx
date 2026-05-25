import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Clock, Users, BarChart3, Shield, Check, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const features = [
  { icon: Clock, title: 'Registro de Ponto', desc: 'Entrada e saída com um clique. Múltiplos registros por dia.' },
  { icon: Users, title: 'Gestão de Funcionários', desc: 'Cadastre e gerencie sua equipe com facilidade.' },
  { icon: BarChart3, title: 'Relatórios Completos', desc: 'Horas trabalhadas, extras, atrasos e faltas.' },
  { icon: Shield, title: 'Multi-tenant Seguro', desc: 'Cada empresa acessa apenas seus próprios dados.' },
];

const plans = [
  {
    name: 'Gratuito',
    price: 'R$ 0',
    period: '/mês',
    description: 'Para começar a organizar sua equipe',
    popular: false,
    features: [
      'Até 5 funcionários',
      'Registro de ponto ilimitado',
      'Relatórios básicos',
      'Suporte por e-mail',
    ],
    cta: 'Começar grátis',
    variant: 'outline' as const,
  },
  {
    name: 'Profissional',
    price: 'R$ 49',
    period: '/mês',
    description: 'Para clínicas e pequenas empresas',
    popular: true,
    features: [
      'Até 30 funcionários',
      'Registro de ponto ilimitado',
      'Relatórios avançados',
      'Exportação PDF/CSV',
      'Suporte prioritário',
      'Controle de horas extras',
    ],
    cta: 'Assinar agora',
    variant: 'default' as const,
  },
  {
    name: 'Empresarial',
    price: 'R$ 99',
    period: '/mês',
    description: 'Para empresas em crescimento',
    popular: false,
    features: [
      'Funcionários ilimitados',
      'Registro de ponto ilimitado',
      'Relatórios avançados',
      'Exportação PDF/CSV',
      'Suporte dedicado',
      'API de integração',
      'Múltiplos administradores',
      'Geolocalização no ponto',
    ],
    cta: 'Falar com vendas',
    variant: 'outline' as const,
  },
];

export default function PlansPage() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card">
        <div className="page-container flex items-center justify-between py-4">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/')}>
            <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
              <Clock className="w-5 h-5 text-primary-foreground" />
            </div>
            <h1 className="text-xl font-bold font-heading text-foreground">PontoSync</h1>
          </div>
          <Button onClick={() => navigate('/auth')}>
            Entrar <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      </header>

      {/* Hero */}
      <section className="page-container py-16 text-center space-y-6">
        <Badge variant="secondary" className="text-sm px-4 py-1">
          Controle de ponto moderno para o Brasil
        </Badge>
        <h2 className="text-4xl md:text-5xl font-extrabold font-heading text-foreground leading-tight max-w-3xl mx-auto">
          Simplifique o controle de ponto da sua <span className="text-primary">clínica ou empresa</span>
        </h2>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          O PontoSync é um sistema SaaS de controle de ponto focado em clínicas e pequenas empresas.
          Registre entradas e saídas, acompanhe horas extras, atrasos e faltas — tudo em um só lugar.
        </p>
      </section>

      {/* Features */}
      <section className="page-container pb-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((f) => (
            <div key={f.title} className="stat-card flex flex-col items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <f.icon className="w-5 h-5 text-primary" />
              </div>
              <h3 className="font-semibold text-foreground">{f.title}</h3>
              <p className="text-sm text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Plans */}
      <section className="page-container pb-20">
        <div className="text-center mb-12 space-y-3">
          <h2 className="text-3xl font-bold font-heading text-foreground">Escolha seu plano</h2>
          <p className="text-muted-foreground">Comece grátis e escale conforme sua empresa cresce</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {plans.map((plan) => (
            <Card
              key={plan.name}
              className={`relative flex flex-col ${plan.popular ? 'border-primary shadow-lg scale-[1.02]' : ''}`}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <Badge className="bg-primary text-primary-foreground px-4">Mais popular</Badge>
                </div>
              )}
              <CardHeader className="text-center pb-2">
                <CardTitle className="text-lg">{plan.name}</CardTitle>
                <CardDescription>{plan.description}</CardDescription>
                <div className="pt-4">
                  <span className="text-4xl font-extrabold text-foreground">{plan.price}</span>
                  <span className="text-muted-foreground">{plan.period}</span>
                </div>
              </CardHeader>
              <CardContent className="flex flex-col flex-1">
                <ul className="space-y-3 flex-1 mb-6">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2 text-sm">
                      <Check className="w-4 h-4 text-success mt-0.5 shrink-0" />
                      <span className="text-foreground">{feature}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  variant={plan.variant}
                  className="w-full"
                  onClick={() => navigate('/auth')}
                >
                  {plan.cta}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-card py-8">
        <div className="page-container text-center text-sm text-muted-foreground">
          © {new Date().getFullYear()} PontoSync. Todos os direitos reservados.
        </div>
      </footer>
    </div>
  );
}
