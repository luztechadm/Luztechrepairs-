import React, { useState, useEffect } from 'react';
import { 
  Calendar, 
  Clock, 
  User, 
  Car, 
  Plus, 
  Search, 
  CheckCircle2, 
  XCircle, 
  AlertCircle,
  Globe,
  Settings2,
  Trash2,
  Loader2,
  ChevronRight,
  ChevronLeft
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { appointmentService } from '../../services/appointmentService';
import { Appointment, AppointmentType, AppointmentStatus } from '../../types';
import { cn } from '../../lib/utils';
import { format, addDays, startOfWeek, eachDayOfInterval, isSameDay } from 'date-fns';
import { ptBR } from 'date-fns/locale';

export const SchedulingDashboard = () => {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<AppointmentType | 'All'>('All');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());

  const [formData, setFormData] = useState({
    customerName: '',
    vehicle: '',
    date: format(new Date(), 'yyyy-MM-dd'),
    time: '08:00',
    type: 'Offline' as AppointmentType,
    status: 'Scheduled' as AppointmentStatus,
    observations: ''
  });

  useEffect(() => {
    loadAppointments();
  }, []);

  const loadAppointments = async () => {
    setLoading(true);
    const data = await appointmentService.list();
    setAppointments(data);
    setLoading(false);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await appointmentService.create(formData);
    setIsModalOpen(false);
    setFormData({
      customerName: '',
      vehicle: '',
      date: format(new Date(), 'yyyy-MM-dd'),
      time: '08:00',
      type: 'Offline',
      status: 'Scheduled',
      observations: ''
    });
    loadAppointments();
  };

  const handleDelete = async (id: string) => {
    if (confirm('Deseja excluir este agendamento?')) {
      await appointmentService.delete(id);
      loadAppointments();
    }
  };

  const handleStatusUpdate = async (id: string, status: AppointmentStatus) => {
    await appointmentService.update(id, { status });
    loadAppointments();
  };

  const filteredAppointments = appointments.filter(app => {
    const matchesSearch = app.customerName.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         app.vehicle.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === 'All' || app.type === filterType;
    return matchesSearch && matchesType;
  });

  const getStatusColor = (status: AppointmentStatus) => {
    switch (status) {
      case 'Confirmed': return 'text-green-400 bg-green-400/10 border-green-400/20';
      case 'Completed': return 'text-blue-400 bg-blue-400/10 border-blue-400/20';
      case 'No Show': return 'text-red-400 bg-red-400/10 border-red-400/20';
      default: return 'text-brand-primary bg-brand-primary/10 border-brand-primary/20';
    }
  };

  const weekStart = startOfWeek(selectedDate, { weekStartsOn: 1 });
  const weekDays = eachDayOfInterval({
    start: weekStart,
    end: addDays(weekStart, 6)
  });

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 px-2">
        <div>
          <h1 className="text-3xl font-black uppercase tracking-tighter text-brand-text flex items-center gap-3">
            <span className="p-2 bg-brand-primary text-brand-bg rounded-xl">
              <Calendar size={24} />
            </span>
            Agenda Técnica
          </h1>
          <p className="text-xs text-brand-muted uppercase font-black tracking-widest mt-1 opacity-60">
            Gerenciamento de Agendamentos Online e Presencial
          </p>
        </div>
        
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 bg-brand-primary hover:bg-brand-primary/90 text-brand-bg px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-xl shadow-brand-primary/20 active:scale-95"
        >
          <Plus size={18} />
          Novo Agendamento
        </button>
      </header>

      {/* Stats / Quick Info */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-slate-900/40 p-6 rounded-3xl border border-brand-border flex items-center gap-4">
          <div className="w-12 h-12 bg-brand-primary/10 rounded-2xl flex items-center justify-center text-brand-primary">
            <Globe size={24} />
          </div>
          <div>
            <p className="text-[10px] font-black uppercase text-brand-muted tracking-widest">Online</p>
            <p className="text-2xl font-bold text-brand-text">{appointments.filter(a => a.type === 'Online').length}</p>
          </div>
        </div>
        <div className="bg-slate-900/40 p-6 rounded-3xl border border-brand-border flex items-center gap-4">
          <div className="w-12 h-12 bg-brand-accent/10 rounded-2xl flex items-center justify-center text-brand-accent">
            <User size={24} />
          </div>
          <div>
            <p className="text-[10px] font-black uppercase text-brand-muted tracking-widest">Presencial</p>
            <p className="text-2xl font-bold text-brand-text">{appointments.filter(a => a.type === 'Offline').length}</p>
          </div>
        </div>
        <div className="bg-slate-900/40 p-6 rounded-3xl border border-brand-border flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-400/10 rounded-2xl flex items-center justify-center text-blue-400">
            <CheckCircle2 size={24} />
          </div>
          <div>
            <p className="text-[10px] font-black uppercase text-brand-muted tracking-widest">Concluídos</p>
            <p className="text-2xl font-bold text-brand-text">{appointments.filter(a => a.status === 'Completed').length}</p>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex flex-col lg:grid lg:grid-cols-12 gap-6 pb-20 md:pb-0">
        {/* Sidebar / Mini Calendar */}
        <div className="col-span-12 lg:col-span-4 space-y-6 order-2 lg:order-1">
          <div className="bg-slate-900/40 p-6 rounded-3xl border border-brand-border">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-sm font-black uppercase tracking-widest text-brand-text">Mini Calendário</h2>
              <div className="flex items-center gap-2">
                <button onClick={() => setSelectedDate(addDays(selectedDate, -7))} className="p-1.5 hover:bg-white/5 rounded-lg text-brand-muted">
                  <ChevronLeft size={16} />
                </button>
                <button onClick={() => setSelectedDate(addDays(selectedDate, 7))} className="p-1.5 hover:bg-white/5 rounded-lg text-brand-muted">
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
            
            <div className="grid grid-cols-7 gap-1 text-center mb-4">
              {['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((d, i) => (
                <span key={`${d}-${i}`} className="text-[10px] font-black text-brand-muted uppercase">{d}</span>
              ))}
            </div>
            
            <div className="grid grid-cols-7 gap-2">
              {weekDays.map(day => {
                const hasApp = appointments.some(app => isSameDay(new Date(app.date + 'T00:00:00'), day));
                const isSelected = isSameDay(day, selectedDate);
                return (
                  <button 
                    key={day.toISOString()}
                    onClick={() => setSelectedDate(day)}
                    className={cn(
                      "aspect-square rounded-xl flex flex-col items-center justify-center relative transition-all",
                      isSelected ? "bg-brand-primary text-brand-bg font-bold" : "hover:bg-white/5 text-brand-muted",
                      hasApp && !isSelected && "after:content-[''] after:absolute after:bottom-1 after:w-1 after:h-1 after:bg-brand-primary after:rounded-full"
                    )}
                  >
                    <span className="text-xs">{format(day, 'd')}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-8">
              <h3 className="text-[10px] font-black uppercase tracking-widest text-brand-muted mb-4 px-1">Tipos de Serviço</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2">
                <button 
                  onClick={() => setFilterType('All')}
                  className={cn(
                    "w-full flex items-center justify-between px-4 py-3 rounded-2xl border text-xs font-bold transition-all",
                    filterType === 'All' ? "bg-brand-primary text-brand-bg border-brand-primary" : "bg-white/5 border-brand-border text-brand-muted hover:border-brand-primary/50"
                  )}
                >
                  Todos os Agendamentos
                  <span className="px-2 py-0.5 bg-black/20 rounded-md text-[10px]">{appointments.length}</span>
                </button>
                <button 
                  onClick={() => setFilterType('Online')}
                  className={cn(
                    "w-full flex items-center justify-between px-4 py-3 rounded-2xl border text-xs font-bold transition-all",
                    filterType === 'Online' ? "bg-brand-primary text-brand-bg border-brand-primary" : "bg-white/5 border-brand-border text-brand-muted hover:border-brand-primary/50"
                  )}
                >
                  <div className="flex items-center gap-2">
                    <Globe size={14} />
                    Online
                  </div>
                  <span className="px-2 py-0.5 bg-black/20 rounded-md text-[10px]">{appointments.filter(a => a.type === 'Online').length}</span>
                </button>
                <button 
                  onClick={() => setFilterType('Offline')}
                  className={cn(
                    "w-full flex items-center justify-between px-4 py-3 rounded-2xl border text-xs font-bold transition-all",
                    filterType === 'Offline' ? "bg-brand-primary text-brand-bg border-brand-primary" : "bg-white/5 border-brand-border text-brand-muted hover:border-brand-primary/50"
                  )}
                >
                  <div className="flex items-center gap-2">
                    <User size={14} />
                    Presencial
                  </div>
                  <span className="px-2 py-0.5 bg-black/20 rounded-md text-[10px]">{appointments.filter(a => a.type === 'Offline').length}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Appointments List */}
        <div className="col-span-12 lg:col-span-8 space-y-4 order-1 lg:order-2">
          <div className="flex items-center gap-3 bg-slate-900/40 p-2 rounded-2xl border border-brand-border mb-2">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-muted" size={16} />
              <input 
                type="text" 
                placeholder="PROCURAR CLIENTE OU VEÍCULO..."
                className="w-full bg-transparent border-none focus:ring-0 text-xs font-bold tracking-widest text-brand-text pl-10"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-4">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20 opacity-50">
                <Loader2 size={32} className="animate-spin text-brand-primary mb-4" />
                <p className="text-xs font-black uppercase tracking-widest">Sincronizando Agenda...</p>
              </div>
            ) : filteredAppointments.length === 0 ? (
              <div className="text-center py-20 bg-slate-900/40 rounded-3xl border border-brand-border border-dashed">
                <AlertCircle size={32} className="mx-auto text-brand-muted mb-4" />
                <p className="text-sm font-bold text-brand-muted">Nenhum agendamento encontrado.</p>
              </div>
            ) : (
              filteredAppointments.map(app => (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  key={app.id}
                  className="bg-slate-900/40 p-5 rounded-3xl border border-brand-border hover:border-brand-primary/50 transition-all group relative overflow-hidden"
                >
                  {app.type === 'Online' && (
                    <div className="absolute top-0 right-0 p-3">
                      <div className="px-2 py-1 bg-brand-primary/10 rounded-lg flex items-center gap-1 border border-brand-primary/20">
                        <Globe size={10} className="text-brand-primary" />
                        <span className="text-[9px] font-black uppercase text-brand-primary tracking-tighter">Via Link Online</span>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-col md:flex-row md:items-center gap-6">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 bg-brand-bg rounded-2xl flex flex-col items-center justify-center border border-brand-border group-hover:border-brand-primary/30 transition-colors">
                        <span className="text-[10px] font-black text-brand-muted uppercase leading-none">{format(new Date(app.date + 'T00:00:00'), 'MMM', { locale: ptBR })}</span>
                        <span className="text-xl font-black text-brand-primary">{format(new Date(app.date + 'T00:00:00'), 'dd')}</span>
                      </div>
                      <div>
                        <h3 className="text-lg font-black text-brand-text uppercase leading-tight tracking-tight">{app.customerName}</h3>
                        <p className="text-xs font-bold text-brand-muted uppercase flex items-center gap-2 mt-0.5">
                          <Car size={12} className="text-brand-primary" />
                          {app.vehicle}
                        </p>
                      </div>
                    </div>

                    <div className="flex-1 grid grid-cols-2 md:grid-cols-3 gap-4">
                      <div className="space-y-1">
                        <p className="text-[9px] font-black text-brand-muted uppercase tracking-widest pl-1">Horário</p>
                        <div className="flex items-center gap-2 text-xs font-bold text-brand-text">
                          <Clock size={14} className="text-brand-primary" />
                          {app.time} HS
                        </div>
                      </div>
                      <div className="space-y-1">
                        <p className="text-[9px] font-black text-brand-muted uppercase tracking-widest pl-1">Status</p>
                        <span className={cn(
                          "px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest border",
                          getStatusColor(app.status)
                        )}>
                          {app.status}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 md:opacity-0 group-hover:opacity-100 transition-opacity">
                      {app.status !== 'Confirmed' && app.status !== 'Completed' && (
                        <button 
                          onClick={() => handleStatusUpdate(app.id, 'Confirmed')}
                          className="p-2 bg-green-400/10 text-green-400 rounded-xl hover:bg-green-400 border border-green-400/20 hover:text-brand-bg transition-all"
                          title="Confirmar"
                        >
                          <CheckCircle2 size={16} />
                        </button>
                      )}
                      {app.status !== 'Completed' && (
                        <button 
                          onClick={() => handleStatusUpdate(app.id, 'Completed')}
                          className="p-2 bg-blue-400/10 text-blue-400 rounded-xl hover:bg-blue-400 border border-blue-400/20 hover:text-brand-bg transition-all"
                          title="Concluir"
                        >
                          <Settings2 size={16} />
                        </button>
                      )}
                      <button 
                        onClick={() => handleDelete(app.id)}
                        className="p-2 bg-red-400/10 text-red-400 rounded-xl hover:bg-red-400 border border-red-400/20 hover:text-brand-bg transition-all"
                        title="Excluir"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  {app.observations && (
                    <div className="mt-4 pt-4 border-t border-brand-border/30">
                      <p className="text-[10px] font-black text-brand-muted uppercase tracking-widest mb-1 opacity-50">Observações Diagnóstico</p>
                      <p className="text-[11px] text-brand-text/80 font-medium leading-relaxed italic">
                        "{app.observations}"
                      </p>
                    </div>
                  )}
                </motion.div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Import/Create Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-brand-bg/80 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-lg bg-brand-bg border border-brand-border p-8 rounded-[40px] shadow-2xl"
            >
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h2 className="text-2xl font-black text-brand-text uppercase tracking-tighter">Agendar Diagnóstico</h2>
                  <p className="text-[10px] text-brand-muted font-bold uppercase tracking-widest">Painel de Agendamento Ricardo Luz</p>
                </div>
                <button onClick={() => setIsModalOpen(false)} className="p-3 hover:bg-white/5 rounded-2xl text-brand-muted transition-colors">
                  <XCircle size={24} />
                </button>
              </div>

              <form onSubmit={handleCreate} className="space-y-5">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2 col-span-2">
                    <label className="text-[10px] font-bold text-brand-muted uppercase tracking-widest pl-1">Nome do Cliente</label>
                    <input 
                      required
                      type="text" 
                      placeholder="NOME COMPLETO"
                      className="tech-input focus:bg-brand-bg/80"
                      value={formData.customerName}
                      onChange={e => setFormData({...formData, customerName: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2 col-span-2">
                    <label className="text-[10px] font-bold text-brand-muted uppercase tracking-widest pl-1">Veículo (Marca/Modelo/Ano)</label>
                    <input 
                      required
                      type="text" 
                      placeholder="EX: VW GOLF 2020"
                      className="tech-input focus:bg-brand-bg/80"
                      value={formData.vehicle}
                      onChange={e => setFormData({...formData, vehicle: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-brand-muted uppercase tracking-widest pl-1">Data</label>
                    <input 
                      required
                      type="date" 
                      className="tech-input focus:bg-brand-bg/80"
                      value={formData.date}
                      onChange={e => setFormData({...formData, date: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-brand-muted uppercase tracking-widest pl-1">Horário</label>
                    <input 
                      required
                      type="time" 
                      className="tech-input focus:bg-brand-bg/80"
                      value={formData.time}
                      onChange={e => setFormData({...formData, time: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-brand-muted uppercase tracking-widest pl-1">Canal</label>
                    <select 
                      className="tech-input focus:bg-brand-bg/80"
                      value={formData.type}
                      onChange={e => setFormData({...formData, type: e.target.value as AppointmentType})}
                    >
                      <option value="Offline">Presencial</option>
                      <option value="Online">Online / Via Link</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-brand-muted uppercase tracking-widest pl-1">Status Inicial</label>
                    <select 
                      className="tech-input focus:bg-brand-bg/80"
                      value={formData.status}
                      onChange={e => setFormData({...formData, status: e.target.value as AppointmentStatus})}
                    >
                      <option value="Scheduled">Agendado</option>
                      <option value="Confirmed">Confirmado</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-brand-muted uppercase tracking-widest pl-1">Observações do Diagnóstico</label>
                  <textarea 
                    rows={3}
                    placeholder="SINTOMAS RELATADOS PELO CLIENTE..."
                    className="tech-input focus:bg-brand-bg/80 min-h-[100px] py-3"
                    value={formData.observations}
                    onChange={e => setFormData({...formData, observations: e.target.value})}
                  />
                </div>

                <div className="pt-4">
                  <button 
                    type="submit"
                    className="w-full bg-brand-primary hover:bg-brand-primary/90 text-brand-bg py-4 rounded-2xl font-black text-xs uppercase tracking-[0.2em] transition-all shadow-xl shadow-brand-primary/20 active:scale-95"
                  >
                    Confirmar Agendamento
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
