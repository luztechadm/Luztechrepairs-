import React, { useState, useEffect } from 'react';
import { 
  TrendingUp, 
  ArrowRight,
  ClipboardList,
  FileSearch,
  AlertCircle,
  CalendarDays,
  Clock,
  Play,
  CheckCircle2,
  Banknote,
  CreditCard,
  XCircle,
  Wrench,
  Image as ImageIcon
} from 'lucide-react';
import { workOrderService } from '../services/workOrderService';
import { appointmentService } from '../services/appointmentService';
import { WorkOrder, Appointment, WorkOrderStatus } from '../types';
import { formatCurrency, cn } from '../lib/utils';

export default function Dashboard({ onNavigate }: { onNavigate: (page: string) => void }) {
  const [stats, setStats] = useState({
    totalOrders: 0,
    pending: 0,
    completed: 0,
    totalRevenue: 0,
    serviceRevenue: 0,
    productRevenue: 0
  });
  const [recentOrders, setRecentOrders] = useState<WorkOrder[]>([]);
  const [upcomingAppointments, setUpcomingAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      const [orders, apps] = await Promise.all([
        workOrderService.list(),
        appointmentService.list()
      ]);
      
      setStats({
        totalOrders: orders.length,
        pending: orders.filter(o => ['Pending', 'In Progress'].includes(o.status)).length,
        completed: orders.filter(o => ['Completed', 'Paid', 'Installments'].includes(o.status)).length,
        totalRevenue: orders.reduce((acc, o) => acc + (o.totalCost || 0), 0),
        serviceRevenue: orders.reduce((acc, o) => acc + (o.serviceValue || 0), 0),
        productRevenue: orders.reduce((acc, o) => acc + (o.productValue || 0), 0)
      });
      
      setRecentOrders(orders.slice(0, 5));
      setUpcomingAppointments(apps.slice(0, 3));
      setLoading(false);
    }
    loadData();
  }, []);

  const getStatusIcon = (status: WorkOrderStatus) => {
    switch (status) {
      case 'Pending': return Clock;
      case 'In Progress': return Play;
      case 'Completed': return CheckCircle2;
      case 'Paid': return Banknote;
      case 'Installments': return CreditCard;
      case 'Cancelled': return XCircle;
      default: return Clock;
    }
  };

  const getStatusLabel = (status: WorkOrderStatus) => {
    switch (status) {
      case 'Pending': return 'Aguardando';
      case 'In Progress': return 'Realizando';
      case 'Completed': return 'Finalizado';
      case 'Paid': return 'Pago';
      case 'Installments': return 'Parcelado';
      case 'Cancelled': return 'Cancelado';
      default: return status;
    }
  };

  const getStatusColor = (status: WorkOrderStatus) => {
    switch (status) {
      case 'Pending': return "bg-yellow-500/10 text-yellow-400";
      case 'In Progress': return "bg-blue-500/10 text-blue-400";
      case 'Completed': return "bg-emerald-500/10 text-emerald-400";
      case 'Paid': return "bg-indigo-500/10 text-indigo-400";
      case 'Installments': return "bg-brand-primary/10 text-brand-primary";
      case 'Cancelled': return "bg-rose-500/10 text-rose-400";
      default: return "bg-slate-700 text-brand-muted";
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between px-2">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 hidden sm:flex items-center justify-center shrink-0">
            <img src="/logo.png" alt="Logo" className="w-full h-full object-contain" onError={(e) => (e.currentTarget.style.display = 'none')} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight uppercase leading-none">LUZ TECH <span className="font-light text-brand-muted">OFICINA</span></h1>
            <p className="text-xs text-brand-primary uppercase tracking-[0.2em] font-semibold mt-1">
              Gestão Automotiva e Reparos Eletrônicos
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="hidden md:flex bg-slate-800/50 px-4 py-2 rounded-full border border-brand-border items-center gap-2">
            <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
            <span className="text-xs font-medium">Sistema Online</span>
          </div>
          <div className="bg-slate-800/50 px-4 py-2 rounded-full border border-brand-border text-xs font-medium text-brand-muted shrink-0 lowercase">
             {new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })} • {new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
          </div>
        </div>
      </header>

      <div className="flex flex-col lg:grid lg:grid-cols-12 lg:grid-rows-6 gap-4 min-h-screen lg:min-h-[600px]">
        {/* Main OS Control */}
        <div className="col-span-12 lg:col-span-8 row-span-4 bento-item flex flex-col h-[500px] lg:h-auto">
          <div className="flex flex-col sm:flex-row justify-between sm:items-center mb-8 gap-4">
            <div>
              <h2 className="text-xl font-bold flex items-center gap-3 uppercase">
                <ClipboardList className="text-brand-primary" size={24} />
                Ordens de Serviço Recentes
              </h2>
              <p className="text-xs text-brand-muted mt-1">Monitoramento de atividades técnico-comerciais</p>
            </div>
            <div className="flex items-center gap-3">
              <button 
                onClick={() => onNavigate('orders')}
                className="bg-brand-primary hover:bg-brand-primary/90 text-brand-bg px-6 py-2.5 rounded-xl text-sm font-black uppercase shadow-lg shadow-brand-primary/20 transition-all active:scale-95 cursor-pointer"
              >
                + Nova Registro
              </button>
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar">
            <div className="space-y-4">
              {loading ? (
                [1, 2, 3, 4].map(i => (
                  <div key={i} className="h-16 bg-slate-800/50 rounded-2xl animate-pulse border border-brand-border/30" />
                ))
              ) : recentOrders.length === 0 ? (
                <div className="h-60 flex flex-col items-center justify-center text-brand-muted/40 font-medium italic border-2 border-dashed border-brand-border rounded-3xl">
                  Nenhuma atividade registrada no sistema.
                </div>
              ) : (
                recentOrders.map(order => {
                  const StatusIcon = getStatusIcon(order.status);
                  return (
                    <div 
                      key={order.id} 
                      onClick={() => onNavigate('orders')}
                      className="group p-4 bg-slate-800/40 rounded-2xl border border-brand-border hover:border-brand-primary/40 transition-all flex items-center gap-4 cursor-pointer"
                    >
                      <div className={cn(
                        "w-12 h-12 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 transition-transform group-hover:scale-105",
                        getStatusColor(order.status)
                      )}>
                        <StatusIcon size={20} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="font-bold text-brand-text truncate uppercase tracking-tight">{order.customerName}</span>
                          <span className={cn("px-2 py-0.5 rounded-full text-[9px] font-black uppercase whitespace-nowrap flex items-center gap-1", getStatusColor(order.status))}>
                            {getStatusLabel(order.status)}
                            {order.status === 'Installments' && order.installments && ` ${order.installments}x`}
                          </span>
                        </div>
                        <p className="text-[10px] text-brand-muted font-medium truncate uppercase tracking-widest">{order.vehicle} • {order.serviceType}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-xs font-mono font-bold text-brand-text">{formatCurrency(order.totalCost || 0)}</p>
                        <p className="text-[10px] text-brand-muted font-black uppercase mt-0.5">Valor Total</p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Revenue Stats & Upcoming Jobs */}
        <div className="col-span-12 lg:col-span-4 row-span-3 flex flex-col gap-4">
           <div className="flex-1 bg-brand-surface rounded-[32px] border border-brand-border p-5 flex flex-col justify-between shadow-xl shadow-brand-primary/5">
              <div className="flex items-center justify-between mb-4">
                 <div className="w-10 h-10 bg-brand-primary/10 text-brand-primary rounded-xl flex items-center justify-center">
                    <TrendingUp size={20} />
                 </div>
                 <div className="text-right">
                    <p className="text-[9px] text-brand-muted font-black uppercase tracking-widest">Faturamento Geral</p>
                    <p className="text-xl font-black text-brand-primary tracking-tighter">{formatCurrency(stats.totalRevenue)}</p>
                 </div>
              </div>
              
              <div className="space-y-3">
                 <div className="flex items-center justify-between p-3 bg-brand-bg/50 rounded-xl border border-brand-border/30">
                    <div>
                       <p className="text-[8px] text-brand-muted font-bold uppercase tracking-widest leading-none mb-1">Mão de Obra</p>
                       <p className="text-xs font-black text-brand-text">{formatCurrency(stats.serviceRevenue)}</p>
                    </div>
                    <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
                       <Wrench size={14} />
                    </div>
                 </div>
                 <div className="flex items-center justify-between p-3 bg-brand-bg/50 rounded-xl border border-brand-border/30">
                    <div>
                       <p className="text-[8px] text-brand-muted font-bold uppercase tracking-widest leading-none mb-1">Produtos / Peças</p>
                       <p className="text-xs font-black text-brand-text">{formatCurrency(stats.productRevenue)}</p>
                    </div>
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                       <ImageIcon size={14} />
                    </div>
                 </div>
              </div>
           </div>
           
           <div className="flex-[2] bento-item bg-slate-900/40 border-brand-border !p-5">
...
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold uppercase tracking-tight flex items-center gap-2">
                  <CalendarDays size={16} className="text-brand-primary" />
                  Agenda Próxima
                </h3>
                <button 
                  onClick={() => onNavigate('scheduling')}
                  className="text-[10px] font-black uppercase text-brand-primary hover:underline transition-all"
                >
                  Ver Tudo
                </button>
              </div>

              <div className="space-y-3">
                {upcomingAppointments.length === 0 ? (
                  <div className="py-8 text-center text-brand-muted/40 italic text-xs border border-dashed border-brand-border rounded-2xl">
                    Sem agendamentos próximos.
                  </div>
                ) : (
                  upcomingAppointments.map((app) => (
                    <div key={app.id} className="p-3 bg-brand-bg/50 rounded-xl border border-brand-border hover:border-brand-primary/30 transition-all flex items-center gap-3">
                      <div className="w-10 h-10 bg-slate-800 rounded-lg flex flex-col items-center justify-center font-bold text-[10px]">
                        <span className="text-brand-primary">{app.time}</span>
                        <span className="text-brand-muted text-[8px]">{app.date.split('-').slice(1).reverse().join('/')}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-brand-text truncate uppercase leading-none mb-1">{app.customerName}</p>
                        <p className="text-[10px] text-brand-muted font-medium truncate uppercase">{app.vehicle}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
           </div>
        </div>

        {/* Access Folders (Diagrams Shortcut) */}
        <div className="col-span-12 lg:col-span-4 row-span-3 bento-item flex flex-col bg-slate-900/40">
           {/* Support Info */}
           <div className="mb-4 p-4 bg-brand-primary/5 rounded-2xl border border-brand-primary/20">
             <div className="flex items-center gap-3 mb-3">
               <div className="w-8 h-8 bg-brand-primary rounded-lg flex items-center justify-center text-brand-bg">
                 <AlertCircle size={16} />
               </div>
               <h3 className="text-sm font-bold uppercase tracking-tight text-brand-text">Suporte Técnico</h3>
             </div>
             <div className="space-y-1">
               <p className="text-xs font-bold text-brand-primary">Francisco H Luz</p>
               <p className="text-[10px] text-brand-muted uppercase font-semibold">⏰ Horário Comercial</p>
               <a 
                 href="https://wa.me/5535998256276" 
                 target="_blank" 
                 rel="noreferrer"
                 className="flex items-center gap-2 mt-2 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-brand-primary rounded-xl text-xs font-bold transition-all border border-brand-primary/20"
               >
                 (35) 99825-6276
                 <ArrowRight size={14} />
               </a>
             </div>
           </div>

           <h2 className="text-lg font-bold mb-4 flex items-center gap-3">
             <FileSearch className="text-brand-accent" size={20} />
             Pastas Técnicas
           </h2>
           <div className="flex-1 space-y-3">
              {[
                { label: 'Diagramas de Injeção', count: '1.240', color: 'bg-blue-500/20 text-blue-400', code: 'ECU' },
                { label: 'Esquemas Elétricos', count: '856', color: 'bg-amber-500/20 text-brand-accent', code: 'AUT' },
                { label: 'Pinagens de Módulos', count: '412', color: 'bg-emerald-500/20 text-emerald-400', code: 'PIN' },
              ].map((item, i) => (
                <div 
                  key={i} 
                  onClick={() => onNavigate('diagrams')}
                  className="p-3.5 bg-slate-800 rounded-2xl border border-brand-border flex items-center gap-4 cursor-pointer hover:border-brand-primary/50 transition-all hover:translate-x-1 group"
                >
                  <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs", item.color)}>
                    {item.code}
                  </div>
                  <div>
                    <p className="font-bold text-sm text-brand-text group-hover:text-brand-primary transition-colors">{item.label}</p>
                    <p className="text-[10px] text-brand-muted uppercase font-medium">{item.count} ARCHIVOS • .PDF</p>
                  </div>
                </div>
              ))}
           </div>
        </div>
      </div>
    </div>
  );
}
