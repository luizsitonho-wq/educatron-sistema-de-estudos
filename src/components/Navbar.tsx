import React from 'react';
import {
  FileUp,
  UserCheck,
  Layers,
  HelpCircle,
  BookOpen,
  Flame,
  Menu,
  MoreHorizontal,
  Home,
  CheckSquare,
  X,
  LogOut,
  School,
  Star,
  PenTool,
  PlayCircle,
  Camera
} from 'lucide-react';
import { SystemConfigRecord, SystemModuleKey, UserProfile } from '../types';
import { ThemeToggle } from '../context/ThemeContext';
import { CetiBrandMark } from './CetiBrandMark';
import { PWAInstallButton } from './PWAInstallButton';
import { isCetiStudentProfile } from '../services/localStorageDb';
import { databaseService } from '../services/databaseService';

export type ActiveTab =
  | 'home'
  | 'summaries'
  | 'videolesson'
  | 'upload'
  | 'photocorrection'
  | 'exam'
  | 'results'
  | 'profile'
  | 'flashcards'
  | 'essays';

interface NavbarProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  userProfile: UserProfile;
  systemConfig?: SystemConfigRecord;
  onOpenGuide: () => void;
  hasActiveExam: boolean;
  hasLastResult?: boolean;
  onLogoutStudent?: () => void;
  isPwaAuthorized?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  userProfile,
  systemConfig,
  onOpenGuide,
  hasActiveExam,
  onLogoutStudent,
  isPwaAuthorized = false
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = React.useState(false);
  const cfg = systemConfig || databaseService.getSystemConfigSync();
  const isCetiStudent = isCetiStudentProfile(userProfile);
  const systemName = cfg.nome_sistema?.trim() || 'EducaTron';
  const schoolName = cfg.nome_escola?.trim() || 'CETI Governador Alberto Tavares Silva';
  const activeModules = cfg.modulos_ativos;
  const customModules = cfg.modulos_custom;
  const showPwaInstall = cfg.recursos_ativos?.pwa_install !== false;
  const showGamification = cfg.recursos_ativos?.gamificacao_ativa !== false;

  // Ordem oficial dos 7 módulos + suas cores exclusivas:
  // 01. Resumos e Material (Vermelho #800020 - mesma cor do título EducaTron)
  // 02. Videoaula + Leitura (Azul)
  // 03. Atividades Variadas estilo Duolingo (Amarelo)
  // 04. Provas/Simulados e Correção (Roxo)
  // 05. Correção Orientada por Foto (Rosa)
  // 06. Redação Betron (Cinza Escuro)
  // 07. Diagnóstico e Relatório (Verde)
  const allNavItems: Array<{
    id: ActiveTab;
    moduleKey?: SystemModuleKey;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    matchTabs: ActiveTab[];
    activeClasses: string;
    activeIconClasses: string;
    hoverClasses: string;
    badge?: string;
  }> = [
    {
      id: 'home',
      label: 'Início',
      icon: Star,
      matchTabs: ['home'],
      activeClasses: 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold',
      activeIconClasses: 'text-slate-700 dark:text-slate-200',
      hoverClasses: 'hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/60'
    },
    {
      id: 'summaries',
      moduleKey: 'summaries',
      label: customModules?.summaries?.title?.trim() || 'Resumos',
      icon: BookOpen,
      matchTabs: ['summaries'],
      activeClasses: 'bg-[#800020] text-white font-semibold shadow-xs',
      activeIconClasses: 'text-white',
      hoverClasses: 'hover:text-[#800020] dark:hover:text-[#ff1f3d] hover:bg-rose-50 dark:hover:bg-rose-950/40'
    },
    {
      id: 'videolesson',
      moduleKey: 'videolesson',
      label: customModules?.videolesson?.title?.trim() || 'Videoaula',
      icon: PlayCircle,
      matchTabs: ['videolesson'],
      activeClasses: 'bg-blue-700 text-white font-semibold shadow-xs',
      activeIconClasses: 'text-white',
      hoverClasses: 'hover:text-blue-700 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-950/40'
    },
    {
      id: 'flashcards',
      moduleKey: 'flashcards',
      label: customModules?.flashcards?.title?.trim() || 'Atividades',
      icon: Layers,
      matchTabs: ['flashcards'],
      activeClasses: 'bg-amber-400 text-slate-950 font-bold shadow-xs',
      activeIconClasses: 'text-slate-950',
      hoverClasses: 'hover:text-amber-800 dark:hover:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40'
    },
    {
      id: 'upload',
      moduleKey: 'upload',
      label: customModules?.upload?.title?.trim() || 'Provas',
      icon: FileUp,
      matchTabs: ['upload', 'exam', 'results'],
      activeClasses: 'bg-purple-700 text-white font-semibold shadow-xs',
      activeIconClasses: 'text-white',
      hoverClasses: 'hover:text-purple-700 dark:hover:text-purple-300 hover:bg-purple-50 dark:hover:bg-purple-950/40',
      badge: hasActiveExam ? 'Ativo' : undefined
    },
    {
      id: 'photocorrection',
      moduleKey: 'photocorrection',
      label: customModules?.photocorrection?.title?.trim() || 'Correção Foto',
      icon: Camera,
      matchTabs: ['photocorrection'],
      activeClasses: 'bg-pink-600 text-white font-semibold shadow-xs',
      activeIconClasses: 'text-white',
      hoverClasses: 'hover:text-pink-700 dark:hover:text-pink-300 hover:bg-pink-50 dark:hover:bg-pink-950/40'
    },
    {
      id: 'essays',
      moduleKey: 'essays',
      label: customModules?.essays?.title?.trim() || 'Redação',
      icon: PenTool,
      matchTabs: ['essays'],
      activeClasses: 'bg-slate-800 dark:bg-slate-800 text-white font-semibold shadow-xs',
      activeIconClasses: 'text-slate-200',
      hoverClasses: 'hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/70'
    },
    {
      id: 'profile',
      moduleKey: 'profile',
      label: customModules?.profile?.title?.trim() || 'Diagnóstico',
      icon: UserCheck,
      matchTabs: ['profile'],
      activeClasses: 'bg-emerald-600 text-white font-semibold shadow-xs',
      activeIconClasses: 'text-white',
      hoverClasses: 'hover:text-emerald-700 dark:hover:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
    }
  ];

  const navItems = allNavItems.filter(
    (item) => !item.moduleKey || activeModules?.[item.moduleKey] !== false
  );

  return (
    <>
    <header className="no-print sticky top-0 z-40 bg-white/85 dark:bg-slate-950/85 backdrop-blur-md border-b border-slate-200/70 dark:border-slate-800/80 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-5 xl:px-8">
        <div className="flex items-center justify-between gap-2 xl:gap-4 h-14 lg:h-16">

          {/* Logo e Nome do Sistema */}
          <div
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-2 xl:gap-2.5 cursor-pointer group select-none shrink-0"
            title={isCetiStudent ? `${systemName} — ${schoolName}` : `${systemName} — ${cfg.subtitulo_sistema || 'Sistema de Estudos'}`}
          >
            <CetiBrandMark size="sm" />
            <span className="font-black text-base text-[#800020] dark:text-[#ff1f3d] dark:drop-shadow-[0_0_14px_rgba(255,31,61,0.75)] educatron-brand-title tracking-tight whitespace-nowrap transition-all">
              {systemName}
            </span>
          </div>

          {/* Navegação Desktop */}
          <nav className="hidden lg:flex items-center justify-center gap-0.5 xl:gap-1 min-w-0">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.matchTabs.includes(activeTab);

              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  title={item.label}
                  className={`relative flex items-center gap-1 xl:gap-1.5 px-2 xl:px-2.5 py-1.5 rounded-lg text-[11px] xl:text-xs font-medium transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    isActive
                      ? item.activeClasses
                      : `text-slate-600 dark:text-slate-400 ${item.hoverClasses}`
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? item.activeIconClasses : 'text-slate-400'}`} />
                  {item.id === 'photocorrection' && !customModules?.photocorrection?.title?.trim() ? (
                    <>
                      <span className="xl:hidden">Foto</span>
                      <span className="hidden xl:inline">{item.label}</span>
                    </>
                  ) : (
                    <span>{item.label}</span>
                  )}
                  {item.badge && (
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        isActive ? 'bg-purple-800/60 text-white' : 'bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Ações Rápidas & Usuário */}
          <div className="hidden lg:flex items-center gap-1.5 xl:gap-2 shrink-0">
            {showPwaInstall && <PWAInstallButton isAuthorized={isPwaAuthorized} />}

            <button
              onClick={onOpenGuide}
              className="p-2 rounded-full text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 bg-slate-50 dark:bg-slate-800 hover:bg-blue-50/60 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer"
              title="Guia de Uso"
              aria-label="Guia de Uso"
            >
              <HelpCircle className="w-4 h-4" />
            </button>

            {showGamification && (
              <button
                type="button"
                onClick={() => setActiveTab(activeModules?.profile !== false ? 'profile' : 'home')}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 text-xs font-semibold hover:bg-emerald-100 transition-colors cursor-pointer"
                title={`Diagnóstico e Ofensiva: ${userProfile.streakDays} dias`}
              >
                <Flame className="w-4 h-4 fill-amber-500 text-amber-500 shrink-0" />
                <span className="hidden xl:inline text-[11px] font-bold tabular-nums">
                  {userProfile.streakDays}d
                </span>
              </button>
            )}

            <ThemeToggle showLabel={false} />

            {onLogoutStudent && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onLogoutStudent();
                }}
                className="p-2 rounded-full text-rose-600 hover:text-white hover:bg-rose-600 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/40 transition-all cursor-pointer shadow-2xs hover:shadow-xs active:scale-95"
                title="Trocar perfil ou e-mail autorizado"
                aria-label="Trocar perfil ou e-mail autorizado"
              >
                <LogOut className="w-4 h-4 shrink-0" />
              </button>
            )}
          </div>

          {/* Botão Menu Mobile */}
          <div className="flex lg:hidden items-center gap-1.5">
            {showGamification && (
              <button
                type="button"
                onClick={() => {
                  setActiveTab(activeModules?.profile !== false ? 'profile' : 'home');
                  setMobileMenuOpen(false);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-500/30 text-xs font-bold cursor-pointer"
                title={`Diagnóstico e Ofensiva: ${userProfile.streakDays} dias`}
                aria-label="Abrir Diagnóstico"
              >
                <Flame className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                <span className="tabular-nums">{userProfile.streakDays}</span>
              </button>
            )}

            <ThemeToggle showLabel={false} />

            <button
              type="button"
              onClick={onOpenGuide}
              className="w-10 h-10 flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:text-blue-600"
              aria-label="Ajuda"
            >
              <HelpCircle className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="w-10 h-10 flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Menu Mobile Dropdown */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 pt-3 pb-4 space-y-3 max-h-[calc(100vh-3.5rem)] overflow-y-auto shadow-lg">
          <div className="grid grid-cols-2 gap-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.matchTabs.includes(activeTab);

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full min-h-[44px] flex items-center justify-between gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors border ${
                    isActive
                      ? `${item.activeClasses} border-transparent`
                      : `text-slate-700 dark:text-slate-300 border-slate-200/70 dark:border-slate-800 ${item.hoverClasses}`
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? item.activeIconClasses : 'text-slate-500 dark:text-slate-400'}`} />
                    <span className="truncate">{item.label}</span>
                  </div>
                  {item.badge && (
                    <span className={`text-[10px] px-1.5 py-0.5 rounded font-bold shrink-0 ${
                      isActive ? 'bg-white/20 text-white' : 'bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300'
                    }`}>
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
              <span className="truncate">
                Aluno: <strong className="text-slate-900 dark:text-white">{userProfile.name}</strong>
              </span>
              {showGamification && (
                <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-bold shrink-0">
                  <Flame className="w-3.5 h-3.5 fill-amber-500 text-amber-500" /> {userProfile.streakDays} dias
                </span>
              )}
            </div>

            {(isCetiStudent || userProfile.accountType === 'paid_subscriber') && (
              <div className="flex items-center justify-between gap-2">
                {isCetiStudent ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-bold">
                    <School className="w-3 h-3 text-emerald-600 shrink-0" /> {schoolName}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-violet-50 text-violet-800 border border-violet-200 text-[11px] font-bold">
                    <Star className="w-3 h-3 text-violet-600 shrink-0" /> Estudante Externo
                  </span>
                )}
              </div>
            )}

            {showPwaInstall && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <PWAInstallButton isAuthorized={isPwaAuthorized} compact />
              </div>
            )}

            {onLogoutStudent && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setMobileMenuOpen(false);
                  onLogoutStudent();
                }}
                className="w-full min-h-[42px] flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 hover:text-rose-800 border border-rose-200 text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-98"
              >
                <LogOut className="w-4 h-4 text-rose-600 shrink-0" />
                <span>Trocar Perfil / E-mail</span>
              </button>
            )}
          </div>
        </div>
      )}
      <nav aria-label="Navegação principal mobile" className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-t border-slate-200/90 dark:border-slate-800 pb-safe shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
        <div className="grid grid-cols-5 h-16 px-1">
          {[{id:"home" as ActiveTab,label:"Início",icon:Home},{id:"summaries" as ActiveTab,label:"Resumos",icon:BookOpen},{id:"exam" as ActiveTab,label:"Simulados",icon:CheckSquare},{id:"essays" as ActiveTab,label:"Redação",icon:PenTool}].map((tab)=>{const Icon=tab.icon;const active=activeTab===tab.id;return(<button key={tab.id} type="button" onClick={()=>{setMobileMenuOpen(false);setActiveTab(tab.id);}} className={`flex flex-col items-center justify-center gap-1 text-[10px] font-bold transition-colors cursor-pointer ${active?"text-[#800020] dark:text-[#ff4d6d]":"text-slate-500 dark:text-slate-400"}`}><div className={`p-1.5 rounded-xl ${active?"bg-rose-50 dark:bg-rose-950/50":""}`}><Icon className="w-5 h-5"/></div><span className="truncate max-w-[64px]">{tab.label}</span></button>);})}
          <button type="button" onClick={()=>setMobileMenuOpen((prev)=>!prev)} className={`flex flex-col items-center justify-center gap-1 text-[10px] font-bold transition-colors cursor-pointer ${mobileMenuOpen||!["home","summaries","exam","essays"].includes(activeTab)?"text-[#800020] dark:text-[#ff4d6d]":"text-slate-500 dark:text-slate-400"}`}><div className={`p-1.5 rounded-xl ${mobileMenuOpen?"bg-rose-50 dark:bg-rose-950/50":""}`}><MoreHorizontal className="w-5 h-5"/></div><span>Mais</span></button>
        </div>
      </nav>
    </header>
      <nav aria-label="Navegação principal mobile" className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-t border-slate-200/90 dark:border-slate-800 pb-safe shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
        <div className="grid grid-cols-5 h-16 px-1">
          {[{id:"home" as ActiveTab,label:"Início",icon:Home},{id:"summaries" as ActiveTab,label:"Resumos",icon:BookOpen},{id:"exam" as ActiveTab,label:"Simulados",icon:CheckSquare},{id:"essays" as ActiveTab,label:"Redação",icon:PenTool}].map((tab)=>{const Icon=tab.icon;const active=activeTab===tab.id;return(<button key={tab.id} type="button" onClick={()=>{setMobileMenuOpen(false);setActiveTab(tab.id);}} className={`flex flex-col items-center justify-center gap-1 text-[10px] font-bold transition-colors cursor-pointer ${active?"text-[#800020] dark:text-[#ff4d6d]":"text-slate-500 dark:text-slate-400"}`}><div className={`p-1.5 rounded-xl ${active?"bg-rose-50 dark:bg-rose-950/50":""}`}><Icon className="w-5 h-5"/></div><span className="truncate max-w-[64px]">{tab.label}</span></button>);})}
          <button type="button" onClick={()=>setMobileMenuOpen((prev)=>!prev)} className={`flex flex-col items-center justify-center gap-1 text-[10px] font-bold transition-colors cursor-pointer ${mobileMenuOpen||!["home","summaries","exam","essays"].includes(activeTab)?"text-[#800020] dark:text-[#ff4d6d]":"text-slate-500 dark:text-slate-400"}`}><div className={`p-1.5 rounded-xl ${mobileMenuOpen?"bg-rose-50 dark:bg-rose-950/50":""}`}><MoreHorizontal className="w-5 h-5"/></div><span>Mais</span></button>
        </div>
      </nav>
    </>
  );
};
