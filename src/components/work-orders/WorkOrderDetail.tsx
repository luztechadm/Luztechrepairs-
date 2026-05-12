import React, { useState } from 'react';
import { 
  X, 
  User, 
  Car, 
  FileText, 
  Clipboard, 
  Camera,
  CheckCircle2,
  Clock,
  AlertCircle,
  Ban,
  Printer,
  ChevronRight,
  ChevronLeft,
  Play,
  Banknote,
  CreditCard,
  DollarSign
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { WorkOrder, WorkOrderStatus } from '../../types';
import { cn, formatCurrency } from '../../lib/utils';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

interface WorkOrderDetailProps {
  order: WorkOrder | null;
  isOpen: boolean;
  onClose: () => void;
}

export const WorkOrderDetail: React.FC<WorkOrderDetailProps> = ({ order, isOpen, onClose }) => {
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null);

  if (!order) return null;

  const nextPhoto = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (order.photos && selectedPhotoIndex !== null) {
      setSelectedPhotoIndex((selectedPhotoIndex + 1) % order.photos.length);
    }
  };

  const prevPhoto = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (order.photos && selectedPhotoIndex !== null) {
      setSelectedPhotoIndex((selectedPhotoIndex - 1 + order.photos.length) % order.photos.length);
    }
  };

  const getStatusInfo = (status: WorkOrderStatus) => {
    switch (status) {
      case 'Pending': 
        return { label: 'Aguardando', icon: Clock, color: 'text-yellow-500', bg: 'bg-yellow-500/10', border: 'border-yellow-500/20' };
      case 'In Progress': 
        return { label: 'Realizando', icon: Play, color: 'text-blue-500', bg: 'bg-blue-500/10', border: 'border-blue-500/20' };
      case 'Completed': 
        return { label: 'Finalizado', icon: CheckCircle2, color: 'text-emerald-500', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' };
      case 'Paid': 
        return { label: 'Pago', icon: Banknote, color: 'text-indigo-500', bg: 'bg-indigo-500/10', border: 'border-indigo-500/20' };
      case 'Installments': 
        return { label: 'Parcelado', icon: CreditCard, color: 'text-brand-primary', bg: 'bg-brand-primary/10', border: 'border-brand-primary/20' };
      case 'Cancelled': 
        return { label: 'Cancelado', icon: Ban, color: 'text-red-500', bg: 'bg-red-500/10', border: 'border-red-500/20' };
      default: 
        return { label: status, icon: AlertCircle, color: 'text-white/40', bg: 'bg-white/5', border: 'border-white/10' };
    }
  };

  const statusInfo = getStatusInfo(order.status);
  const StatusIcon = statusInfo.icon;

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-brand-bg/95 backdrop-blur-md"
          />
          
          <motion.div 
            initial={{ opacity: 0, y: 20, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.98 }}
            className="relative w-full max-w-4xl bg-brand-bg border border-brand-border rounded-[40px] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
          >
            {/* Header */}
            <div className="p-6 md:p-8 border-b border-brand-border flex items-center justify-between bg-slate-900/40">
              <div className="flex items-center gap-4">
                <div className={cn("p-3 rounded-2xl border", statusInfo.bg, statusInfo.color, statusInfo.border)}>
                  <StatusIcon size={24} />
                </div>
                <div>
                  <h2 className="text-xl md:text-2xl font-black text-brand-text uppercase tracking-tighter">
                    OS #{order.id.slice(-6).toUpperCase()}
                  </h2>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={cn("text-[10px] font-black uppercase tracking-widest", statusInfo.color)}>
                      {statusInfo.label}
                      {order.status === 'Installments' && order.installments && ` (${order.installments}x)`}
                    </span>
                    <span className="w-1 h-1 bg-brand-muted/30 rounded-full" />
                    <span className="text-[10px] text-brand-muted font-bold uppercase tracking-widest">
                      {order.createdAt?.toDate ? format(order.createdAt.toDate(), "dd 'de' MMMM, yyyy", { locale: ptBR }) : 'Data não disponível'}
                    </span>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center gap-2 md:gap-4">
                <button 
                  onClick={() => window.print()}
                  className="p-3 hover:bg-white/5 rounded-2xl text-brand-muted transition-colors hidden md:block cursor-pointer"
                  title="Imprimir OS"
                >
                  <Printer size={20} />
                </button>
                <button 
                  onClick={onClose}
                  className="p-3 hover:bg-white/5 rounded-2xl text-brand-muted transition-colors cursor-pointer"
                >
                  <X size={24} />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-8 scrollbar-hide">
              {/* Main Info Blocks */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-slate-900/30 p-6 rounded-3xl border border-brand-border/50">
                  <div className="flex items-center gap-3 mb-4 text-brand-primary">
                    <User size={18} />
                    <h3 className="text-[10px] font-black uppercase tracking-[0.2em]">Informações do Cliente</h3>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <p className="text-[9px] text-brand-muted font-bold uppercase tracking-widest mb-1 opacity-50">Nome do Cliente</p>
                      <p className="text-sm font-black text-brand-text uppercase">{order.customerName}</p>
                    </div>
                  </div>
                </div>

                <div className="bg-slate-900/30 p-6 rounded-3xl border border-brand-border/50">
                  <div className="flex items-center gap-3 mb-4 text-brand-primary">
                    <Car size={18} />
                    <h3 className="text-[10px] font-black uppercase tracking-[0.2em]">Dados do Veículo</h3>
                  </div>
                  <div className="space-y-4">
                    <div>
                      <p className="text-[9px] text-brand-muted font-bold uppercase tracking-widest mb-1 opacity-50">Veículo / Placa</p>
                      <p className="text-sm font-black text-brand-text uppercase">{order.vehicle}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Service & Technician */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-slate-900/30 p-6 rounded-3xl border border-brand-border/50">
                  <div className="flex items-center gap-3 mb-4 text-brand-primary">
                    <Clipboard size={18} />
                    <h3 className="text-[10px] font-black uppercase tracking-[0.2em]">Tipo de Serviço</h3>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-black text-brand-text uppercase">
                      {order.serviceType === 'Diagnosis' ? 'Diagnóstico Eletrônico' : 
                       order.serviceType === 'Repair' ? 'Reparo de Módulo' : 
                       order.serviceType === 'Maintenance' ? 'Manutenção Preventiva' : 'Codificação / Software'}
                    </p>
                  </div>
                </div>

                <div className="bg-slate-900/30 p-6 rounded-3xl border border-brand-border/50">
                  <div className="flex items-center gap-3 mb-4 text-brand-primary">
                    <User size={18} />
                    <h3 className="text-[10px] font-black uppercase tracking-[0.2em]">Equipe Técnica</h3>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-black text-brand-text uppercase">
                      {order.technician || 'Não informado'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Financial Info */}
              <div className="bg-slate-900/30 p-8 rounded-[32px] border border-brand-border/50">
                <div className="flex items-center gap-3 mb-6 text-brand-primary">
                  <DollarSign size={18} />
                  <h3 className="text-[10px] font-black uppercase tracking-[0.2em]">Detalhamento Financeiro</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="bg-brand-bg/50 p-4 rounded-2xl border border-brand-border/30">
                    <p className="text-[9px] text-brand-muted font-bold uppercase tracking-widest mb-1 opacity-50">Produtos</p>
                    <p className="text-lg font-black text-brand-text">{formatCurrency(order.productValue || 0)}</p>
                  </div>
                  <div className="bg-brand-bg/50 p-4 rounded-2xl border border-brand-border/30">
                    <p className="text-[9px] text-brand-muted font-bold uppercase tracking-widest mb-1 opacity-50">Mão de Obra</p>
                    <p className="text-lg font-black text-brand-text">{formatCurrency(order.serviceValue || 0)}</p>
                  </div>
                  <div className="bg-brand-primary/10 p-4 rounded-2xl border border-brand-primary/20 ring-1 ring-brand-primary/10">
                    <p className="text-[9px] text-brand-primary font-bold uppercase tracking-widest mb-1 opacity-70">Total da OS</p>
                    <p className="text-xl font-black text-brand-primary">{formatCurrency(order.totalCost || 0)}</p>
                  </div>
                </div>
                {order.status === 'Installments' && order.installments && (
                  <div className="mt-4 p-4 bg-slate-800/50 rounded-2xl border border-brand-border/30 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <CreditCard size={20} className="text-brand-primary" />
                      <span className="text-[10px] font-black text-brand-text uppercase tracking-widest">Plano de Parcelamento</span>
                    </div>
                    <p className="text-sm font-black text-brand-primary uppercase">
                      {order.installments}x de {formatCurrency((order.totalCost || 0) / order.installments)}
                    </p>
                  </div>
                )}
              </div>

              {/* Technical Report */}
              <div className="bg-slate-900/30 p-8 rounded-[32px] border border-brand-border/50">
                <div className="flex items-center gap-3 mb-6 text-brand-primary">
                  <FileText size={18} />
                  <h3 className="text-[10px] font-black uppercase tracking-[0.2em]">Relato Técnico do Problema</h3>
                </div>
                <div className="bg-brand-bg/50 p-6 rounded-2xl border border-brand-border/30">
                  <p className="text-sm text-brand-text leading-relaxed font-medium whitespace-pre-wrap">
                    {order.issue || 'Sem relato técnico registrado para esta ordem de serviço.'}
                  </p>
                </div>
              </div>

              {/* Photos Gallery */}
...
              {order.photos && order.photos.length > 0 && (
                <div className="space-y-6">
                  <div className="flex items-center gap-3 text-brand-primary">
                    <Camera size={18} />
                    <h3 className="text-[10px] font-black uppercase tracking-[0.2em]">Documentação Fotográfica</h3>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {order.photos.map((photo, index) => (
                      <motion.div 
                        initial={{ opacity: 0, scale: 0.9 }}
                        whileInView={{ opacity: 1, scale: 1 }}
                        key={index}
                        onClick={() => setSelectedPhotoIndex(index)}
                        className="group relative aspect-[4/3] rounded-3xl overflow-hidden border border-brand-border bg-slate-900 ring-1 ring-white/10 cursor-pointer"
                      >
                        <img 
                          src={photo} 
                          alt={`Registro ${index + 1}`} 
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" 
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                          <p className="text-[10px] font-black text-white uppercase tracking-widest">
                            Registro #{index + 1}
                          </p>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-6 md:p-8 bg-slate-900/60 border-t border-brand-border flex flex-col md:flex-row items-center justify-between gap-4">
               <div>
                 <p className="text-[10px] text-brand-muted font-bold uppercase tracking-widest opacity-50 mb-1">Status do Registro</p>
                 <div className="flex items-center gap-2">
                   <div className={cn("w-2 h-2 rounded-full", statusInfo.color.replace('text-', 'bg-'))} />
                   <p className="text-xs font-black text-brand-text uppercase">{statusInfo.label.toUpperCase()}</p>
                 </div>
               </div>
               
               <button 
                 onClick={onClose}
                 className="w-full md:w-auto px-10 py-4 bg-brand-primary text-brand-bg rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-xl shadow-brand-primary/20 hover:scale-[1.02] active:scale-95 transition-all"
               >
                 Fechar Detalhes
               </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Photo Detail Modal / Carousel */}
      <AnimatePresence>
        {selectedPhotoIndex !== null && order.photos && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 md:p-10">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedPhotoIndex(null)}
              className="absolute inset-0 bg-brand-bg/98 backdrop-blur-xl"
            />
            
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-5xl aspect-square md:aspect-video flex items-center justify-center p-4"
              onClick={(e) => e.stopPropagation()}
            >
              <button 
                onClick={() => setSelectedPhotoIndex(null)}
                className="absolute -top-14 right-2 md:top-4 md:-right-12 p-3 text-brand-muted hover:text-white transition-colors bg-white/10 rounded-full md:bg-transparent"
              >
                <X size={28} />
              </button>

              {order.photos.length > 1 && (
                <>
                  <button 
                    onClick={prevPhoto}
                    className="absolute left-2 md:-left-16 p-3 md:p-4 bg-black/40 md:bg-white/5 hover:bg-white/10 border border-white/10 rounded-full text-white transition-all active:scale-95 z-20"
                  >
                    <ChevronLeft size={24} className="md:w-8 md:h-8" />
                  </button>
                  <button 
                    onClick={nextPhoto}
                    className="absolute right-2 md:-right-16 p-3 md:p-4 bg-black/40 md:bg-white/5 hover:bg-white/10 border border-white/10 rounded-full text-white transition-all active:scale-95 z-20"
                  >
                    <ChevronRight size={24} className="md:w-8 md:h-8" />
                  </button>
                </>
              )}

              <img 
                src={order.photos[selectedPhotoIndex]} 
                alt={`Registro ${selectedPhotoIndex + 1}`}
                className="w-full h-full object-contain rounded-2xl md:rounded-3xl shadow-2xl"
              />

              <div className="absolute -bottom-8 md:-bottom-10 left-1/2 -translate-x-1/2 flex items-center gap-4 text-brand-muted font-bold tracking-widest text-[9px] md:text-[10px] uppercase">
                <span>Registro {selectedPhotoIndex + 1} de {order.photos.length}</span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </AnimatePresence>
  );
};
