import React from 'react';
import {
  X,
  FileUp,
  BarChart3,
  Layers,
  ArrowRight,
  Printer,
  PenTool,
  BookOpen,
  PlayCircle,
  Camera
} from 'lucide-react';
import { ActiveTab } from './Navbar';
import { ThemeToggle } from '../context/ThemeContext';
import { CetiBrandMark } from './CetiBrandMark';

interface NavigationGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (tab: ActiveTab) => void;
}

export const NavigationGuideModal: React.FC<NavigationGuideModalProps> = ({
  isOpen,
  onClose,
  onNavigate
}) => {
  if (!isOpen) return null;

  const steps = [
    {
      step: '1',
      title: 'Material de Estudo e Resumos (Vermelho)',
      tab: 'summaries' as ActiveTab,
      icon: BookOpen,
      color: 'bg-[#800020] text-white border-[#800020]',
      btnColor: 'text-[#800020] bg-rose-50 hover:bg-rose-100',
      description:
        'Escolha a disciplina, informe o nome do conteúdo e anexe seu material em PDF ou fotos do caderno. O Betron gera um resumo completo salvo no seu perfil com Modo Leitura, download em PDF (com logo e sua foto) e envio direto para o Módulo 2.'
    },
    {
      step: '2',
      title: 'Videoaula + Leitura em Tela Dividida (Azul)',
      tab: 'videolesson' as ActiveTab,
      icon: PlayCircle,
      color: 'bg-blue-700 text-white border-blue-700',
      btnColor: 'text-blue-700 bg-blue-50 hover:bg-blue-100',
      description:
        'Assista a uma videoaula real do YouTube buscada pelo Betron sobre o tema do Módulo 1 enquanto acompanha seu resumo em Modo Leitura na outra metade da tela, com envio direto para o Módulo 3.'
    },
    {
      step: '3',
      title: 'Atividades Variadas estilo Duolingo (Amarelo)',
      tab: 'flashcards' as ActiveTab,
      icon: Layers,
      color: 'bg-amber-400 text-slate-950 border-amber-400',
      btnColor: 'text-amber-900 bg-amber-100 hover:bg-amber-200',
      description:
        'Importe os resumos salvos do Módulo 1 (ou conclua uma aula do Módulo 2) para percorrer trilhas interativas com múltipla escolha rápida, associação de pares, questões discursivas e flashcards.'
    },
    {
      step: '4',
      title: 'Geração de Provas, Resolução e Correção (Roxo)',
      tab: 'upload' as ActiveTab,
      icon: FileUp,
      color: 'bg-purple-700 text-white border-purple-700',
      btnColor: 'text-purple-700 bg-purple-50 hover:bg-purple-100',
      description:
        'Selecione um resumo do Módulo 1 para gerar simulados digitais com categoria e quantidade de questões à sua escolha. Ao finalizar a prova na tela, a correção imediata com gabarito comentado acontece dentro deste módulo.'
    },
    {
      step: '5',
      title: 'Correção Orientada por Foto (Rosa)',
      tab: 'photocorrection' as ActiveTab,
      icon: Camera,
      color: 'bg-pink-600 text-white border-pink-600',
      btnColor: 'text-pink-700 bg-pink-50 hover:bg-pink-100',
      description:
        'Envie ou tire foto pela câmera do celular de uma atividade do caderno, livro ou apostila. O Betron analisa via Gemini Vision cada questão, lê sua resposta e explica passo a passo onde acertou, onde errou e como resolver corretamente.'
    },
    {
      step: '6',
      title: 'Redação Betron — ENEM & Vestibulares (Cinza Escuro)',
      tab: 'essays' as ActiveTab,
      icon: PenTool,
      color: 'bg-slate-800 text-white border-slate-700',
      btnColor: 'text-slate-800 bg-slate-100 hover:bg-slate-200',
      description:
        'Pratique na folha oficial de 30 linhas ou envie foto/PDF da sua redação. O Betron avalia as 5 competências oficiais do ENEM (0–1000), audita os 5 elementos da proposta de intervenção e aponta desvios gramaticais.'
    },
    {
      step: '7',
      title: 'Diagnóstico & Relatório em PDF (Verde)',
      tab: 'profile' as ActiveTab,
      icon: BarChart3,
      color: 'bg-emerald-600 text-white border-emerald-600',
      btnColor: 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100',
      description:
        'Acompanhe gráficos de evolução, correções por foto, identifique os assuntos com maior taxa de erro, revise simulados anteriores e exporte seu relatório acadêmico individual em PDF.'
    }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 dark:border-slate-800">

        <div className="sticky top-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between z-10">
          <div className="flex items-center gap-2.5">
            <CetiBrandMark size="xs" />
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">Guia Completo do Sistema</h2>
              <p className="text-xs text-slate-500">Os 7 módulos oficiais do EducaTron</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <ThemeToggle showLabel={false} />
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-4">
          <div className="p-3.5 bg-rose-50/70 dark:bg-rose-950/30 border border-[#800020]/25 dark:border-[#ff5c5c]/30 rounded-xl text-xs text-slate-800 dark:text-rose-100 leading-relaxed">
            <strong>Fluxo Recomendado:</strong> Crie seu resumo no <strong>Módulo 1 (Vermelho)</strong>, assista à aula no <strong>Módulo 2 (Azul)</strong>, pratique no <strong>Módulo 3 (Amarelo)</strong>, faça simulados no <strong>Módulo 4 (Roxo)</strong>, corrija atividades do caderno por foto no <strong>Módulo 5 (Rosa)</strong>, treine redação no <strong>Módulo 6 (Cinza Escuro)</strong> e feche no <strong>Módulo 7 — Diagnóstico (Verde)</strong>!
          </div>

          <div className="space-y-3">
            {steps.map((st) => {
              const Icon = st.icon;
              return (
                <div
                  key={st.step}
                  className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-xs transition-all bg-white dark:bg-slate-950/50 group flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
                >
                  <div className="flex items-start gap-3.5">
                    <div className={`w-9 h-9 rounded-xl border flex items-center justify-center font-bold text-sm shrink-0 ${st.color}`}>
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Módulo {st.step}</span>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">{st.title}</h3>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">{st.description}</p>
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      onNavigate(st.tab);
                      onClose();
                    }}
                    className={`self-end sm:self-center shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${st.btnColor}`}
                  >
                    <span>Ir agora</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1">
              <Printer className="w-3.5 h-3.5" /> Suporte completo para impressão e exportação PDF
            </span>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-emerald-600 text-white rounded-lg font-medium hover:bg-emerald-700 transition-colors cursor-pointer"
            >
              Entendido, vamos lá!
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
