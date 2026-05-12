import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Trash2, 
  CheckCircle2,
  ChevronDown,
  Camera,
  Loader2,
  Image as ImageIcon,
  Clock,
  Play,
  Banknote,
  CreditCard,
  XCircle,
  Wrench,
  DollarSign
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { workOrderService } from '../../services/workOrderService';
import { WorkOrder, WorkOrderStatus, ServiceType } from '../../types';
import { cn, compressImage, formatCurrency } from '../../lib/utils';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { X } from 'lucide-react';
import { WorkOrderDetail } from './WorkOrderDetail';
import { PhotoGallery } from './PhotoGallery';

export default function WorkOrderList() {
  const [orders, setOrders] = useState<WorkOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<WorkOrderStatus | 'All'>('All');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedOrderDetail, setSelectedOrderDetail] = useState<WorkOrder | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [galleryOrder, setGalleryOrder] = useState<WorkOrder | null>(null);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  // Form State
  const [formData, setFormData] = useState({
    customerName: '',
    vehicle: '',
    serviceType: 'Diagnosis' as ServiceType,
    technician: '',
    issue: '',
    productValue: 0,
    serviceValue: 0,
    totalCost: 0,
    installments: 1,
    photos: [] as string[]
  });

  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  useEffect(() => {
    setFormData(prev => ({
      ...prev,
      totalCost: (prev.productValue || 0) + (prev.serviceValue || 0)
    }));
  }, [formData.productValue, formData.serviceValue]);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const data = await workOrderService.list();
      setOrders(data || []);
    } catch (error) {
      console.error('Erro ao listar OS:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await workOrderService.create({
        ...formData,
        status: 'Pending'
      });
      setIsModalOpen(false);
      setFormData({ customerName: '', vehicle: '', serviceType: 'Diagnosis', technician: '', issue: '', productValue: 0, serviceValue: 0, totalCost: 0, installments: 1, photos: [] });
      await loadOrders();
    } catch (error) {
      console.error('Erro ao salvar OS:', error);
      alert('Erro ao salvar Ordem de Serviço.');
    } finally {
      setLoading(false);
    }
  };

  const handleCapture = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const remainingSlots = 3 - formData.photos.length;
    const filesToProcess = Array.from(files).slice(0, remainingSlots) as File[];

    const newPhotos = [...formData.photos];
    for (const file of filesToProcess) {
      try {
        const base64 = await compressImage(file);
        newPhotos.push(base64);
      } catch (err) {
        console.error("Erro ao processar imagem:", err);
      }
    }

    setFormData({ ...formData, photos: newPhotos });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removePhoto = (index: number) => {
    const newPhotos = [...formData.photos];
    newPhotos.splice(index, 1);
    setFormData({ ...formData, photos: newPhotos });
  };

  const updateStatus = async (id: string, status: WorkOrderStatus) => {
    try {
      await workOrderService.update(id, { status });
      await loadOrders();
    } catch (error) {
      console.error('Erro ao atualizar status:', error);
    }
  };

  const deleteOrder = async (id: string) => {
    if (window.confirm('Deseja realmente excluir esta Ordem de Serviço? Esta ação é irreversível.')) {
      setIsDeleting(id);
      try {
        await workOrderService.delete(id);
        setOrders(prev => prev.filter(o => o.id !== id));
      } catch (error) {
        console.error('Erro ao deletar OS:', error);
        alert('Erro ao excluir. Verifique sua permissão ou conexão.');
      } finally {
        setIsDeleting(null);
      }
    }
  };

  const handleCardClick = (order: WorkOrder) => {
    if (order.photos && order.photos.length > 0) {
      setGalleryOrder(order);
      setGalleryIndex(0);
      setIsGalleryOpen(true);
    } else {
      setSelectedOrderDetail(order);
      setIsDetailOpen(true);
    }
  };

  const filteredOrders = orders.filter(o => {
    const matchesSearch = o.customerName.toLowerCase().includes(search.toLowerCase()) ||
                         o.vehicle.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === 'All' || o.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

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
      case 'Pending': return 'border-yellow-500 text-yellow-500 bg-yellow-500/10';
      case 'In Progress': return 'border-blue-500 text-blue-500 bg-blue-500/10';
      case 'Completed': return 'border-emerald-500 text-emerald-500 bg-emerald-500/10';
      case 'Paid': return 'border-indigo-500 text-indigo-500 bg-indigo-500/10';
      case 'Installments': return 'border-brand-primary text-brand-primary bg-brand-primary/10';
      case 'Cancelled': return 'border-red-500 text-red-500 bg-red-500/10';
      default: return 'border-white/20 text-white/40';
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 px-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight uppercase">ARQUIVOS <span className="text-brand-muted font-light tracking-normal">ORDEM DE SERVIÇO</span></h1>
          <p className="text-xs text-brand-primary uppercase tracking-[0.2em] font-semibold mt-1">
            Gestão de reparos e diagnósticos
          </p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="tech-button flex items-center justify-center gap-2 cursor-pointer"
        >
          <Plus size={18} />
          NOVO REGISTRO
        </button>
      </header>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-[2]">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-muted" size={18} />
          <input 
            type="text" 
            placeholder="Buscar por cliente ou veículo..." 
            className="tech-input pl-12 h-12"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="relative flex-1 sm:max-w-[200px]">
          <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-brand-muted pointer-events-none" size={18} />
          <select 
            className="tech-input h-12 appearance-none cursor-pointer pl-4 pr-10"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as WorkOrderStatus | 'All')}
          >
            <option value="All">TODOS STATUS</option>
            <option value="Pending">AGUARDANDO</option>
            <option value="In Progress">REALIZANDO</option>
            <option value="Completed">FINALIZADO</option>
            <option value="Paid">PAGO</option>
            <option value="Installments">PARCELADO</option>
            <option value="Cancelled">CANCELADO</option>
          </select>
        </div>
      </div>

      <div className="bento-item !p-0 overflow-hidden border-brand-border/50">
        {/* Mobile Cards View */}
        <div className="md:hidden divide-y divide-brand-border/30">
          {loading ? (
             [1, 2].map(i => <div key={i} className="p-6 h-32 animate-pulse bg-white/5" />)
          ) : filteredOrders.length === 0 ? (
             <div className="p-12 text-center text-brand-muted italic">Nenhuma OS encontrada.</div>
          ) : (
            filteredOrders.map(order => {
              const StatusIcon = getStatusIcon(order.status);
              return (
                <div 
                  key={order.id} 
                  className="p-4 space-y-4 cursor-pointer hover:bg-white/5 transition-colors"
                  onClick={() => handleCardClick(order)}
                >
                  <div className="flex items-center justify-between">
                     <span className={cn("status-badge !px-3 !py-1 flex items-center gap-1.5", getStatusColor(order.status))}>
                        <StatusIcon size={12} />
                        {getStatusLabel(order.status)}
                        {order.status === 'Installments' && order.installments && ` (${order.installments}x)`}
                     </span>
                     <div className="text-[10px] font-mono text-brand-muted font-bold">
                        {order.createdAt?.toDate ? format(order.createdAt.toDate(), 'dd/MM/yy', { locale: ptBR }) : '---'}
                     </div>
                  </div>
                  
                  <div className="flex gap-4">
                     {order.photos && order.photos.length > 0 ? (
                        <div 
                          className="w-16 h-16 rounded-xl overflow-hidden border border-brand-border shrink-0 bg-brand-bg cursor-pointer"
                        >
                           <img src={order.photos[0]} alt="Veículo" className="w-full h-full object-cover" />
                        </div>
                      ) : (
                        <div className="w-16 h-16 rounded-xl bg-slate-800 border border-brand-border flex items-center justify-center shrink-0 text-brand-muted/30">
                           <Camera size={20} />
                        </div>
                      )}
                      <div className="flex-1">
                         <div className="font-black text-brand-text uppercase tracking-tight text-sm leading-tight mb-1">{order.customerName}</div>
                         <div className="text-[10px] text-brand-primary font-bold uppercase tracking-widest">{order.vehicle}</div>
                         <div className="flex items-center gap-2 mt-1">
                           <div className="text-[10px] text-brand-muted font-medium uppercase opacity-60">{order.serviceType}</div>
                           {order.technician && (
                             <div className="text-[9px] bg-slate-700 text-brand-muted px-2 py-0.5 rounded font-bold uppercase">
                               Téc: {order.technician}
                             </div>
                           )}
                         </div>
                      </div>
                  </div>

                  <div className="bg-brand-bg/50 p-3 rounded-xl border border-brand-border/30">
                     <div className="text-[9px] text-brand-muted font-black uppercase tracking-widest mb-1">Total da OS</div>
                     <div className="text-sm text-brand-primary font-black tracking-tighter">{formatCurrency(order.totalCost)}</div>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                     <div className="flex items-center gap-1 text-emerald-400 font-black text-[10px] uppercase">
                        {order.photos && order.photos.length > 0 && (
                          <>
                            <ImageIcon size={12} />
                            {order.photos.length} FOTOS
                          </>
                        )}
                     </div>
                     <div className="flex gap-2">
                        <button 
                           type="button"
                           onClick={(e) => {
                             e.stopPropagation();
                             setSelectedOrderDetail(order);
                             setIsDetailOpen(true);
                           }}
                           className="w-10 h-10 flex items-center justify-center rounded-lg bg-brand-primary/10 text-brand-primary border border-brand-primary/20"
                         >
                          <Search size={18} />
                        </button>
                        {order.status !== 'Completed' && order.status !== 'Paid' && order.status !== 'Installments' && (
                          <button 
                            type="button"
                            disabled={isDeleting === order.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              updateStatus(order.id, 'Completed');
                            }}
                            className="w-10 h-10 flex items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-500 border border-emerald-500/20"
                          >
                            <CheckCircle2 size={18} />
                          </button>
                        )}
                        <button 
                           type="button"
                           disabled={isDeleting === order.id}
                           onClick={(e) => {
                             e.stopPropagation();
                             deleteOrder(order.id);
                           }}
                           className={cn(
                             "w-10 h-10 flex items-center justify-center rounded-lg border",
                             isDeleting === order.id 
                               ? "bg-rose-500/20 text-red-500 animate-pulse border-red-500/30" 
                               : "bg-rose-500/10 text-rose-500 border-rose-500/20"
                           )}
                        >
                           {isDeleting === order.id ? (
                             <Loader2 size={18} className="animate-spin" />
                           ) : (
                             <Trash2 size={18} />
                           )}
                        </button>
                     </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-brand-muted border-b border-brand-border bg-slate-800/30">
              <tr>
                <th className="px-6 py-4 text-[10px] uppercase tracking-widest font-bold">Status</th>
                <th className="px-6 py-4 text-[10px] uppercase tracking-widest font-bold">Cliente / Veículo</th>
                <th className="px-6 py-4 text-[10px] uppercase tracking-widest font-bold">Serviço / Responsável</th>
                <th className="px-6 py-4 text-[10px] uppercase tracking-widest font-bold">Resumo Técnico</th>
                <th className="px-6 py-4 text-[10px] uppercase tracking-widest font-bold">Valor Total</th>
                <th className="px-6 py-4 text-[10px] uppercase tracking-widest font-bold text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border/30">
              {loading ? (
                [1, 2, 3].map(i => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={6} className="px-6 py-8 h-10 bg-white/5 opacity-20"></td>
                  </tr>
                ))
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-brand-muted italic">
                    Nenhuma ordem de serviço encontrada.
                  </td>
                </tr>
              ) : filteredOrders.map(order => {
                const StatusIcon = getStatusIcon(order.status);
                return (
                  <tr 
                    key={order.id} 
                    className="hover:bg-slate-800/50 transition-colors group cursor-pointer"
                    onClick={() => handleCardClick(order)}
                  >
                    <td className="px-6 py-4">
                      <span className={cn("status-badge flex items-center gap-1.5 w-fit", getStatusColor(order.status))}>
                        <StatusIcon size={12} />
                        {getStatusLabel(order.status)}
                        {order.status === 'Installments' && order.installments && ` (${order.installments}x)`}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        {order.photos && order.photos.length > 0 ? (
                          <div 
                            className="w-10 h-10 rounded-lg overflow-hidden border border-brand-border shrink-0 bg-brand-bg cursor-pointer hover:scale-105 transition-transform"
                          >
                             <img src={order.photos[0]} alt="Veículo" className="w-full h-full object-cover" />
                          </div>
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-slate-800 border border-brand-border flex items-center justify-center shrink-0 text-brand-muted/30">
                             <Camera size={16} />
                          </div>
                        )}
                        <div>
                          <div className="font-bold text-brand-text tracking-tight uppercase leading-none mb-1">{order.customerName}</div>
                          <div className="text-[10px] text-brand-muted font-medium font-mono opacity-60 uppercase">{order.vehicle}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-xs font-bold text-brand-text uppercase tracking-tight">{order.serviceType}</div>
                      {order.technician && (
                        <div className="text-[9px] text-brand-muted font-bold uppercase mt-1">Téc: {order.technician}</div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                         <div className="text-[10px] text-brand-muted truncate max-w-[150px] font-medium">{order.issue}</div>
                         {order.photos && order.photos.length > 0 && (
                           <div className="flex items-center gap-1 text-emerald-400 font-bold text-[9px] uppercase tracking-tighter">
                             <ImageIcon size={10} />
                             {order.photos.length}
                           </div>
                         )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-xs font-black text-brand-primary tracking-tight">
                        {formatCurrency(order.totalCost || 0)}
                      </div>
                      {order.status === 'Installments' && order.installments && (
                        <div className="text-[9px] text-brand-muted font-bold uppercase">{order.installments}x de {formatCurrency((order.totalCost || 0) / order.installments)}</div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                             type="button"
                             onClick={(e) => {
                               e.stopPropagation();
                               setSelectedOrderDetail(order);
                               setIsDetailOpen(true);
                             }}
                             className="p-1.5 hover:text-brand-primary transition-colors"
                             title="Ver Detalhes"
                           >
                            <Search size={18} />
                          </button>
                        {order.status !== 'Completed' && order.status !== 'Paid' && (
                          <button 
                            type="button"
                            disabled={isDeleting === order.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              updateStatus(order.id, 'Completed');
                            }}
                            className="p-1.5 hover:text-emerald-400 transition-colors"
                            title="Concluir"
                          >
                            <CheckCircle2 size={18} />
                          </button>
                        )}
                        <button 
                          type="button"
                          disabled={isDeleting === order.id}
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteOrder(order.id);
                          }}
                          className={cn(
                            "p-1.5 transition-all text-brand-muted",
                            isDeleting === order.id ? "text-rose-500 animate-pulse" : "hover:text-rose-500"
                          )}
                          title="Excluir"
                        >
                          {isDeleting === order.id ? (
                            <Loader2 size={18} className="animate-spin" />
                          ) : (
                            <Trash2 size={18} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Gallery Modal */}
      <PhotoGallery 
        isOpen={isGalleryOpen}
        onClose={() => setIsGalleryOpen(false)}
        photos={galleryOrder?.photos || []}
        initialIndex={galleryIndex}
        title={galleryOrder?.customerName}
        subtitle={`${galleryOrder?.vehicle} - ${galleryOrder?.serviceType}`}
      />

      {/* Create Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-brand-bg/90 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bento-item w-full max-w-xl p-8 relative z-10 border-brand-border bg-brand-surface shadow-2xl overflow-y-auto max-h-[90vh] scrollbar-hide"
            >
              <h2 className="text-xl font-bold text-brand-primary mb-8 tracking-tight flex items-center gap-3 uppercase">
                <Wrench size={24} />
                NOVA REGISTRO DE MANUTENÇÃO
              </h2>
              
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-brand-muted uppercase tracking-[0.2em] pl-1">Cliente</label>
                    <input 
                      required
                      type="text" 
                      className="tech-input focus:bg-brand-bg/80" 
                      value={formData.customerName}
                      onChange={e => setFormData({...formData, customerName: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-brand-muted uppercase tracking-[0.2em] pl-1">Veículo / Placa</label>
                    <input 
                      required
                      type="text" 
                      className="tech-input focus:bg-brand-bg/80" 
                      value={formData.vehicle}
                      onChange={e => setFormData({...formData, vehicle: e.target.value})}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-brand-muted uppercase tracking-[0.2em] pl-1">Categoria de Serviço</label>
                    <select 
                      className="tech-input appearance-none cursor-pointer focus:bg-brand-bg/80"
                      value={formData.serviceType}
                      onChange={e => setFormData({...formData, serviceType: e.target.value as ServiceType})}
                    >
                      <option value="Diagnosis">Diagnóstico Eletrônico Avançado</option>
                      <option value="Repair">Reparo de Módulos (ECU)</option>
                      <option value="Maintenance">Manutenção Preventiva</option>
                      <option value="Software">Atualização e Codificação</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-brand-muted uppercase tracking-[0.2em] pl-1">Responsável Técnico</label>
                    <input 
                      type="text" 
                      placeholder="Nome do Técnico"
                      className="tech-input focus:bg-brand-bg/80" 
                      value={formData.technician}
                      onChange={e => setFormData({...formData, technician: e.target.value})}
                    />
                  </div>
                </div>

                {/* Financial Fields */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-brand-bg/30 rounded-2xl border border-brand-border/30">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-brand-muted uppercase tracking-[0.2em] pl-1">Vlr. Produtos</label>
                    <div className="relative">
                      <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-muted" size={14} />
                      <input 
                        type="number" 
                        step="0.01"
                        className="tech-input pl-10" 
                        value={formData.productValue || ''}
                        onChange={e => setFormData({...formData, productValue: Number(e.target.value)})}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-brand-muted uppercase tracking-[0.2em] pl-1">Vlr. Serviço</label>
                    <div className="relative">
                      <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-muted" size={14} />
                      <input 
                        type="number" 
                        step="0.01"
                        className="tech-input pl-10" 
                        value={formData.serviceValue || ''}
                        onChange={e => setFormData({...formData, serviceValue: Number(e.target.value)})}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-brand-primary uppercase tracking-[0.2em] pl-1">Total OS</label>
                    <div className="h-10 bg-brand-primary/10 rounded-xl border border-brand-primary/20 flex items-center px-4 font-black text-brand-primary text-sm">
                      {formatCurrency(formData.totalCost)}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-brand-muted uppercase tracking-[0.2em] pl-1">Relato Técnico / Problema</label>
                  <textarea 
                    rows={3}
                    className="tech-input resize-none focus:bg-brand-bg/80"
                    value={formData.issue}
                    onChange={e => setFormData({...formData, issue: e.target.value})}
                  />
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between pl-1">
                    <label className="text-[10px] font-bold text-brand-muted uppercase tracking-[0.2em] flex items-center gap-2">
                      <Camera size={12} className="text-brand-primary" />
                      Registro Fotográfico ({formData.photos.length}/3)
                    </label>
                    
                    {formData.photos.length < 3 && (
                      <button 
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-[9px] font-black text-brand-primary uppercase tracking-widest hover:underline transition-all cursor-pointer"
                      >
                        Capturar Foto
                      </button>
                    )}
                  </div>

                  <input 
                    type="file" 
                    ref={fileInputRef}
                    className="hidden"
                    accept="image/*"
                    capture="environment"
                    multiple
                    onChange={handleCapture}
                  />

                  <div className="grid grid-cols-3 gap-3">
                    {formData.photos.map((photo, idx) => (
                      <div key={`photo-preview-${idx}`} className="relative aspect-square rounded-xl overflow-hidden border border-brand-border bg-brand-bg group">
                        <img 
                          src={photo} 
                          alt={`Registro ${idx + 1}`} 
                          className="w-full h-full object-cover"
                        />
                        <button 
                          type="button"
                          onClick={() => removePhoto(idx)}
                          className="absolute top-1 right-1 w-6 h-6 bg-rose-500 text-white rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                    
                    {formData.photos.length < 3 && (
                      <button 
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="aspect-square rounded-xl border border-dashed border-brand-border flex flex-col items-center justify-center gap-2 text-brand-muted hover:border-brand-primary hover:text-brand-primary transition-all bg-brand-bg/30 cursor-pointer"
                      >
                        <Camera size={20} />
                        <span className="text-[8px] font-bold uppercase tracking-widest">Adicionar</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex gap-4 pt-6 pb-2">
                  <button 
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="flex-1 px-6 py-4 rounded-xl border border-brand-border text-brand-muted font-bold text-xs hover:bg-white/5 transition-all uppercase tracking-widest cursor-pointer"
                  >
                    Voltar
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 tech-button py-4 text-xs tracking-[0.2em] uppercase font-black cursor-pointer"
                  >
                    Confirmar OS
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Detail Modal */}
      <WorkOrderDetail 
        isOpen={isDetailOpen}
        order={selectedOrderDetail}
        onClose={() => {
          setIsDetailOpen(false);
          setSelectedOrderDetail(null);
        }}
      />
    </div>
  );
}
