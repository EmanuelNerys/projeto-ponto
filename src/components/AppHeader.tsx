import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Clock, Users, BarChart3, Shield, LogOut, Menu } from 'lucide-react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';

export default function AppHeader() {
  const navigate = useNavigate();
  const location = useLocation();
  const { signOut } = useAuth();
  const { isAdmin } = useProfile();
  const [open, setOpen] = useState(false);

  const navItems = [
    ...(isAdmin ? [{ label: 'Funcionários', icon: Users, path: '/employees' }] : []),
    { label: 'Relatórios', icon: BarChart3, path: '/reports' },
    ...(isAdmin ? [{ label: 'Admin', icon: Shield, path: '/admin' }] : []),
  ];

  const handleNav = (path: string) => {
    navigate(path);
    setOpen(false);
  };

  return (
    <header className="border-b border-border bg-card">
      <div className="page-container flex items-center justify-between py-4">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/')}>
          <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
            <Clock className="w-5 h-5 text-primary-foreground" />
          </div>
          <h1 className="text-xl font-bold font-heading text-foreground">PontoSync</h1>
        </div>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-2">
          {navItems.map((item) => (
            <Button
              key={item.path}
              variant={location.pathname === item.path ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => navigate(item.path)}
            >
              <item.icon className="w-4 h-4 mr-2" />{item.label}
            </Button>
          ))}
          <Button variant="ghost" size="sm" onClick={signOut}>
            <LogOut className="w-4 h-4 mr-2" />Sair
          </Button>
        </div>

        {/* Mobile nav */}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild className="md:hidden">
            <Button variant="ghost" size="icon">
              <Menu className="w-5 h-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-64 bg-card">
            <div className="flex flex-col gap-2 mt-8">
              {navItems.map((item) => (
                <Button
                  key={item.path}
                  variant={location.pathname === item.path ? 'secondary' : 'ghost'}
                  className="justify-start"
                  onClick={() => handleNav(item.path)}
                >
                  <item.icon className="w-4 h-4 mr-3" />{item.label}
                </Button>
              ))}
              <div className="border-t border-border my-2" />
              <Button variant="ghost" className="justify-start text-destructive" onClick={() => { signOut(); setOpen(false); }}>
                <LogOut className="w-4 h-4 mr-3" />Sair
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
