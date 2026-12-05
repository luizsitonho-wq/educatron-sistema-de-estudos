import React from 'react';
import { GraduationCap, Bug } from 'lucide-react';

interface CetiBrandMarkProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showDots?: boolean;
  className?: string;
  useEducaTronLogo?: boolean;
}

/**
 * Logotipo EducaTron + Insígnia CETI Governador Alberto Tavares Silva
 * Paleta Mesclada: Burgundy/Vermelho Escuro e Verde Limão (EducaTron) + Azul, Amarelo, Vermelho e Verde (CETI)
 */
export const CetiBrandMark: React.FC<CetiBrandMarkProps> = ({
  size = 'md',
  showDots = false,
  className = '',
  useEducaTronLogo = true
}) => {
  const dimensionMap = {
    xs: { box: 'w-6 h-6', icon: 'w-3 h-3', radius: 'rounded-md' },
    sm: { box: 'w-8 h-8', icon: 'w-4 h-4', radius: 'rounded-lg' },
    md: { box: 'w-10 h-10', icon: 'w-5 h-5', radius: 'rounded-xl' },
    lg: { box: 'w-12 h-12', icon: 'w-6 h-6', radius: 'rounded-2xl' },
    xl: { box: 'w-16 h-16', icon: 'w-8 h-8', radius: 'rounded-2xl' }
  };

  const { box, icon, radius } = dimensionMap[size] || dimensionMap.md;

  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      <div className={`relative ${box} ${radius} overflow-hidden shadow-xs shrink-0 bg-white dark:bg-black border border-amber-500/30 dark:border-rose-600/40 dark:shadow-[0_0_12px_rgba(234,29,44,0.3)] flex items-center justify-center p-0.5 dark:p-0 transition-all`}>
        {useEducaTronLogo ? (
          <>
            <img 
              src="/assets/aistudio/EducaTron_20261106_183708_0000_599fc3a8.png" 
              alt="EducaTron Logo" 
              className="w-full h-full object-cover rounded-[inherit] dark:hidden"
            />
            <img 
              src="/assets/aistudio/EducaTron_20261130_142427_0000_b5f579de.png" 
              alt="EducaTron Logo Modo Escuro" 
              className="w-full h-full object-cover rounded-[inherit] hidden dark:block"
            />
          </>
        ) : (
          <div className="w-full h-full grid grid-cols-2 grid-rows-2 rounded-[inherit] overflow-hidden relative">
            <div className="bg-blue-600" />
            <div className="bg-amber-400" />
            <div className="bg-red-700" />
            <div className="bg-emerald-600" />
            <div className="absolute inset-1 rounded-[inherit] bg-slate-900/90 flex items-center justify-center text-emerald-400">
              <Bug className={icon} />
            </div>
          </div>
        )}
      </div>

      {showDots && <EducaTronCetiPaletteStrip />}
    </div>
  );
};

/**
 * Faixa Mesclada: Paleta EducaTron (Burgundy & Verde Limão) + Paleta CETI (4 Cores)
 */
export const EducaTronCetiPaletteStrip: React.FC<{ className?: string }> = ({ className = '' }) => {
  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`} title="EducaTron — Módulos Integrados">
      <span className="w-2 h-2 rounded-full bg-[#800020]" title="EducaTron" />
      <span className="w-1.5 h-1.5 rounded-full bg-blue-600" title="Provas" />
      <span className="w-1.5 h-1.5 rounded-full bg-amber-400" title="Atividades" />
      <span className="w-2 h-2 rounded-full bg-emerald-500" title="Diagnóstico" />
    </div>
  );
};

/**
 * Alias compatível com CetiPaletteStrip
 */
export const CetiPaletteStrip = EducaTronCetiPaletteStrip;

/**
 * Barra de Gradiente EducaTron
 */
export const CetiColorBar: React.FC<{ height?: string; className?: string }> = ({
  height = 'h-1',
  className = ''
}) => {
  return (
    <div 
      className={`w-full ${height} bg-gradient-to-r from-[#800020] via-blue-600 via-amber-400 via-red-600 to-emerald-500 rounded-full ${className}`} 
      title="EducaTron"
    />
  );
};
