import React, { useState, useEffect } from 'react';
import { 
  Users, 
  UserPlus, 
  Mail, 
  Phone, 
  MapPin, 
  FileText, 
  Trash2, 
  Edit3, 
  Search as SearchIcon,
  X,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { customerService } from '../../services/customerService';
import { Customer } from '../../types';
import { cn } from '../../lib/utils';

export const CustomerManager = () => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    document: '',
    notes: ''
  });

  useEffect(() => {
    loadCustomers();
  }, []);

  useEffect(() => {
    if (editingCustomer) {
      setFormData({
        name: editingCustomer.name,
        email: editingCustomer.email || '',
        phone: editingCustomer.phone || '',
        address: editingCustomer.address || '',
        document: editingCustomer.document || '',
        notes: editingCustomer.notes || ''
      });
    } else {
      setFormData({
        name: '',
        email: '',
        phone: '',
        address: '',
        document: '',
        notes: ''
      });
    }
  }, [editingCustomer]);

  const [isDeleting, setIsDeleting] = useState<string | null>(null);

  const loadCustomers = async () => {
    setLoading(true);
    try {
      const data = await customerService.list();
      setCustomers(data);
    } catch (error) {
      console.error('Erro ao listar clientes:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (editingCustomer) {
        await customerService.update(editingCustomer.id, formData);
      } else {
        await customerService.create(formData);
      }
      setIsModalOpen(false);
      setEditingCustomer(null);
      await loadCustomers();
    } catch (error) {
      console.error('Erro ao salvar cliente:', error);
      alert('Erro ao salvar cadastro.');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string, shouldCloseModal = false) => {
    if (window.confirm('Deseja realmente excluir este cadastro? Esta ação é definitiva.')) {
      setIsDeleting(id);
      try {
        await customerService.delete(id);
        setCustomers(prev => prev.filter(c => c.id !== id));
        if (shouldCloseModal) {
          setIsModalOpen(false);
          setEditingCustomer(null);
        }
      } catch (error) {
        console.error('Erro ao deletar cliente:', error);
        alert('Erro ao excluir registro. Verifique sua permissões ou conexão.');
      } finally {
        setIsDeleting(null);
      }
    }
  };

  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.phone?.includes(searchTerm) ||
    c.document?.includes(searchTerm)
  );

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 px-2">
        <div>
          <h1 className="text-2xl md:text-3xl font-black uppercase tracking-tighter text-brand-text flex items-center gap-3">
            <span className="p-2 bg-brand-primary text-brand-bg rounded-xl shadow-lg shadow-brand-primary/20">
              <Users size={20} className="md:w-6 md:h-6" />
            </span>
            Gestão de Clientes
          </h1>
          <p className="text-[10px] md:text-xs text-brand-muted uppercase font-black tracking-widest mt-1 opacity-60">
            Base de dados completa de clientes da oficina
          </p>
        </div>
        
        <button 
          onClick={() => {
            setEditingCustomer(null);
            setIsModalOpen(true);
          }}
          className="flex items-center gap-2 bg-brand-primary hover:bg-brand-primary/90 text-brand-bg px-6 py-3 rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-xl shadow-brand-primary/20 hover:scale-[1.02] active:scale-95"
        >
          <UserPlus size={18} />
          Cadastrar Cliente
        </button>
      </header>

      {/* Search and Filters */}
      <div className="bg-slate-900/40 p-3 rounded-3xl border border-brand-border flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-muted" size={18} />
          <input 
            type="text" 
            placeholder="PROCURAR POR NOME, EMAIL, TELEFONE OU CPF/CNPJ..."
            className="w-full bg-brand-bg/50 border border-brand-border rounded-2xl py-3 pl-12 pr-4 text-xs font-bold tracking-widest text-brand-text focus:border-brand-primary outline-none transition-all"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2 px-4 bg-brand-bg/50 rounded-2xl border border-brand-border">
          <span className="text-[10px] font-black uppercase text-brand-muted tracking-widest">Total:</span>
          <span className="text-lg font-black text-brand-primary">{customers.length}</span>
        </div>
      </div>

      {/* Customer Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full py-20 flex flex-col items-center justify-center opacity-50">
            <Loader2 size={40} className="animate-spin text-brand-primary mb-4" />
            <p className="font-black uppercase tracking-widest text-xs">Acessando Banco de Dados...</p>
          </div>
        ) : filteredCustomers.length === 0 ? (
          <div className="col-span-full py-20 text-center bg-slate-900/40 rounded-[40px] border border-brand-border border-dashed">
            <Users size={40} className="mx-auto text-brand-muted mb-4 opacity-20" />
            <p className="text-sm font-bold text-brand-muted">Nenhum cliente encontrado.</p>
          </div>
        ) : (
          filteredCustomers.map(customer => (
            <motion.div 
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              key={customer.id}
              className="bg-slate-900/40 p-6 rounded-[32px] border border-brand-border hover:border-brand-primary/40 transition-all group flex flex-col h-full shadow-lg hover:shadow-brand-primary/5"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-brand-bg rounded-2xl flex items-center justify-center border border-brand-border group-hover:border-brand-primary/30 transition-colors shadow-inner">
                    <Users size={24} className="text-brand-primary" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-black text-brand-text uppercase leading-tight tracking-tight truncate">{customer.name}</h3>
                    <p className="text-[10px] font-bold text-brand-muted uppercase tracking-widest mt-0.5">Cliente #{customer.id.slice(-6)}</p>
                  </div>
                </div>
                  <div className="flex items-center gap-1">
                    <button 
                      type="button"
                      disabled={isDeleting === customer.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        setEditingCustomer(customer);
                        setIsModalOpen(true);
                      }}
                      className="p-2.5 hover:bg-white/5 text-brand-muted hover:text-brand-primary rounded-xl transition-all active:scale-90"
                      title="Editar"
                    >
                      <Edit3 size={18} />
                    </button>
                    <button 
                      type="button"
                      disabled={isDeleting === customer.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        e.preventDefault();
                        handleDelete(customer.id);
                      }}
                      className={cn(
                        "w-12 h-12 flex items-center justify-center rounded-2xl transition-all active:scale-90",
                        isDeleting === customer.id 
                          ? "bg-red-500/20 text-red-500 animate-pulse border border-red-500/30" 
                          : "hover:bg-red-500/10 text-brand-muted hover:text-red-500 border border-transparent"
                      )}
                      title="Excluir"
                    >
                      {isDeleting === customer.id ? (
                        <Loader2 size={20} className="animate-spin" />
                      ) : (
                        <Trash2 size={20} />
                      )}
                    </button>
                  </div>
              </div>

              <div className="space-y-3 flex-1">
                {customer.phone && (
                  <div className="flex items-center gap-3 text-[11px] text-brand-text/80 font-bold uppercase">
                    <Phone size={14} className="text-brand-primary" />
                    {customer.phone}
                  </div>
                )}
                {customer.email && (
                  <div className="flex items-center gap-3 text-[11px] text-brand-text/80 font-bold lowercase truncate">
                    <Mail size={14} className="text-brand-primary" />
                    {customer.email}
                  </div>
                )}
                {customer.document && (
                  <div className="flex items-center gap-3 text-[11px] text-brand-text/80 font-bold uppercase">
                    <FileText size={14} className="text-brand-primary" />
                    {customer.document}
                  </div>
                )}
                {customer.address && (
                  <div className="flex items-start gap-3 text-[10px] text-brand-muted font-medium uppercase leading-relaxed">
                    <MapPin size={14} className="text-brand-primary shrink-0 mt-0.5" />
                    <span className="truncate-2-lines">{customer.address}</span>
                  </div>
                )}
              </div>

              {customer.notes && (
                <div className="mt-6 pt-4 border-t border-brand-border/30">
                  <p className="text-[9px] font-black text-brand-muted uppercase tracking-widest mb-1 opacity-50">Observações Internas</p>
                  <p className="text-[10px] text-brand-text/60 italic leading-relaxed truncate-2-lines">"{customer.notes}"</p>
                </div>
              )}
            </motion.div>
          ))
        )}
      </div>

      {/* Register/Edit Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setIsModalOpen(false);
                setEditingCustomer(null);
              }}
              className="absolute inset-0 bg-brand-bg/90 backdrop-blur-md"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-2xl bg-brand-bg border border-brand-border p-6 md:p-10 rounded-[32px] md:rounded-[40px] shadow-2xl max-h-[90vh] overflow-y-auto scrollbar-hide"
            >
              <div className="flex items-center justify-between mb-6 md:mb-10">
                <div>
                  <h2 className="text-xl md:text-2xl font-black text-brand-text uppercase tracking-tighter">
                    {editingCustomer ? 'Editar Cadastro' : 'Novo Cliente'}
                  </h2>
                  <p className="text-[9px] md:text-[10px] text-brand-muted font-bold uppercase tracking-widest">
                    {editingCustomer ? 'Atualizar dados do cliente' : 'Incluir novo registro no banco'}
                  </p>
                </div>
                <button onClick={() => {
                  setIsModalOpen(false);
                  setEditingCustomer(null);
                }} className="p-3 hover:bg-white/5 rounded-2xl text-brand-muted transition-colors">
                  <X size={24} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2 col-span-2">
                    <label className="text-[10px] font-black text-brand-muted uppercase tracking-widest pl-1">Nome Completo / Razão Social</label>
                    <div className="relative">
                      <Users className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-primary" size={18} />
                      <input 
                        required
                        type="text" 
                        placeholder="NOME DO CLIENTE"
                        className="tech-input pl-12 focus:bg-brand-bg/80"
                        value={formData.name}
                        onChange={e => setFormData({...formData, name: e.target.value})}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-brand-muted uppercase tracking-widest pl-1">Email</label>
                    <div className="relative">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-primary" size={18} />
                      <input 
                        type="email" 
                        placeholder="EX@CLIENTE.COM"
                        className="tech-input pl-12 focus:bg-brand-bg/80"
                        value={formData.email}
                        onChange={e => setFormData({...formData, email: e.target.value})}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-brand-muted uppercase tracking-widest pl-1">Telefone / WhatsApp</label>
                    <div className="relative">
                      <Phone className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-primary" size={18} />
                      <input 
                        type="text" 
                        placeholder="(00) 00000-0000"
                        className="tech-input pl-12 focus:bg-brand-bg/80"
                        value={formData.phone}
                        onChange={e => setFormData({...formData, phone: e.target.value})}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-brand-muted uppercase tracking-widest pl-1">Documento (CPF/CNPJ)</label>
                    <div className="relative">
                      <FileText className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-primary" size={18} />
                      <input 
                        type="text" 
                        placeholder="000.000.000-00"
                        className="tech-input pl-12 focus:bg-brand-bg/80"
                        value={formData.document}
                        onChange={e => setFormData({...formData, document: e.target.value})}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-brand-muted uppercase tracking-widest pl-1">Endereço Completo</label>
                    <div className="relative">
                      <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-primary" size={18} />
                      <input 
                        type="text" 
                        placeholder="RUA, NÚMERO, BAIRRO..."
                        className="tech-input pl-12 focus:bg-brand-bg/80"
                        value={formData.address}
                        onChange={e => setFormData({...formData, address: e.target.value})}
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-brand-muted uppercase tracking-widest pl-1">Observações / Histórico</label>
                  <textarea 
                    rows={4}
                    placeholder="INFORMAÇÕES ADICIONAIS SOBRE O CLIENTE..."
                    className="tech-input focus:bg-brand-bg/80 min-h-[120px] py-4"
                    value={formData.notes}
                    onChange={e => setFormData({...formData, notes: e.target.value})}
                  />
                </div>

                <div className="pt-6 flex flex-col md:flex-row gap-4">
                  {editingCustomer && (
                    <button 
                      type="button"
                      disabled={isDeleting === editingCustomer.id}
                      onClick={() => handleDelete(editingCustomer.id, true)}
                      className="flex-1 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 py-4 rounded-2xl font-black text-xs uppercase tracking-[0.2em] transition-all flex items-center justify-center gap-2 active:scale-95"
                    >
                      {isDeleting === editingCustomer.id ? (
                        <Loader2 size={16} className="animate-spin" />
                      ) : (
                        <Trash2 size={16} />
                      )}
                      Excluir Registro
                    </button>
                  )}
                  <button 
                    type="button"
                    onClick={() => {
                      setIsModalOpen(false);
                      setEditingCustomer(null);
                    }}
                    className={cn(
                      "bg-slate-800 hover:bg-slate-700 text-brand-text py-4 rounded-2xl font-black text-xs uppercase tracking-[0.2em] transition-all",
                      editingCustomer ? "flex-1" : "flex-1"
                    )}
                  >
                    Cancelar
                  </button>
                  <button 
                    type="submit"
                    className="flex-[2] bg-brand-primary hover:bg-brand-primary/90 text-brand-bg py-4 rounded-2xl font-black text-xs uppercase tracking-[0.2em] transition-all shadow-xl shadow-brand-primary/20 active:scale-95"
                  >
                    {editingCustomer ? 'Salvar Alterações' : 'Confirmar Cadastro'}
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
