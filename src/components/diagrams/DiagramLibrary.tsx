import React, { useState, useEffect } from 'react';
import { 
  Folder, 
  FileText, 
  Search, 
  Grid, 
  List, 
  Download,
  ExternalLink,
  Info,
  Layers,
  Cpu,
  Plus,
  Upload,
  X,
  FileUp,
  Tag,
  Sparkles,
  Wand2,
  ImagePlus,
  Loader2,
  FileCode,
  Printer,
  MessageCircle,
  Cloud,
  ChevronLeft as ChevronLeftIcon
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { diagramService } from '../../services/diagramService';
import { geminiService } from '../../services/geminiService';
import { googleDriveService } from '../../services/googleDriveService';
import { Diagram, Category } from '../../types';
import { cn } from '../../lib/utils';

const BRAND_LOGOS: Record<string, string> = {
  'Volkswagen': 'https://logo.clearbit.com/volkswagen.com',
  'Fiat': 'https://logo.clearbit.com/fiat.com',
  'Chevrolet': 'https://logo.clearbit.com/chevrolet.com',
  'Ford': 'https://logo.clearbit.com/ford.com',
  'Toyota': 'https://logo.clearbit.com/toyota.com',
  'Honda': 'https://logo.clearbit.com/honda.com',
  'Hyundai': 'https://logo.clearbit.com/hyundai.com',
  'Renault': 'https://logo.clearbit.com/renault.com',
  'Peugeot': 'https://logo.clearbit.com/peugeot.com',
  'Citroên': 'https://logo.clearbit.com/citroen.com',
  'Citroen': 'https://logo.clearbit.com/citroen.com',
  'Nissan': 'https://logo.clearbit.com/nissan-global.com',
  'Mitsubishi': 'https://logo.clearbit.com/mitsubishi-motors.com',
  'Jeep': 'https://logo.clearbit.com/jeep.com',
  'Chery': 'https://logo.clearbit.com/cheryinternational.com',
  'BMW': 'https://logo.clearbit.com/bmw.com',
  'Mercedes-Benz': 'https://logo.clearbit.com/mercedes-benz.com',
  'Audi': 'https://logo.clearbit.com/audi.com',
};

const getBrandLogo = (brand: string) => {
  const normalized = brand.trim();
  return BRAND_LOGOS[normalized] || `https://logo.clearbit.com/${normalized.toLowerCase().replace(/\s+/g, '')}.com`;
};

interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  thumbnailLink?: string;
  webViewLink: string;
}

export default function DiagramLibrary() {
  const [diagrams, setDiagrams] = useState<Diagram[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedBrand, setSelectedBrand] = useState<string | null>(null);
  const [selectedModel, setSelectedModel] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [selectedDiagramForView, setSelectedDiagramForView] = useState<Diagram | null>(null);
  const [aiLoading, setAiLoading] = useState<Record<string, boolean>>({});
  
  // Google Drive state
  const [importMode, setImportMode] = useState<'upload' | 'drive'>('upload');
  const [driveFiles, setDriveFiles] = useState<DriveFile[]>([]);
  const [driveLoading, setDriveLoading] = useState(false);
  const [driveHistory, setDriveHistory] = useState<{id: string, name: string}[]>([{id: 'root', name: 'Drive'}]);
  const [driveSearch, setDriveSearch] = useState('');
  const [isUploadingToDrive, setIsUploadingToDrive] = useState(false);

  // Form state for new diagram
  const [formData, setFormData] = useState({
    title: '',
    category: '',
    brand: '',
    model: '',
    fileUrl: '',
    thumbnail: '',
    tags: [] as string[]
  });
  const [tempTag, setTempTag] = useState('');

  useEffect(() => {
    async function loadData() {
      // First try to add mock data if empty
      await diagramService.addMockData();
      
      const [d, c] = await Promise.all([
        diagramService.list(),
        diagramService.listCategories()
      ]);
      setDiagrams(d);
      setCategories(c);
      setLoading(false);
    }
    loadData();
  }, []);

  const filteredDiagrams = diagrams.filter(d => {
    const searchLower = search.toLowerCase();
    const matchesSearch = 
      d.title.toLowerCase().includes(searchLower) || 
      d.brand.toLowerCase().includes(searchLower) ||
      d.model.toLowerCase().includes(searchLower) ||
      (d.tags && d.tags.some(tag => tag.toLowerCase().includes(searchLower)));
    
    const matchesCategory = selectedCategory ? d.category === selectedCategory : true;
    const matchesBrand = selectedBrand ? d.brand === selectedBrand : true;
    const matchesModel = selectedModel ? d.model === selectedModel : true;

    return matchesSearch && matchesCategory && matchesBrand && matchesModel;
  });

  const brands: string[] = (Array.from(new Set(diagrams.map(d => d.brand))) as string[]).sort();
  const modelsForBrand: string[] = selectedBrand 
    ? (Array.from(new Set(diagrams.filter(d => d.brand === selectedBrand).map(d => d.model))) as string[]).sort()
    : [];

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, field: 'fileUrl' | 'thumbnail') => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 750 * 1024 && field === 'fileUrl') {
      const confirmUpload = confirm('Arquivo grande para o banco de dados. Deseja realizar o upload diretamente no Google Drive para manter a organização?');
      if (confirmUpload) {
        if (!googleDriveService.getAccessToken()) {
          alert('Por favor, conecte o Google Drive primeiro.');
          setImportMode('drive');
          return;
        }
        await handleUploadToDrive(file);
        return;
      }
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setFormData(prev => ({ ...prev, [field]: reader.result as string }));
    };
    reader.readAsDataURL(file);
  };

  const handleUploadToDrive = async (file: File) => {
    if (!formData.brand || !formData.model) {
      alert('Preencha Marca e Modelo primeiro para organizar a pasta.');
      return;
    }

    try {
      setIsUploadingToDrive(true);
      
      // 1. Ensure App Folder exists
      const rootFiles = await googleDriveService.listFiles('root');
      let appFolder = rootFiles.find((f: DriveFile) => f.name === 'LUZ_TECH_DIAGNÓSTICO' && f.mimeType === 'application/vnd.google-apps.folder');
      if (!appFolder) {
        appFolder = await googleDriveService.createFolder('LUZ_TECH_DIAGNÓSTICO');
      }

      // 2. Ensure Brand Folder exists
      const appFiles = await googleDriveService.listFiles(appFolder.id);
      let brandFolder = appFiles.find((f: DriveFile) => f.name === formData.brand.toUpperCase() && f.mimeType === 'application/vnd.google-apps.folder');
      if (!brandFolder) {
        brandFolder = await googleDriveService.createFolder(formData.brand.toUpperCase(), appFolder.id);
      }

      // 3. Ensure Model Folder exists
      const brandFiles = await googleDriveService.listFiles(brandFolder.id);
      let modelFolder = brandFiles.find((f: DriveFile) => f.name === formData.model.toUpperCase() && f.mimeType === 'application/vnd.google-apps.folder');
      if (!modelFolder) {
        modelFolder = await googleDriveService.createFolder(formData.model.toUpperCase(), brandFolder.id);
      }

      // 4. Upload File
      const result = await googleDriveService.uploadFile(file, modelFolder.id);
      setFormData(prev => ({
        ...prev,
        fileUrl: result.webViewLink,
        thumbnail: result.thumbnailLink || prev.thumbnail,
        title: prev.title || result.name.replace(/\.[^/.]+$/, "")
      }));

      alert(`Arquivo "${file.name}" organizado na pasta ${formData.brand}/${formData.model} do Google Drive.`);
    } catch (error) {
      console.error('Drive Upload Error:', error);
      alert('Erro ao realizar upload para o Drive.');
    } finally {
      setIsUploadingToDrive(false);
    }
  };

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.fileUrl) {
      alert('Por favor, selecione um arquivo ou forneça uma URL.');
      return;
    }
    
    await diagramService.create(formData);
    const updated = await diagramService.list();
    setDiagrams(updated);
    setIsImportModalOpen(false);
    setFormData({ title: '', category: '', brand: '', model: '', fileUrl: '', thumbnail: '', tags: [] });
  };

  const handleGenerateAIThumbnail = async () => {
    if (!formData.brand || !formData.model) {
      alert('Por favor, preencha Marca e Modelo primeiro.');
      return;
    }
    setAiLoading(prev => ({ ...prev, thumbnail: true }));
    const result = await geminiService.generateTechnicalThumbnail(formData.brand, formData.model, formData.category);
    if (result) {
      setFormData(prev => ({ ...prev, thumbnail: result }));
    }
    setAiLoading(prev => ({ ...prev, thumbnail: false }));
  };

  const handleRefineThumbnail = async (diagram: Diagram) => {
    if (!diagram.id) return;
    
    setAiLoading(prev => ({ ...prev, [diagram.id as string]: true }));
    const result = await geminiService.generateTechnicalThumbnail(diagram.brand, diagram.model, diagram.category);
    
    if (result) {
      await diagramService.update(diagram.id, { thumbnail: result });
      const updated = await diagramService.list();
      setDiagrams(updated);
    }
    setAiLoading(prev => ({ ...prev, [diagram.id as string]: false }));
  };
  
  const exportToHtml = (diagram: Diagram) => {
    const htmlContent = `
<!DOCTYPE html>
<html lang="pt-br">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Relatório Técnico: ${diagram.title}</title>
    <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background: #0D1117; color: #E6EDF3; padding: 40px; margin: 0; }
        .card { max-width: 900px; margin: 0 auto; background: #161B22; border: 1px solid #30363D; border-radius: 12px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.5); }
        .header { padding: 30px; background: #21262D; border-bottom: 1px solid #30363D; border-left: 5px solid #00F0FF; }
        .badge { display: inline-block; padding: 4px 12px; background: #00F0FF; color: #0D1117; border-radius: 20px; font-weight: bold; font-size: 11px; text-transform: uppercase; margin-bottom: 12px; }
        h1 { margin: 0; font-size: 26px; color: #E6EDF3; text-transform: uppercase; letter-spacing: -0.5px; line-height: 1.1; }
        .meta { margin-top: 25px; display: grid; grid-template-cols: 1fr 1fr; gap: 20px; }
        .meta-item { background: rgba(255,255,255,0.03); padding: 18px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.05); }
        .meta-label { font-size: 10px; color: #8B949E; text-transform: uppercase; font-weight: 800; tracking: 0.1em; margin-bottom: 6px; }
        .meta-value { font-weight: bold; font-size: 16px; color: #00F0FF; }
        .content { padding: 30px; text-align: center; }
        .diagram-view { max-width: 100%; border-radius: 6px; box-shadow: 0 5px 25px rgba(0,0,0,0.4); border: 1px solid #30363D; }
        .tags { margin-top: 25px; display: flex; gap: 8px; flex-wrap: wrap; justify-content: center; }
        .tag { background: #0D1117; color: #8B949E; padding: 6px 12px; border-radius: 8px; font-size: 10px; font-weight: bold; border: 1px solid #30363D; }
        .footer { padding: 25px; text-align: center; border-top: 1px solid #30363D; font-size: 11px; color: #8B949E; text-transform: uppercase; tracking: 0.2em; font-weight: bold; }
    </style>
</head>
<body>
    <div class="card">
        <div class="header">
            <span class="badge">${diagram.category}</span>
            <h1>${diagram.title}</h1>
            <div class="meta">
                <div class="meta-item">
                    <div class="meta-label">Sistema / Diagnóstico</div>
                    <div class="meta-value">${diagram.brand} ${diagram.model}</div>
                </div>
                <div class="meta-item">
                    <div class="meta-label">Data de Referência</div>
                    <div class="meta-value">${new Date().toLocaleDateString('pt-BR')}</div>
                </div>
            </div>
        </div>
        <div class="content">
            ${diagram.fileUrl.endsWith('.pdf') 
              ? `<div style="padding: 60px 20px; background: #0D1117; border: 2px dashed #30363D; border-radius: 16px; margin-bottom: 20px;">
                   <div style="font-size: 40px; margin-bottom: 15px;">📄</div>
                   <p style="margin-bottom: 20px; color: #8B949E;">Este conteúdo é um documento PDF e não pode ser embutido diretamente neste relatório estático.</p>
                   <a href="${diagram.fileUrl}" target="_blank" style="display: inline-block; padding: 12px 24px; background: #00F0FF; color: #0D1117; font-weight: bold; text-decoration: none; border-radius: 8px; font-size: 12px;">ACESSAR DOCUMENTO ORIGINAL</a>
                 </div>`
              : `<img src="${diagram.fileUrl}" class="diagram-view" alt="${diagram.title}">`
            }
            <div class="tags">
                ${diagram.tags?.map(t => `<span class="tag">#${t}</span>`).join('')}
            </div>
        </div>
        <div class="footer">
            SISTEMA DE GERENCIAMENTO TÉCNICO - RICARDO LUZ DIAGNOSTICS
        </div>
    </div>
</body>
</html>
    `;

    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Report_${diagram.brand}_${diagram.model}_${diagram.title.replace(/\s+/g, '_')}.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const shareToWhatsApp = (diagram: Diagram) => {
    const text = `🛠️ *Dica Técnica: ${diagram.brand} ${diagram.model}*\n📌 *Assunto:* ${diagram.title}\n📂 *Categoria:* ${diagram.category}\n\nConfira o diagrama completo via Ricardo Luz Diagnostics.`;
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDeleteDiagram = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (confirm('Tem certeza que deseja excluir este diagrama?')) {
      try {
        await diagramService.delete(id);
        const updated = await diagramService.list();
        setDiagrams(updated);
      } catch (error) {
        console.error('Erro ao deletar diagrama:', error);
        alert('Erro ao excluir diagrama.');
      }
    }
  };
  const handleImproveMetadata = async () => {
    if (!formData.title) {
      alert('Por favor, preencha o Título primeiro.');
      return;
    }
    setAiLoading(prev => ({ ...prev, metadata: true }));
    const [tags, betterUrl] = await Promise.all([
      geminiService.suggestTags(formData.title, formData.brand, formData.model, formData.category),
      geminiService.suggestBetterThumbnailUrl(formData.brand, formData.model, formData.category)
    ]);
    
    setFormData(prev => ({ 
      ...prev, 
      tags: [...new Set([...prev.tags, ...tags])],
      thumbnail: betterUrl && betterUrl !== 'NULL' ? betterUrl : prev.thumbnail
    }));
    setAiLoading(prev => ({ ...prev, metadata: false }));
  };

  const handleConnectDrive = async () => {
    try {
      setDriveLoading(true);
      await googleDriveService.connect();
      await loadDriveFiles('root');
    } catch {
      alert('Erro ao conectar ao Google Drive.');
    } finally {
      setDriveLoading(false);
    }
  };

  const loadDriveFiles = async (folderId: string) => {
    try {
      setDriveLoading(true);
      const files = await googleDriveService.listFiles(folderId);
      setDriveFiles(files);
    } catch (error) {
      if (error instanceof Error && error.message.includes('Session expired')) {
        setDriveFiles([]);
      } else {
        alert(error instanceof Error ? error.message : 'Erro ao listar arquivos');
      }
    } finally {
      setDriveLoading(false);
    }
  };

  const handleDriveFolderClick = (folder: {id: string, name: string}) => {
    setDriveHistory(prev => [...prev, folder]);
    loadDriveFiles(folder.id);
  };

  const handleDriveBack = () => {
    if (driveHistory.length <= 1) return;
    const newHistory = [...driveHistory];
    newHistory.pop();
    const lastFolder = newHistory[newHistory.length - 1];
    setDriveHistory(newHistory);
    loadDriveFiles(lastFolder.id);
  };

  const handleDriveSearch = async () => {
    if (!driveSearch.trim()) {
      loadDriveFiles(driveHistory[driveHistory.length - 1].id);
      return;
    }

    try {
      setDriveLoading(true);
      const files = await googleDriveService.searchFiles(driveSearch);
      setDriveFiles(files);
    } catch (error) {
      alert(error instanceof Error ? error.message : 'Erro na busca do Drive');
    } finally {
      setDriveLoading(false);
    }
  };

  const selectDriveFile = (file: DriveFile) => {
    setFormData(prev => ({
      ...prev,
      title: prev.title || file.name.replace(/\.[^/.]+$/, ""),
      fileUrl: file.webViewLink,
      thumbnail: file.thumbnailLink || prev.thumbnail
    }));
    setImportMode('upload');
    // Provide a small visual feedback that file is selected
    alert(`Arquivo "${file.name}" selecionado do Drive.`);
  };

  const openImportModal = () => {
    setFormData({
      title: '',
      category: selectedCategory || '',
      brand: selectedBrand || '',
      model: selectedModel || '',
      fileUrl: '',
      thumbnail: '',
      tags: [] as string[]
    });
    setIsImportModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 px-2">
        <div>
          <h1 className="text-2xl font-bold tracking-tight uppercase">BIBLIOTECA <span className="text-brand-muted font-light tracking-normal">TÉCNICA</span></h1>
          <p className="text-xs text-brand-primary uppercase tracking-[0.2em] font-semibold mt-1">
            Diagramas, esquemas e pinagens eletrônicas
          </p>
        </div>
        <div className="flex items-center gap-4">
          <button 
             onClick={openImportModal}
             className="hidden md:flex items-center gap-2 px-4 py-2 bg-brand-primary text-brand-bg rounded-xl font-black text-[10px] uppercase tracking-widest hover:scale-105 transition-all shadow-lg shadow-brand-primary/20"
          >
            <Upload size={14} />
            Importar Arquivo
          </button>
          <div className="flex bg-slate-800/50 border border-brand-border rounded-xl p-1">
            <button 
              onClick={() => setViewMode('grid')}
              className={cn("p-2 transition-all rounded-lg", viewMode === 'grid' ? "bg-brand-primary text-brand-bg shadow-lg shadow-brand-primary/10" : "text-brand-muted hover:text-brand-text")}
            >
              <Grid size={16} />
            </button>
            <button 
              onClick={() => setViewMode('list')}
              className={cn("p-2 transition-all rounded-lg", viewMode === 'list' ? "bg-brand-primary text-brand-bg shadow-lg shadow-brand-primary/10" : "text-brand-muted hover:text-brand-text")}
            >
              <List size={16} />
            </button>
          </div>
        </div>
      </header>

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Categories Sidebar/Folder List */}
        <div className="w-full lg:w-64 space-y-4">
          <div className="bento-item p-4">
            <div className="flex items-center justify-between mb-4 lg:mb-6">
              <h3 className="text-[10px] uppercase tracking-[0.2em] text-brand-primary font-bold lg:block hidden">Pastas Técnicas</h3>
              <button 
                onClick={async () => {
                  const name = prompt('Nome da nova pasta técnica:');
                  if (name) {
                    await diagramService.createCategory(name);
                    const cats = await diagramService.listCategories();
                    setCategories(cats);
                  }
                }}
                className="p-1.5 bg-brand-primary/10 text-brand-primary rounded-lg hover:bg-brand-primary hover:text-brand-bg transition-all"
                title="Nova Pasta"
              >
                <Plus size={14} />
              </button>
            </div>
            <div className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-x-visible pb-2 lg:pb-0 scrollbar-hide">
              <button 
                onClick={() => {
                  setSelectedCategory(null);
                  setSelectedBrand(null);
                  setSelectedModel(null);
                }}
                className={cn(
                  "flex items-center gap-2 lg:gap-3 px-3 lg:px-4 py-2 lg:py-2.5 rounded-xl text-[10px] lg:text-xs transition-all font-medium shrink-0",
                  selectedCategory === null && selectedBrand === null ? "bg-brand-primary/10 text-brand-primary" : "text-brand-muted hover:bg-white/5"
                )}
              >
                <Layers size={14} />
                <span>TODOS</span>
              </button>
              {categories.map(cat => (
                <div 
                  key={cat.id}
                  onClick={() => setSelectedCategory(cat.name)}
                  className={cn(
                    "flex items-center justify-between px-3 lg:px-4 py-2 lg:py-2.5 rounded-xl text-[10px] lg:text-xs transition-all font-medium group shrink-0 cursor-pointer",
                    selectedCategory === cat.name ? "bg-brand-primary/10 text-brand-primary border border-brand-primary/20" : "text-brand-muted hover:bg-white/5"
                  )}
                >
                  <div className="flex items-center gap-2 lg:gap-3">
                    <Folder size={14} className={cn(selectedCategory === cat.name ? "text-brand-primary" : "text-slate-600 border-none")} />
                    <span className="truncate uppercase">{cat.name}</span>
                  </div>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedCategory(cat.name);
                      openImportModal();
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 hover:bg-brand-primary hover:text-brand-bg rounded-lg transition-all"
                  >
                    <Plus size={12} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="bento-item p-4 hidden lg:block">
            <h3 className="text-[10px] uppercase tracking-[0.2em] text-brand-muted mb-4 font-bold text-center">Marcas Disponíveis</h3>
            <div className="grid grid-cols-4 gap-2">
              {brands.map((brand: string) => (
                <button 
                  key={brand}
                  onClick={() => {
                    setSelectedBrand(selectedBrand === brand ? null : brand);
                    setSelectedModel(null);
                  }}
                  title={brand}
                  className={cn(
                    "aspect-square rounded-lg flex flex-col items-center justify-center p-1 transition-all border border-brand-border/30",
                    selectedBrand === brand ? "bg-brand-primary/10 border-brand-primary shadow-lg shadow-brand-primary/10 scale-110 z-10" : "bg-slate-800/40 hover:bg-slate-800 hover:scale-105"
                  )}
                >
                  <div className="w-full h-full bg-white rounded flex items-center justify-center p-1 overflow-hidden">
                    <img 
                      src={getBrandLogo(brand)} 
                      alt={brand} 
                      className="w-full h-full object-contain"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${brand}&background=0D1117&color=00F0FF&bold=true`;
                      }}
                    />
                  </div>
                </button>
              ))}
            </div>
            {selectedBrand && (
              <div className="mt-4 pt-4 border-t border-brand-border/50">
                <div className="flex items-center justify-between mb-2">
                   <h4 className="text-[10px] font-black uppercase text-brand-primary tracking-widest">{selectedBrand}</h4>
                   <button onClick={() => setSelectedBrand(null)} className="text-[9px] text-brand-muted hover:text-white uppercase font-bold">Limpar</button>
                </div>
                <div className="space-y-1">
                  <button 
                    onClick={() => setSelectedModel(null)}
                    className={cn(
                      "w-full text-left px-3 py-2 text-[10px] font-bold uppercase tracking-wider rounded-md",
                      selectedModel === null ? "text-brand-primary bg-brand-primary/5" : "text-brand-muted/60 hover:text-brand-muted"
                    )}
                  >
                    Todos os Modelos
                  </button>
                  {modelsForBrand.map(model => (
                    <button 
                      key={model}
                      onClick={() => setSelectedModel(model)}
                      className={cn(
                        "w-full text-left px-3 py-2 text-[10px] font-bold uppercase tracking-wider rounded-md",
                        selectedModel === model ? "text-brand-primary bg-brand-primary/5" : "text-brand-muted/60 hover:text-brand-muted"
                      )}
                    >
                      {model}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="bento-item p-5 bg-blue-500/5 !border-blue-500/20">
            <div className="flex items-center gap-2 text-blue-400 mb-3">
              <Info size={16} />
              <p className="font-bold text-[10px] uppercase tracking-widest">Dica Técnica</p>
            </div>
            <p className="text-[11px] text-brand-muted leading-relaxed font-medium">
              Utilize o código da central (ECU) para filtrar esquemas específicos de pinagem.
            </p>
            <div className="mt-4 pt-4 border-t border-brand-border/30">
              <p className="text-[9px] text-brand-muted/60 uppercase font-black tracking-widest mb-1">Suporte Técnico</p>
              <p className="text-[10px] text-brand-primary font-bold">Francisco H Luz</p>
              <p className="text-[10px] text-brand-muted">Horário Comercial • (35) 99825-6276</p>
            </div>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 space-y-4">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-muted" size={18} />
            <input 
              type="text" 
              placeholder="Buscar por marca, modelo, título ou tags (ex: ECU, Pinagem)..." 
              className="tech-input pl-12 h-12"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {/* Quick Brand Selector / Folders View */}
          {(!selectedCategory && !selectedBrand && !search) && (
            <div className="space-y-4">
              <h3 className="text-[10px] font-black text-brand-primary uppercase tracking-[0.3em] pl-1">NAVEGAR POR MARCA</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {brands.map((brand: string) => (
                  <button
                    key={brand}
                    onClick={() => setSelectedBrand(brand)}
                    className="bento-item !p-0 group relative overflow-hidden transition-all hover:border-brand-primary hover:scale-[1.02] cursor-pointer"
                  >
                    <div className="aspect-[4/3] relative flex flex-col items-center justify-center bg-slate-800/50 p-6">
                      <div className="w-16 h-16 md:w-20 md:h-20 bg-white rounded-2xl shadow-xl flex items-center justify-center p-3 mb-4 group-hover:scale-110 transition-transform">
                        <img 
                          src={getBrandLogo(brand)} 
                          alt={brand} 
                          className="w-full h-full object-contain"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = `https://ui-avatars.com/api/?name=${brand}&background=0D1117&color=00F0FF&bold=true`;
                          }}
                        />
                      </div>
                      <span className="text-[10px] font-black text-brand-text uppercase tracking-widest">{brand}</span>
                      
                      {/* Folder Detail */}
                      <div className="absolute top-0 right-0 p-2">
                        <div className="w-1 h-1 rounded-full bg-brand-primary animate-pulse" />
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {loading ? (
             <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
               {[1, 2, 3, 4, 5, 6].map(i => (
                 <div key={i} className="bento-item h-64 animate-pulse border-brand-border/20" />
               ))}
             </div>
          ) : filteredDiagrams.length === 0 ? (
            <div className="bento-item py-24 flex flex-col items-center justify-center text-center opacity-40">
              <div className="w-20 h-20 bg-slate-800 flex items-center justify-center rounded-3xl mb-4 border border-brand-border">
                <Search size={32} className="text-brand-muted" />
              </div>
              <p className="text-brand-muted font-medium">Nenhum diagrama encontrado.</p>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              <AnimatePresence mode="popLayout">
                {filteredDiagrams.map(diagram => (
                  <motion.div 
                    layout
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    key={diagram.id}
                    onClick={() => setSelectedDiagramForView(diagram)}
                    className="bento-item !p-0 group overflow-hidden hover:border-brand-primary transition-all shadow-xl shadow-black/20 cursor-pointer"
                  >
                    <div className="aspect-video bg-brand-bg relative overflow-hidden">
                      <img 
                        src={diagram.thumbnail} 
                        alt={diagram.title}
                        className="w-full h-full object-cover opacity-60 group-hover:scale-105 transition-all duration-500 filter contrast-[1.1] saturate-[1.1] brightness-[1.1]"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-brand-bg via-transparent to-transparent opacity-80" />
                      
                      {/* AI Refine Button (Hover) */}
                      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRefineThumbnail(diagram);
                          }}
                          disabled={aiLoading[diagram.id as string]}
                          className="flex items-center gap-2 px-4 py-2 bg-brand-primary text-brand-bg rounded-xl font-black text-[10px] uppercase tracking-widest shadow-2xl hover:scale-105 active:scale-95 transition-all"
                        >
                          {aiLoading[diagram.id as string] ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <Sparkles size={14} />
                          )}
                          Refinar com IA
                        </button>
                      </div>

                       <div className="absolute top-4 right-4 animate-in fade-in zoom-in duration-500">
                        <div className="flex items-center gap-2 bg-brand-bg/90 backdrop-blur-md px-2 py-1.5 rounded-xl border border-brand-border shadow-xl">
                          <div className="w-4 h-4 bg-white rounded flex items-center justify-center p-0.5 shadow-sm">
                            <img 
                              src={getBrandLogo(diagram.brand)} 
                              alt={diagram.brand} 
                              className="w-full h-full object-contain"
                              onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
                            />
                          </div>
                          <span className="text-[9px] font-black uppercase text-brand-primary tracking-tighter">
                            {diagram.brand}
                          </span>
                        </div>
                      </div>
                      <div className="absolute bottom-4 left-4">
                         <div className="flex items-center gap-2 text-[10px] text-brand-accent font-bold uppercase tracking-widest">
                           <Cpu size={12} />
                           {diagram.category}
                         </div>
                      </div>
                    </div>
                    <div className="p-5 space-y-4">
                      <h3 className="text-sm font-bold text-brand-text line-clamp-2 leading-relaxed tracking-tight uppercase">
                        {diagram.title}
                      </h3>
                      <div className="flex flex-wrap gap-1">
                        {diagram.tags?.map((tag, i) => (
                          <span key={`grid-tag-${diagram.id}-${i}`} className="text-[8px] bg-brand-primary/10 text-brand-primary px-2 py-0.5 rounded-full uppercase font-bold">
                            {tag}
                          </span>
                        ))}
                      </div>
                      <div className="flex items-center justify-between pt-4 border-t border-brand-border">
                        <span className="text-[10px] text-brand-muted font-mono uppercase font-bold tracking-widest">
                          MOD: {diagram.model}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button 
                            onClick={(e) => handleDeleteDiagram(e, diagram.id!)}
                            className="w-8 h-8 flex items-center justify-center rounded-lg bg-slate-800 text-brand-muted hover:bg-red-500 hover:text-white transition-all"
                          >
                            <X size={14} />
                          </button>
                          <button className="w-8 h-8 flex items-center justify-center rounded-lg bg-slate-800 text-brand-muted hover:bg-brand-primary hover:text-brand-bg transition-all">
                            <Download size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          ) : (
            <div className="bento-item !p-0 overflow-hidden border-brand-border/50">
              <table className="w-full text-left text-xs uppercase font-bold tracking-tight">
                <thead className="bg-slate-800/50 border-b border-brand-border">
                  <tr>
                    <th className="px-6 py-4 text-brand-muted uppercase tracking-widest font-black text-[10px]">Título</th>
                    <th className="px-6 py-4 text-brand-muted uppercase tracking-widest font-black text-[10px]">Marca</th>
                    <th className="px-6 py-4 text-brand-muted uppercase tracking-widest font-black text-[10px]">Categoria</th>
                    <th className="px-6 py-4 text-brand-muted uppercase tracking-widest font-black text-[10px] text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-brand-border/30">
                  {filteredDiagrams.map(diagram => (
                    <tr 
                      key={diagram.id} 
                      onClick={() => setSelectedDiagramForView(diagram)}
                      className="hover:bg-slate-800/50 transition-colors group cursor-pointer"
                    >
                      <td className="px-6 py-4 flex items-center gap-4">
                        <div className="w-12 h-12 bg-slate-800 rounded-xl overflow-hidden border border-brand-border shrink-0 group-hover:scale-105 transition-transform">
                          <img 
                            src={diagram.thumbnail} 
                            alt={diagram.title} 
                            className="w-full h-full object-cover opacity-80"
                            referrerPolicy="no-referrer"
                          />
                        </div>
                        <div>
                          <span className="text-brand-text font-black tracking-tight block">{diagram.title}</span>
                          <div className="flex gap-1 mt-1">
                            {diagram.tags?.slice(0, 3).map((tag, i) => (
                              <span key={`table-tag-${diagram.id}-${i}`} className="text-[7px] text-brand-primary border border-brand-primary/30 px-1 rounded uppercase">
                                {tag}
                              </span>
                            ))}
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-brand-muted font-black text-[10px] tracking-widest">{diagram.brand}</td>
                      <td className="px-6 py-4">
                        <span className="text-[9px] bg-slate-800 border border-brand-border px-3 py-1 rounded-full text-brand-muted font-black uppercase tracking-widest">
                          {diagram.category}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button className="text-brand-primary hover:scale-125 transition-transform p-2">
                          <Download size={18} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Import Modal */}
      <AnimatePresence>
        {isImportModalOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsImportModalOpen(false)}
              className="absolute inset-0 bg-brand-bg/90 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, y: 50, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 50, scale: 0.95 }}
              className="bento-item w-full max-w-2xl p-6 md:p-8 relative z-10 border-brand-border bg-brand-surface shadow-2xl overflow-y-auto max-h-[90vh] scrollbar-hide"
            >
              <div className="flex items-center justify-between mb-8">
                <h2 className="text-xl font-bold text-brand-primary tracking-tight flex items-center gap-3">
                  <FileUp size={24} />
                  IMPORTAR NOVO DIAGRAMA
                </h2>
                <button 
                  onClick={() => setIsImportModalOpen(false)}
                  className="w-10 h-10 flex items-center justify-center rounded-xl bg-slate-800 text-brand-muted hover:text-brand-text transition-all"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex gap-2 mb-6 bg-slate-800/40 p-1 rounded-2xl border border-brand-border/30">
                <button 
                  onClick={() => setImportMode('upload')}
                  className={cn(
                    "flex-1 py-3 px-4 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2",
                    importMode === 'upload' ? "bg-brand-primary text-brand-bg shadow-lg shadow-brand-primary/10" : "text-brand-muted hover:text-brand-text"
                  )}
                >
                  <Upload size={14} />
                  Upload Direto
                </button>
                <button 
                  onClick={() => {
                    setImportMode('drive');
                    if (!googleDriveService.getAccessToken()) {
                      // Prompt for connection
                    } else if (driveFiles.length === 0) {
                      loadDriveFiles(driveHistory[driveHistory.length - 1].id);
                    }
                  }}
                  className={cn(
                    "flex-1 py-3 px-4 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2",
                    importMode === 'drive' ? "bg-brand-primary text-brand-bg shadow-lg shadow-brand-primary/10" : "text-brand-muted hover:text-brand-text"
                  )}
                >
                  <Cloud size={14} />
                  Google Drive
                </button>
              </div>

              {importMode === 'drive' ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      {driveHistory.length > 1 && (
                        <button onClick={handleDriveBack} className="p-2 hover:bg-slate-800 rounded-lg text-brand-primary">
                          <ChevronLeftIcon size={16} />
                        </button>
                      )}
                      <div className="flex items-center gap-2 overflow-x-auto">
                        {driveHistory.map((folder, i) => (
                          <React.Fragment key={`${folder.id}-${i}`}>
                            {i > 0 && <span className="text-brand-muted/40 font-bold">/</span>}
                            <span className="text-[10px] font-black uppercase text-brand-text truncate max-w-[100px]">{folder.name}</span>
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                    {!googleDriveService.getAccessToken() && (
                      <button 
                        onClick={handleConnectDrive}
                        className="px-4 py-2 bg-brand-primary text-brand-bg rounded-xl font-black text-[10px] uppercase tracking-widest"
                      >
                        Conectar Drive
                      </button>
                    )}
                  </div>

                  {googleDriveService.getAccessToken() && (
                    <div className="relative">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-brand-muted" size={16} />
                      <input 
                        type="text" 
                        placeholder="Pesquisar arquivos e pastas no seu Drive..."
                        className="tech-input pl-11 h-10 text-[11px]"
                        value={driveSearch}
                        onChange={(e) => setDriveSearch(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleDriveSearch()}
                      />
                      {driveSearch && (
                        <button 
                          onClick={() => { setDriveSearch(''); handleDriveSearch(); }}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-brand-muted hover:text-white"
                        >
                          <X size={14} />
                        </button>
                      )}
                    </div>
                  )}

                  <div className="bg-slate-900/60 rounded-3xl border border-brand-border/50 h-[350px] overflow-y-auto p-4 scrollbar-hide">
                    {driveLoading ? (
                      <div className="h-full flex flex-col items-center justify-center opacity-50">
                        <Loader2 className="animate-spin text-brand-primary mb-2" size={24} />
                        <span className="text-[10px] font-black uppercase tracking-widest">Acessando Arquivos...</span>
                      </div>
                    ) : !googleDriveService.getAccessToken() ? (
                      <div className="h-full flex flex-col items-center justify-center text-center p-8">
                        <Cloud size={40} className="text-brand-muted mb-4 opacity-20" />
                        <p className="text-sm font-bold text-brand-muted mb-6">Conecte sua conta do Google Drive para acessar seus esquemas e diagramas técnicos.</p>
                        <button 
                          onClick={handleConnectDrive}
                          className="px-8 py-4 bg-brand-primary text-brand-bg rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl shadow-brand-primary/20"
                        >
                          Autorizar Acesso ao Drive
                        </button>
                      </div>
                    ) : driveFiles.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-brand-muted/40 italic text-xs uppercase font-bold">
                        Pasta Vazia
                      </div>
                    ) : (
                      <div className="space-y-1">
                        {driveFiles.map(file => {
                          const isFolder = file.mimeType === 'application/vnd.google-apps.folder';
                          return (
                            <div
                              key={file.id}
                              onClick={() => isFolder ? handleDriveFolderClick({id: file.id, name: file.name}) : selectDriveFile(file)}
                              className="w-full flex items-center gap-3 p-3 hover:bg-white/5 rounded-xl transition-all group border border-transparent hover:border-brand-border/50 text-left cursor-pointer"
                            >
                              <div className={cn(
                                "w-10 h-10 rounded-lg flex items-center justify-center group-hover:scale-110 transition-transform",
                                isFolder ? "bg-brand-primary/10 text-brand-primary" : "bg-slate-800 text-brand-muted"
                              )}>
                                {isFolder ? <Folder size={18} /> : <FileText size={18} />}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-[11px] font-bold text-brand-text truncate uppercase leading-tight">{file.name}</p>
                                <p className="text-[9px] text-brand-muted font-medium uppercase tracking-tighter truncate">
                                  {isFolder ? 'Pasta' : file.mimeType.split('/').pop()}
                                </p>
                              </div>
                              {!isFolder && <button className="p-2 text-brand-primary opacity-0 group-hover:opacity-100"><Plus size={16} /></button>}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <form onSubmit={handleImport} className="space-y-6 text-brand-text">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 px-3 py-1 bg-brand-primary/10 rounded-full border border-brand-primary/20">
                     <Sparkles size={12} className="text-brand-primary" />
                     <span className="text-[10px] font-black uppercase tracking-widest text-brand-primary">Recursos de IA Ativos</span>
                  </div>
                  <button 
                    type="button"
                    onClick={handleImproveMetadata}
                    disabled={!!aiLoading.metadata}
                    className="flex items-center gap-2 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-brand-primary rounded-lg text-[10px] font-black uppercase tracking-widest transition-all border border-brand-primary/30 disabled:opacity-50"
                  >
                    {aiLoading.metadata ? <Loader2 size={12} className="animate-spin" /> : <Wand2 size={12} />}
                    Auto-Completar IA
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-brand-muted uppercase tracking-widest pl-1">Título do Documento</label>
                    <input 
                      required
                      type="text" 
                      placeholder="Ex: Pinagem ECU Bosch ME7.5"
                      className="tech-input focus:bg-brand-bg/80"
                      value={formData.title}
                      onChange={e => setFormData({...formData, title: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-brand-muted uppercase tracking-widest pl-1">Categoria</label>
                    <select 
                      required
                      className="tech-input focus:bg-brand-bg/80"
                      value={formData.category}
                      onChange={e => setFormData({...formData, category: e.target.value})}
                    >
                      <option value="">Selecionar Categoria</option>
                      {categories.map(cat => (
                        <option key={cat.id} value={cat.name}>{cat.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-brand-muted uppercase tracking-widest pl-1">Marca</label>
                    <input 
                      required
                      type="text" 
                      placeholder="Ex: Volkswagen"
                      className="tech-input focus:bg-brand-bg/80"
                      value={formData.brand}
                      onChange={e => setFormData({...formData, brand: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold text-brand-muted uppercase tracking-widest pl-1">Modelo / Ano</label>
                    <input 
                      required
                      type="text" 
                      placeholder="Ex: Golf 1.6 2012"
                      className="tech-input focus:bg-brand-bg/80"
                      value={formData.model}
                      onChange={e => setFormData({...formData, model: e.target.value})}
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-[10px] font-bold text-brand-muted uppercase tracking-widest pl-1 flex items-center justify-between">
                      <span>Imagem do Thumbnail</span>
                      <div className="flex gap-4">
                        <button 
                          type="button"
                          onClick={() => document.getElementById('thumbnail-upload')?.click()}
                          className="flex items-center gap-1 text-brand-accent hover:text-white transition-colors"
                        >
                          <FileUp size={12} />
                          Fazer Upload
                        </button>
                        <button 
                          type="button"
                          onClick={handleGenerateAIThumbnail}
                          disabled={!!aiLoading.thumbnail}
                          className="flex items-center gap-1 text-brand-primary hover:text-white transition-colors"
                        >
                          {aiLoading.thumbnail ? <Loader2 size={12} className="animate-spin" /> : <ImagePlus size={12} />}
                          Gerar IA
                        </button>
                      </div>
                    </label>
                    <input 
                      id="thumbnail-upload"
                      type="file" 
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleFileUpload(e, 'thumbnail')}
                    />
                    <div className="flex gap-3">
                      <div className="flex-1">
                        <input 
                          type="text" 
                          placeholder="URL ou arquivo carregado..."
                          className="tech-input focus:bg-brand-bg/80"
                          value={formData.thumbnail}
                          onChange={e => setFormData({...formData, thumbnail: e.target.value})}
                        />
                      </div>
                      {formData.thumbnail && (
                        <div className="w-12 h-12 rounded-xl bg-slate-800 border border-brand-border overflow-hidden shrink-0">
                          <img src={formData.thumbnail} alt="Preview" className="w-full h-full object-cover" />
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-[10px] font-bold text-brand-muted uppercase tracking-widest pl-1 flex items-center justify-between">
                      <span>Arquivo do Diagrama (PDF ou Imagem)</span>
                      <div className="flex gap-4">
                        <button 
                          type="button"
                          onClick={() => document.getElementById('file-upload')?.click()}
                          className="flex items-center gap-1 text-brand-accent hover:text-white transition-colors"
                        >
                          <FileUp size={12} />
                          Local
                        </button>
                        <button 
                          type="button"
                          disabled={isUploadingToDrive}
                          onClick={() => {
                            if (!formData.brand || !formData.model) {
                              alert('Preencha Marca e Modelo primeiro.');
                              return;
                            }
                            document.getElementById('file-upload-drive')?.click();
                          }}
                          className="flex items-center gap-1 text-brand-primary hover:text-white transition-colors disabled:opacity-50"
                        >
                          {isUploadingToDrive ? <Loader2 size={12} className="animate-spin" /> : <Cloud size={12} />}
                          Assistente Drive
                        </button>
                      </div>
                    </label>
                    <input 
                      id="file-upload"
                      type="file" 
                      accept="image/*,application/pdf"
                      className="hidden"
                      onChange={(e) => handleFileUpload(e, 'fileUrl')}
                    />
                    <input 
                      id="file-upload-drive"
                      type="file" 
                      accept="image/*,application/pdf"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (file) await handleUploadToDrive(file);
                      }}
                    />
                    <input 
                      required
                      type="text" 
                      placeholder="URL do arquivo ou arquivo carregado..."
                      className="tech-input focus:bg-brand-bg/80"
                      value={formData.fileUrl}
                      onChange={e => setFormData({...formData, fileUrl: e.target.value})}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-bold text-brand-muted uppercase tracking-widest pl-1 flex items-center gap-2">
                    <Tag size={12} />
                    Tags e Descritores
                  </label>
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      placeholder="Adicionar tag (enter)"
                      className="tech-input focus:bg-brand-bg/80"
                      value={tempTag}
                      onChange={e => setTempTag(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter' && tempTag.trim()) {
                          e.preventDefault();
                          if (!formData.tags.includes(tempTag.trim())) {
                            setFormData({...formData, tags: [...formData.tags, tempTag.trim()]});
                          }
                          setTempTag('');
                        }
                      }}
                    />
                  </div>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {formData.tags.map((tag, i) => (
                      <span key={`${tag}-${i}`} className="flex items-center gap-1.5 px-3 py-1 bg-brand-primary/10 text-brand-primary rounded-lg text-[10px] font-bold uppercase tracking-wider">
                        {tag}
                        <button 
                          type="button"
                          onClick={() => setFormData({...formData, tags: formData.tags.filter(t => t !== tag)})}
                          className="hover:text-white"
                        >
                          <X size={10} />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex gap-4 pt-6">
                  <button 
                    type="button"
                    onClick={() => setIsImportModalOpen(false)}
                    className="flex-1 py-4 bg-slate-800 text-brand-muted rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-700 transition-all border border-brand-border/50"
                  >
                    Cancelar
                  </button>
                  <button 
                    type="submit"
                    className="flex-1 py-4 bg-brand-primary text-brand-bg rounded-2xl font-black text-xs uppercase tracking-widest hover:scale-[1.02] active:scale-95 transition-all shadow-xl shadow-brand-primary/20"
                  >
                    Salvar e Publicar
                  </button>
                </div>
              </form>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Diagram Viewer Modal */}
      <AnimatePresence>
        {selectedDiagramForView && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedDiagramForView(null)}
              className="absolute inset-0 bg-brand-bg/95 backdrop-blur-xl"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bento-item w-full max-w-5xl h-[90vh] p-0 relative z-10 border-brand-border bg-brand-surface shadow-2xl flex flex-col overflow-hidden"
            >
              {/* Modal Header */}
              <div className="p-4 md:p-6 border-b border-brand-border flex items-center justify-between bg-slate-900/50">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center p-2 shadow-lg shadow-black/20 overflow-hidden">
                    <img 
                      src={getBrandLogo(selectedDiagramForView.brand)} 
                      alt={selectedDiagramForView.brand} 
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-brand-text uppercase tracking-tight leading-none mb-1">
                      {selectedDiagramForView.title}
                    </h2>
                    <div className="flex items-center gap-3">
                      <span className="text-[10px] text-brand-primary font-bold uppercase tracking-widest flex items-center gap-1">
                        {selectedDiagramForView.brand} 
                        <span className="text-brand-muted/40">•</span> 
                        {selectedDiagramForView.model}
                      </span>
                      <span className="text-[10px] text-brand-muted font-mono uppercase tracking-widest opacity-60">
                         {selectedDiagramForView.category}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => shareToWhatsApp(selectedDiagramForView)}
                    className="flex items-center gap-2 px-4 py-2 bg-[#25D366] text-white rounded-xl font-bold text-[10px] uppercase tracking-widest hover:scale-105 transition-all shadow-lg shadow-green-500/20"
                    title="Compartilhar no WhatsApp"
                  >
                    <MessageCircle size={14} />
                    <span className="hidden sm:inline">WhatsApp</span>
                  </button>
                  <button 
                    onClick={handlePrint}
                    className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-brand-text rounded-xl font-bold text-[10px] uppercase tracking-widest hover:bg-slate-700 transition-all border border-brand-border"
                    title="Imprimir"
                  >
                    <Printer size={14} />
                    <span className="hidden sm:inline">Imprimir</span>
                  </button>
                  <button 
                    onClick={() => exportToHtml(selectedDiagramForView)}
                    className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-brand-accent rounded-xl font-bold text-[10px] uppercase tracking-widest hover:bg-slate-700 transition-all border border-brand-accent/20"
                    title="Exportar como Relatório HTML"
                  >
                    <FileCode size={14} />
                    <span className="hidden sm:inline">Exportar HTML</span>
                  </button>
                  <a 
                    href={selectedDiagramForView.fileUrl} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-brand-text rounded-xl font-bold text-[10px] uppercase tracking-widest hover:bg-slate-700 transition-all border border-brand-border"
                  >
                    <ExternalLink size={14} />
                    <span className="hidden sm:inline">Abrir Original</span>
                  </a>
                  <a 
                    href={selectedDiagramForView.fileUrl} 
                    download
                    className="flex items-center gap-2 px-4 py-2 bg-brand-primary text-brand-bg rounded-xl font-black text-[10px] uppercase tracking-widest hover:scale-105 transition-all shadow-lg shadow-brand-primary/20"
                  >
                    <Download size={14} />
                    <span className="hidden sm:inline">Download</span>
                  </a>
                  <button 
                    onClick={() => setSelectedDiagramForView(null)}
                    className="w-10 h-10 flex items-center justify-center rounded-xl bg-slate-800 text-brand-muted hover:text-white transition-all border border-brand-border"
                  >
                    <X size={20} />
                  </button>
                </div>
              </div>

              {/* Viewer Content */}
              <div className="flex-1 bg-black relative">
                {selectedDiagramForView.fileUrl.endsWith('.pdf') ? (
                  <iframe 
                    src={selectedDiagramForView.fileUrl}
                    className="w-full h-full border-none"
                    title={selectedDiagramForView.title}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center p-4 md:p-12 overflow-auto scrollbar-hide">
                    <img 
                      src={selectedDiagramForView.fileUrl} 
                      alt={selectedDiagramForView.title} 
                      className="max-w-full max-h-full object-contain shadow-2xl rounded-sm"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                )}
                
                {/* Meta Bar Overlay */}
                <div className="absolute bottom-6 left-6 right-6">
                  <div className="bg-brand-bg/60 backdrop-blur-md border border-white/10 p-4 rounded-2xl flex flex-wrap gap-2 items-center">
                    {selectedDiagramForView.tags?.map((tag, i) => (
                      <span key={`view-tag-${i}`} className="flex items-center gap-1.5 px-3 py-1 bg-white/5 text-brand-muted rounded-lg text-[10px] font-bold uppercase tracking-wider border border-white/5">
                        <Tag size={10} className="text-brand-primary/60" />
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
