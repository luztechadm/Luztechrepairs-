/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { 
  ClipboardList, 
  FileSearch, 
  Home, 
  Settings, 
  LogOut, 
  LogIn,
  MessageCircle,
  Calendar,
  Cpu,
  Users
} from 'lucide-react';
import { auth } from './lib/firebase';
import { signInWithPopup, GoogleAuthProvider, onAuthStateChanged, signOut } from 'firebase/auth';
import { motion, AnimatePresence } from 'framer-motion';
import { cn } from './lib/utils';
import { ComponentType } from 'react';

// Components
import Dashboard from './components/Dashboard';
import WorkOrderList from './components/work-orders/WorkOrderList';
import DiagramLibrary from './components/diagrams/DiagramLibrary';
import { SchedulingDashboard } from './components/scheduling/SchedulingDashboard';
import { CustomerManager } from './components/customers/CustomerManager';

type Page = 'dashboard' | 'orders' | 'diagrams' | 'scheduling' | 'customers' | 'settings';

export default function App() {
  const [user, setUser] = useState(auth.currentUser);
  const [activePage, setActivePage] = useState<Page>('dashboard');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setUser(user);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const login = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (err) {
      console.error(err);
    }
  };

  const logout = () => signOut(auth);

  if (loading) {
    return (
      <div className="min-h-screen grid-bg flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-brand-primary border-t-transparent rounded-full animate-spin"></div>
          <span className="font-mono text-brand-primary">INICIALIZANDO SISTEMA...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen grid-bg flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bento-item w-full max-w-md p-10 text-center"
        >
          <div className="mb-8">
            <div className="w-24 h-24 mx-auto mb-6 relative group">
               <img src="/logo.png" alt="Logo" className="w-full h-full object-contain z-10" onError={(e) => (e.currentTarget.style.display = 'none')} />
               <div className="hidden only-if-no-logo absolute inset-0 bg-brand-primary rounded-[24px] flex items-center justify-center shadow-2xl shadow-brand-primary/20">
                 <Cpu size={40} className="text-brand-bg" />
               </div>
            </div>
            <h1 className="text-3xl font-black tracking-tighter mb-2 uppercase italic leading-none">LUZ TECH <span className="font-light text-brand-muted not-italic">DIAGNÓSTICO</span></h1>
            <p className="text-brand-primary font-semibold text-xs tracking-[0.2em] uppercase">
              TECNOLOGIA QUE IDENTIFICA,<br />
              SOLUÇÕES QUE FUNCIONAM.
            </p>
          </div>
          
          <button 
            onClick={login}
            className="tech-button w-full flex items-center justify-center gap-3 py-4 cursor-pointer"
          >
            <LogIn size={20} />
            ACESSAR SISTEMA
          </button>
        </motion.div>
      </div>
    );
  }

  const NavItem = ({ icon: Icon, label, id }: { icon: ComponentType<{size: number | string, className?: string}>, label: string, id: Page }) => (
    <button
      onClick={() => setActivePage(id)}
      className={cn(
        "flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium text-sm w-full group cursor-pointer",
        activePage === id 
          ? "bg-brand-primary text-brand-bg shadow-lg shadow-brand-primary/10" 
          : "text-brand-muted hover:bg-slate-700/50 hover:text-brand-text"
      )}
    >
      <Icon size={18} />
      <span className="hidden md:block">{label}</span>
    </button>
  );

  return (
    <div className="h-[100dvh] bg-brand-bg md:overflow-hidden flex flex-col md:flex-row p-2 md:p-4 gap-2 md:gap-4 font-sans relative">
      {/* Sidebar - Bento Style (Desktop) */}
      <aside className="hidden md:flex w-64 bento-item border-brand-border/50 flex-col p-4 shrink-0 shadow-2xl shadow-black/40">
        <div className="p-4 mb-8">
          <div className="flex items-center gap-3">
             <div className="w-10 h-10 flex items-center justify-center shrink-0">
               <img src="/logo.png" alt="Luz Tech Logo" className="w-full h-full object-contain" onError={(e) => (e.currentTarget.style.display = 'none')} />
             </div>
             <div className="min-w-0">
               <h2 className="text-brand-text font-black text-sm tracking-tighter uppercase italic leading-none mb-1">LUZ TECH</h2>
               <p className="text-[9px] text-brand-primary font-black uppercase tracking-widest opacity-80 leading-none">Diagnóstico</p>
             </div>
          </div>
        </div>

        <nav className="flex-1 space-y-2">
          <NavItem id="dashboard" icon={Home} label="Dashboard" />
          <NavItem id="scheduling" icon={Calendar} label="Agenda Técnica" />
          <NavItem id="customers" icon={Users} label="Clientes" />
          <NavItem id="orders" icon={ClipboardList} label="Arquivos OS" />
          <NavItem id="diagrams" icon={FileSearch} label="Diagramas" />
          <NavItem id="settings" icon={Settings} label="Configurações" />
        </nav>

        <div className="pt-4 border-t border-brand-border/50 mt-auto space-y-4">
          <div className="px-4 py-3 bg-brand-primary/5 rounded-xl border border-brand-primary/10">
            <h4 className="text-[10px] font-black uppercase text-brand-primary tracking-widest mb-1">Suporte Técnico</h4>
            <div className="space-y-1">
              <p className="text-[11px] text-brand-text font-bold uppercase truncate">Francisco H Luz</p>
              <p className="text-[10px] text-brand-muted uppercase font-medium">Horário Comercial</p>
              <a 
                href="https://wa.me/5535998256276" 
                target="_blank" 
                rel="noreferrer"
                className="text-[10px] text-brand-primary font-bold hover:underline flex items-center gap-1 mt-1"
              >
                <MessageCircle size={10} />
                (35) 99825-6276
              </a>
              <div className="flex items-center gap-1 mt-1 text-[10px] text-brand-muted truncate">
                <Home size={10} className="shrink-0" />
                <span className="truncate">ais-dev-abyqgj7enslrcgcnam7plj-252648445196.us-east1.run.app</span>
              </div>
            </div>
          </div>

          <button 
            onClick={logout}
            className="flex items-center gap-3 px-4 py-3 text-brand-muted hover:text-red-400 transition-colors font-medium text-sm w-full"
          >
            <LogOut size={18} />
            <span>Encerrar Sessão</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto scrollbar-hide pr-1 pb-24 md:pb-0">
        <div className="max-w-7xl mx-auto py-2">
          <AnimatePresence mode="wait">
            <motion.div
              key={activePage}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {activePage === 'dashboard' && <Dashboard onNavigate={(p) => setActivePage(p as Page)} />}
              {activePage === 'scheduling' && <SchedulingDashboard />}
              {activePage === 'customers' && <CustomerManager />}
              {activePage === 'orders' && <WorkOrderList />}
              {activePage === 'diagrams' && <DiagramLibrary />}
              {activePage === 'settings' && (
                <div className="bento-item p-8 border-brand-border/50">
                  <h2 className="text-xl font-bold uppercase mb-6 flex items-center gap-3">
                    <Settings className="text-brand-primary" size={24} />
                    Configurações do Sistema
                  </h2>
                  <div className="space-y-6 max-w-2xl">
                    <div className="p-4 bg-slate-900/40 rounded-2xl border border-brand-border">
                      <h3 className="text-xs font-black text-brand-primary uppercase tracking-widest mb-4">Informações de Acesso</h3>
                      <div className="space-y-4">
                        <div>
                          <p className="text-[10px] text-brand-muted uppercase font-bold mb-1">Endereço de Publicação</p>
                          <div className="flex items-center gap-3 p-3 bg-brand-bg/50 rounded-xl border border-brand-border/30">
                            <code className="text-xs text-brand-text truncate flex-1">https://ais-dev-abyqgj7enslrcgcnam7plj-252648445196.us-east1.run.app</code>
                          </div>
                        </div>
                        <div>
                          <p className="text-[10px] text-brand-muted uppercase font-bold mb-1">Status do Servidor</p>
                          <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold">
                            <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                            CONECTADO AO CLOUD RUN
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="p-4 bg-slate-900/40 rounded-2xl border border-brand-border">
                      <h3 className="text-xs font-black text-brand-primary uppercase tracking-widest mb-4">Banco de Dados (Firestore)</h3>
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-brand-muted uppercase font-bold">ID do Projeto</span>
                          <span className="text-xs font-mono text-brand-text">gen-lang-client-0895966064</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-brand-muted uppercase font-bold">Região</span>
                          <span className="text-xs font-bold text-brand-text">us-east1 (Auto-Scale)</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Mobile Navigation Bar */}
      <nav className="md:hidden fixed bottom-4 left-4 right-4 bento-item !p-2 flex items-center justify-around z-50 border-brand-border bg-brand-surface/90 backdrop-blur-xl shadow-2xl">
        {[
          { id: 'dashboard', icon: Home, label: 'Início' },
          { id: 'scheduling', icon: Calendar, label: 'Agenda' },
          { id: 'customers', icon: Users, label: 'Clientes' },
          { id: 'orders', icon: ClipboardList, label: 'OS' },
          { id: 'diagrams', icon: FileSearch, label: 'Arquivos' },
        ].map((item) => (
          <button
            key={item.id}
            onClick={() => setActivePage(item.id as Page)}
            className={cn(
              "flex flex-col items-center gap-1 p-2 rounded-lg transition-all min-w-[60px]",
              activePage === item.id ? "text-brand-primary" : "text-brand-muted"
            )}
          >
            <item.icon size={18} className={cn(activePage === item.id ? "scale-110" : "scale-100")} />
            <span className="text-[10px] font-bold uppercase tracking-widest">{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
