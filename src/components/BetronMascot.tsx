import React, { useState, useRef, useEffect } from 'react';
import {
  MessageSquare,
  Lightbulb,
  X,
  Send,
  ArrowRight,
  BookOpen,
  Bot,
  Zap,
  Move
} from 'lucide-react';
import { ThemeToggle } from '../context/ThemeContext';
import {
  getBetronHiddenPreference,
  saveBetronHiddenPreference,
  getBetronPositionPreference,
  saveBetronPositionPreference
} from '../services/localStorageDb';
import { BetronSummaryTransfer, UserProfile } from '../types';
import { BetronMode, detectBetronMode } from '../services/betronExamUtils';

export interface BetronActionPayload {
  targetModule:
    | 'summaries'
    | 'videolesson'
    | 'upload'
    | 'photocorrection'
    | 'flashcards'
    | 'history'
    | 'essays';
  examRawText?: string;
  structuredExam?: any;
  summaryTransfer?: BetronSummaryTransfer;
  transferId?: number;
  flashcardContent?: string;
  flashcardTopic?: string;
}

interface BetronMascotProps {
  userEmail?: string;
  userProfile?: UserProfile;
  onNavigateToModule: (payload: BetronActionPayload) => void;
  isHidden?: boolean;
  onHiddenChange?: (hidden: boolean) => void;
}

export const BetronRestoreButton: React.FC<{ onClick: () => void; className?: string }> = ({
  onClick,
  className = ''
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`inline-flex items-center gap-1 text-[11px] text-slate-400 dark:text-slate-500 hover:text-emerald-600 dark:hover:text-emerald-400 opacity-80 hover:opacity-100 transition-colors cursor-pointer whitespace-nowrap ${className}`}
    title="Trazer o mascote Betron de volta à tela"
    aria-label="Mostrar mascote Betron"
  >
    <Bot className="w-3 h-3 shrink-0" />
    <span>Mostrar Betron</span>
  </button>
);

interface ChatMessage {
  id: string;
  sender: 'user' | 'betron';
  text: string;
  timestamp: string;
  action?: 'study_tip' | 'open_module1';
  structuredData?: {
    studyTips?: string[];
  };
}

/**
 * Avatar SVG exclusivo do Betron: O Besouro-Robô futurista
 * Com circuitos luminosos esmeralda, carapaça mecânica e olhos LED
 */
export const BetronAvatar: React.FC<{ size?: number; isThinking?: boolean; mood?: 'idle' | 'happy' | 'focused' }> = ({
  size = 48,
  isThinking = false,
  mood = 'idle'
}) => {
  return (
    <div
      className="relative flex items-center justify-center select-none"
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`w-full h-full filter drop-shadow-md transition-transform duration-300 ${
          isThinking ? 'animate-pulse' : 'hover:scale-105'
        }`}
      >
        <defs>
          <linearGradient id="betron-shell" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0f172a" />
            <stop offset="40%" stopColor="#064e3b" />
            <stop offset="85%" stopColor="#047857" />
            <stop offset="100%" stopColor="#10b981" />
          </linearGradient>

          <linearGradient id="betron-accent" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#34d399" />
            <stop offset="100%" stopColor="#06b6d4" />
          </linearGradient>

          <linearGradient id="betron-metal" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>

          <linearGradient id="betron-book-cover" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="50%" stopColor="#dc2626" />
            <stop offset="100%" stopColor="#991b1b" />
          </linearGradient>

          <linearGradient id="betron-gold-accent" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fde047" />
            <stop offset="100%" stopColor="#d97706" />
          </linearGradient>

          <filter id="neon-glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Patas Mecânicas Articuladas Traseiras */}
        <g stroke="#334155" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          {/* Traseira Esquerda */}
          <path d="M 38 78 Q 18 84 14 96 Q 12 100 16 102" />
          {/* Traseira Direita */}
          <path d="M 82 78 Q 102 84 106 96 Q 108 100 104 102" />
        </g>

        {/* Antenas Biomecânicas */}
        <g stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" filter="url(#neon-glow)">
          <path d="M 50 30 Q 38 16 26 12" />
          <circle cx="26" cy="12" r="3.5" fill="#34d399" />

          <path d="M 70 30 Q 82 16 94 12" />
          <circle cx="94" cy="12" r="3.5" fill="#34d399" />
        </g>

        {/* Carapaça / Élitros Principais do Besouro */}
        <ellipse cx="60" cy="72" rx="34" ry="38" fill="url(#betron-shell)" stroke="#10b981" strokeWidth="2" />

        {/* Fenda Central das Asas / Divisão Élitros */}
        <line x1="60" y1="36" x2="60" y2="108" stroke="#047857" strokeWidth="2.5" />

        {/* Circuitos Luminosos Neon nos Élitros */}
        <g stroke="#34d399" strokeWidth="1.5" strokeLinecap="round" opacity="0.85">
          <path d="M 44 54 L 38 64 L 46 76 L 40 88" />
          <path d="M 76 54 L 82 64 L 74 76 L 80 88" />
          <circle cx="38" cy="64" r="1.8" fill="#34d399" />
          <circle cx="82" cy="64" r="1.8" fill="#34d399" />
          <circle cx="46" cy="76" r="1.8" fill="#34d399" />
          <circle cx="74" cy="76" r="1.8" fill="#34d399" />
        </g>

        {/* Reator Central / Núcleo do Betron */}
        <circle cx="60" cy="72" r="9" fill="#064e3b" stroke="#34d399" strokeWidth="2" filter="url(#neon-glow)" />
        <circle cx="60" cy="72" r="4.5" fill="#10b981" className={isThinking ? 'animate-ping' : ''} />

        {/* LIVRO VERMELHO SEGURADO NA PATA ESQUERDA */}
        <g id="betron-red-book">
          <g transform="rotate(-15 22 70)">
            {/* Capa de trás */}
            <rect x="7" y="52" width="24" height="34" rx="2.5" fill="#7f1d1d" stroke="#450a0a" strokeWidth="0.8" />
            {/* Páginas do livro */}
            <rect x="9" y="53" width="20" height="31" rx="1.5" fill="#fef9c3" stroke="#e2e8f0" strokeWidth="0.5" />
            <line x1="11" y1="81" x2="27" y2="81" stroke="#cbd5e1" strokeWidth="0.5" />
            <line x1="11" y1="82" x2="27" y2="82" stroke="#94a3b8" strokeWidth="0.5" />
            {/* Capa da frente vermelha vibrante */}
            <rect x="6" y="51" width="23" height="33" rx="2" fill="url(#betron-book-cover)" stroke="#fca5a5" strokeWidth="0.8" />
            {/* Lombada com detalhes dourados */}
            <rect x="6" y="51" width="4.5" height="33" rx="1" fill="#7f1d1d" />
            <line x1="7" y1="56" x2="9.5" y2="56" stroke="#fbbf24" strokeWidth="0.8" />
            <line x1="7" y1="78" x2="9.5" y2="78" stroke="#fbbf24" strokeWidth="0.8" />
            {/* Emblema dourado na capa */}
            <circle cx="18" cy="67" r="4" fill="#7f1d1d" stroke="#fbbf24" strokeWidth="1" />
            <polygon points="18,64 19.5,67 18,70 16.5,67" fill="#fde047" />
            {/* Marcador de página dourado */}
            <path d="M 17 51 L 17 45 L 19 47 L 21 45 L 21 51 Z" fill="#fbbf24" />
          </g>
          {/* Patas mecânicas segurando o livro vermelho */}
          <g stroke="#334155" strokeWidth="2.5" strokeLinecap="round">
            <path d="M 38 58 Q 28 62 21 66" />
            <path d="M 36 70 Q 26 73 20 76" />
            <circle cx="21" cy="66" r="2.2" fill="#10b981" />
            <circle cx="20" cy="76" r="2.2" fill="#10b981" />
          </g>
        </g>

        {/* CANETA PRETA SEGURADA NA PATA DIREITA */}
        <g id="betron-black-pen">
          <g transform="rotate(32 98 62)">
            {/* Corpo da caneta em preto brilhante */}
            <rect x="96" y="38" width="5.5" height="38" rx="2" fill="#0f172a" stroke="#334155" strokeWidth="0.8" />
            {/* Anel dourado */}
            <rect x="96" y="54" width="5.5" height="1.8" fill="url(#betron-gold-accent)" />
            {/* Clipe metálico prateado */}
            <rect x="95" y="41" width="1.6" height="13" rx="0.6" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="0.4" />
            {/* Ponta metálica prateada */}
            <polygon points="96,76 101.5,76 98.75,84" fill="#cbd5e1" stroke="#475569" strokeWidth="0.6" />
            {/* Ponta esferográfica preta */}
            <circle cx="98.75" cy="84" r="0.9" fill="#0f172a" />
            {/* Botão/Topo dourado */}
            <circle cx="98.75" cy="38.5" r="1.5" fill="#fbbf24" />
          </g>
          {/* Patas mecânicas segurando a caneta */}
          <g stroke="#334155" strokeWidth="2.5" strokeLinecap="round">
            <path d="M 82 56 Q 90 60 96 62" />
            <path d="M 84 68 Q 91 70 95 68" />
            <circle cx="96" cy="62" r="2.2" fill="#10b981" />
            <circle cx="95" cy="68" r="2.2" fill="#10b981" />
          </g>
        </g>

        {/* Cabeça Robótica */}
        <path
          d="M 42 38 C 42 24, 78 24, 78 38 C 78 44, 42 44, 42 38 Z"
          fill="url(#betron-metal)"
          stroke="#34d399"
          strokeWidth="1.8"
        />

        {/* Visor de LED / Olhos Cibernéticos do Betron */}
        <g fill="#00f5ff" filter="url(#neon-glow)">
          {mood === 'happy' ? (
            <>
              <path d="M 48 35 Q 52 30 56 35" stroke="#00f5ff" strokeWidth="2.5" fill="none" strokeLinecap="round" />
              <path d="M 64 35 Q 68 30 72 35" stroke="#00f5ff" strokeWidth="2.5" fill="none" strokeLinecap="round" />
            </>
          ) : (
            <>
              <ellipse cx="51" cy="34" rx="4.5" ry="3.5" fill="#00f5ff" />
              <ellipse cx="69" cy="34" rx="4.5" ry="3.5" fill="#00f5ff" />
              <circle cx="50" cy="33" r="1.3" fill="#ffffff" />
              <circle cx="68" cy="33" r="1.3" fill="#ffffff" />
            </>
          )}
        </g>

        {/* ÓCULOS INTELECTUAIS DO BETRON */}
        <g id="betron-glasses" filter="drop-shadow(0px 1px 2px rgba(0,0,0,0.5))">
          {/* Aro Esquerdo Dourado */}
          <circle cx="51" cy="34" r="7.8" fill="rgba(6, 182, 212, 0.12)" stroke="#fbbf24" strokeWidth="1.8" />
          {/* Aro Direito Dourado */}
          <circle cx="69" cy="34" r="7.8" fill="rgba(6, 182, 212, 0.12)" stroke="#fbbf24" strokeWidth="1.8" />
          {/* Ponte curvada central sobre o nariz/fronte */}
          <path d="M 58.8 34 Q 60 30.5 61.2 34" stroke="#fbbf24" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          {/* Hastes laterais */}
          <line x1="43.2" y1="34" x2="38" y2="34" stroke="#fbbf24" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="76.8" y1="34" x2="82" y2="34" stroke="#fbbf24" strokeWidth="1.6" strokeLinecap="round" />
          {/* Reflexo realista nas lentes */}
          <path d="M 47.5 30 L 53 35.5" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" opacity="0.8" />
          <path d="M 65.5 30 L 71 35.5" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" opacity="0.8" />
        </g>

        {/* Mandíbula frontal mecânica */}
        <path d="M 54 42 L 60 46 L 66 42" stroke="#34d399" strokeWidth="1.5" strokeLinecap="round" fill="none" />
      </svg>
    </div>
  );
};

const getDefaultVisiblePosition = () => {
  if (typeof window === 'undefined') return { x: 300, y: 500 };
  return {
    x: Math.max(12, window.innerWidth - 88),
    y: Math.max(12, window.innerHeight - 92)
  };
};

const clampToVisibleBounds = (x: number, y: number) => {
  if (typeof window === 'undefined') return { x, y };
  const minX = 12;
  const maxX = Math.max(minX, window.innerWidth - 80);
  const minY = 12;
  const maxY = Math.max(minY, window.innerHeight - 80);
  return {
    x: Math.min(Math.max(minX, x), maxX),
    y: Math.min(Math.max(minY, y), maxY)
  };
};

const isOffScreenZone = (x: number, y: number): boolean => {
  if (typeof window === 'undefined') return false;
  return (
    x < -16 ||
    x > window.innerWidth - 58 ||
    y < -16 ||
    y > window.innerHeight - 58
  );
};

export const BetronMascot: React.FC<BetronMascotProps> = ({
  userEmail,
  onNavigateToModule,
  isHidden: controlledHidden,
  onHiddenChange
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [internalHidden, setInternalHidden] = useState<boolean>(() =>
    getBetronHiddenPreference(userEmail)
  );
  const isHidden = controlledHidden !== undefined ? controlledHidden : internalHidden;

  const updateHiddenState = (nextHidden: boolean) => {
    setInternalHidden(nextHidden);
    saveBetronHiddenPreference(userEmail, nextHidden);
    onHiddenChange?.(nextHidden);
  };

  const [activeTab, setActiveTab] = useState<'chat' | 'study_tip'>('chat');

  // Mensagens do Chat (exclusivamente dúvidas, dicas de estudo e guia dos 7 módulos)
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome_1',
      sender: 'betron',
      text: 'Olá! Eu sou o **Betron**, seu assistente do **EducaTron**.\n\nAqui no chat posso ajudar você com:\n\n• **Dicas de Estudo** (Feynman, Active Recall, revisão espaçada, pegadinhas de banca e redação);\n• **Dicas do Sistema** sobre os 7 módulos:\n  1. **Resumos & Material (Vermelho)** — único local para enviar PDFs/fotos e gerar resumos;\n  2. **Videoaula + Leitura (Azul)** — tela dividida com videoaula do YouTube + resumo em Modo Leitura;\n  3. **Atividades Variadas (Amarelo)** — trilhas estilo Duolingo a partir dos resumos;\n  4. **Provas & Simulados (Roxo)** — gera simulados dos resumos com correção integrada;\n  5. **Correção Orientada por Foto (Rosa)** — fotografe atividades do caderno/livro para correção passo a passo;\n  6. **Redação Betron (Cinza Escuro)** — correção nas 5 competências do ENEM;\n  7. **Diagnóstico (Verde)** — evolução e boletim em PDF.\n\nComo posso ajudar nos seus estudos hoje?',
      timestamp: 'Agora'
    }
  ]);

  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [loadingStatusText, setLoadingStatusText] = useState('Betron está preparando sua resposta...');

  // Posição flutuante móvel do botão do Betron (arrastável pelo estudante para não cobrir nada)
  const [position, setPosition] = useState<{ x: number; y: number }>(() => {
    if (typeof window !== 'undefined') {
      const saved = getBetronPositionPreference(userEmail);
      if (saved) {
        return clampToVisibleBounds(saved.x, saved.y);
      }
      return getDefaultVisiblePosition();
    }
    return { x: 300, y: 500 };
  });

  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ pointerId: number; clientX: number; clientY: number; startX: number; startY: number } | null>(null);
  const latestPosRef = useRef<{ x: number; y: number }>(position);
  const hasMovedRef = useRef(false);
  const prevHiddenRef = useRef(isHidden);

  // Quando Betron volta a ficar visível (pelo botão no rodapé), garante posição visível na tela
  useEffect(() => {
    if (prevHiddenRef.current && !isHidden) {
      const visiblePos = getDefaultVisiblePosition();
      latestPosRef.current = visiblePos;
      setPosition(visiblePos);
      saveBetronPositionPreference(userEmail, visiblePos);
    }
    prevHiddenRef.current = isHidden;
  }, [isHidden, userEmail]);

  // Redefinir posição para o canto inferior direito padrão
  const handleResetPosition = () => {
    if (typeof window === 'undefined') return;
    const newPos = getDefaultVisiblePosition();
    latestPosRef.current = newPos;
    setPosition(newPos);
    saveBetronPositionPreference(userEmail, newPos);
  };

  // Mantém a posição dentro da tela caso a janela seja redimensionada
  useEffect(() => {
    const handleResize = () => {
      setPosition((prev) => {
        const clamped = clampToVisibleBounds(prev.x, prev.y);
        latestPosRef.current = clamped;
        return clamped;
      });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const applyDragCoordinates = (clientX: number, clientY: number) => {
    if (!dragStartRef.current || typeof window === 'undefined') return;
    const deltaX = clientX - dragStartRef.current.clientX;
    const deltaY = clientY - dragStartRef.current.clientY;

    if (Math.hypot(deltaX, deltaY) > 4) {
      hasMovedRef.current = true;
    }

    const outerMinX = -96;
    const outerMaxX = window.innerWidth + 24;
    const outerMinY = -96;
    const outerMaxY = window.innerHeight + 24;

    const nextX = Math.min(Math.max(outerMinX, dragStartRef.current.startX + deltaX), outerMaxX);
    const nextY = Math.min(Math.max(outerMinY, dragStartRef.current.startY + deltaY), outerMaxY);

    latestPosRef.current = { x: nextX, y: nextY };
    setPosition({ x: nextX, y: nextY });
  };

  const finalizeDrag = () => {
    setIsDragging(false);
    dragStartRef.current = null;

    const finalPos = latestPosRef.current;
    if (isOffScreenZone(finalPos.x, finalPos.y)) {
      hasMovedRef.current = false;
      const defaultPos = getDefaultVisiblePosition();
      latestPosRef.current = defaultPos;
      setPosition(defaultPos);
      saveBetronPositionPreference(userEmail, defaultPos);
      setIsOpen(false);
      updateHiddenState(true);
      return;
    }

    const clamped = clampToVisibleBounds(finalPos.x, finalPos.y);
    latestPosRef.current = clamped;
    setPosition(clamped);
    saveBetronPositionPreference(userEmail, clamped);
  };

  // Início do arrasto via Pointer Events (Mouse, Touch e Caneta)
  const handlePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    // Apenas botão principal (esquerdo) ou toque
    if (e.button !== 0 && e.pointerType === 'mouse') return;

    e.preventDefault();
    e.stopPropagation();

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignora se não suportado
    }

    dragStartRef.current = {
      pointerId: e.pointerId,
      clientX: e.clientX,
      clientY: e.clientY,
      startX: position.x,
      startY: position.y
    };
    latestPosRef.current = { x: position.x, y: position.y };
    hasMovedRef.current = false;
    setIsDragging(true);
  };

  // Movimento de arrasto fluido
  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!dragStartRef.current || dragStartRef.current.pointerId !== e.pointerId) return;
    applyDragCoordinates(e.clientX, e.clientY);
  };

  // Finalização do arrasto
  const handlePointerUp = (e: React.PointerEvent<HTMLElement>) => {
    if (!dragStartRef.current || dragStartRef.current.pointerId !== e.pointerId) return;

    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignora
    }

    finalizeDrag();
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLElement>) => {
    if (!dragStartRef.current || dragStartRef.current.pointerId !== e.pointerId) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignora
    }
    setIsDragging(false);
    dragStartRef.current = null;
    const clamped = clampToVisibleBounds(latestPosRef.current.x, latestPosRef.current.y);
    latestPosRef.current = clamped;
    setPosition(clamped);
  };

  // Fallback global de captura de ponteiro na janela durante o arrasto
  useEffect(() => {
    if (!isDragging) return;

    const handleWindowPointerMove = (e: PointerEvent) => {
      if (!dragStartRef.current || dragStartRef.current.pointerId !== e.pointerId) return;
      applyDragCoordinates(e.clientX, e.clientY);
    };

    const handleWindowPointerUp = (e: PointerEvent) => {
      if (!dragStartRef.current || dragStartRef.current.pointerId !== e.pointerId) return;
      finalizeDrag();
    };

    window.addEventListener('pointermove', handleWindowPointerMove);
    window.addEventListener('pointerup', handleWindowPointerUp);
    window.addEventListener('pointercancel', handleWindowPointerUp);

    return () => {
      window.removeEventListener('pointermove', handleWindowPointerMove);
      window.removeEventListener('pointerup', handleWindowPointerUp);
      window.removeEventListener('pointercancel', handleWindowPointerUp);
    };
  }, [isDragging]);

  const isDraggingOffScreen = isDragging && isOffScreenZone(position.x, position.y);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen, activeTab]);

  // Envia mensagem separando Chat / Dicas (redireciona envios de material/resumo para o Módulo 1)
  const sendMessage = async (
    userText: string,
    mode: BetronMode = 'chat'
  ) => {
    if (!userText.trim()) return;

    const detectedMode = detectBetronMode(userText, mode, '');
    const asksForUploadOrSummary =
      detectedMode === 'generate_summary' ||
      (detectedMode as string) === 'organize_notes' ||
      /\b(enviar\s+(foto|pdf|arquivo|material)|subir\s+(foto|pdf|arquivo)|gerar\s+resumo|fazer\s+resumo)\b/i.test(
        userText
      );

    const userMsg: ChatMessage = {
      id: `msg_user_${Date.now()}`,
      sender: 'user',
      text: userText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setMessages((prev) => [...prev, userMsg]);

    if (asksForUploadOrSummary) {
      const redirectMsg: ChatMessage = {
        id: `msg_betron_${Date.now() + 1}`,
        sender: 'betron',
        text: 'O envio de arquivos PDF, fotos do caderno e geração de resumos agora é feito exclusivamente no **Módulo 1 — Material de Estudo & Resumos (Vermelho)**, onde você pode escolher a disciplina, dar nome ao conteúdo, ler em Modo Leitura, baixar em PDF e enviar direto para o Módulo 2!',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        action: 'open_module1'
      };
      setMessages((prev) => [...prev, redirectMsg]);
      return;
    }

    const effectiveApiMode: BetronMode =
      detectedMode === 'study_tip' ? 'study_tip' : 'chat';

    setIsLoading(true);
    setLoadingStatusText('Betron está preparando sua resposta...');

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 50000);

      const res = await fetch('/api/betron', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'chat',
          message: userText,
          mode: effectiveApiMode,
          history: messages.slice(-5).map((m) => ({ sender: m.sender, text: m.text }))
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (res.ok) {
        const data = await res.json();
        const safeAction =
          data.action === 'study_tip'
            ? 'study_tip'
            : data.action === 'open_module1'
            ? 'open_module1'
            : undefined;
        const betronMsg: ChatMessage = {
          id: `msg_betron_${Date.now()}`,
          sender: 'betron',
          text: data.reply || 'Como posso ajudar com dicas de estudo ou do sistema agora?',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          action: safeAction,
          structuredData: data.structuredData
        };
        setMessages((prev) => [...prev, betronMsg]);
      } else {
        throw new Error('Falha na resposta da API');
      }
    } catch {
      const fallbackMsg: ChatMessage = {
        id: `msg_betron_${Date.now()}`,
        sender: 'betron',
        text: 'Houve uma breve oscilação na conexão. Tente novamente ou confira as dicas na aba ao lado.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages((prev) => [...prev, fallbackMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendChatMessage = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (isLoading || !inputMessage.trim()) return;
    const txt = inputMessage;
    setInputMessage('');
    void sendMessage(txt, 'chat');
  };

  const handleRequestTip = (topicName?: string) => {
    setActiveTab('chat');
    void sendMessage(
      topicName
        ? `Betron, me dê uma dica ou mnemônico sobre ${topicName}!`
        : 'Betron, me dê uma super dica de estudos ou mnemônico de prova!',
      'study_tip'
    );
  };

  if (isHidden && !isOpen) {
    return null;
  }

  return (
    <>
      {/* BOTÃO FLUTUANTE ARRASTÁVEL DO BETRON (ARRASTE PARA FORA DA TELA PARA OCULTAR) */}
      {!isOpen && !isHidden && (
        <div
          style={{
            position: 'fixed',
            left: `${position.x}px`,
            top: `${position.y}px`,
            zIndex: 9999,
            touchAction: 'none'
          }}
          className="fixed z-[9999] select-none touch-none"
        >
          {/* Botão Principal do Betron com Suporte Total a Arraste */}
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerCancel}
            onClick={() => {
              if (hasMovedRef.current) {
                hasMovedRef.current = false;
                return;
              }
              setIsOpen(true);
            }}
            title="Abrir assistente Betron (arraste para fora da tela para ocultar)"
            aria-label="Abrir assistente Betron"
            className={`relative group p-2.5 rounded-full bg-gradient-to-br from-slate-950 via-slate-900 to-emerald-950 border-2 shadow-2xl cursor-grab active:cursor-grabbing transition-all duration-150 ${
              isDraggingOffScreen
                ? 'opacity-45 scale-75 border-rose-400 shadow-rose-500/40 ring-4 ring-rose-400/50 cursor-grabbing'
                : isDragging
                ? 'scale-110 border-emerald-500/80 shadow-emerald-400/60 cursor-grabbing ring-4 ring-emerald-500/40'
                : 'border-emerald-500/60 shadow-emerald-500/30 hover:border-emerald-400 hover:shadow-emerald-500/50 hover:scale-105 active:scale-95'
            }`}
          >
            {/* Anel de Pulso de Energia */}
            <span className="absolute -inset-1 rounded-full bg-emerald-500/20 group-hover:bg-emerald-500/40 animate-pulse blur-sm pointer-events-none" />

            <div className="relative pointer-events-none">
              <BetronAvatar size={50} />
              {/* Badge de Ativo */}
              <span className="absolute -bottom-1 -right-1 flex h-3.5 w-3.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-emerald-500 border-2 border-slate-950"></span>
              </span>
            </div>
          </div>
        </div>
      )}

      {/* GAVETA / PAINEL LATERAL EXPANSÍVEL DO BETRON */}
      {isOpen && (
        <div className="fixed inset-y-0 right-0 sm:right-6 sm:bottom-6 sm:top-auto z-50 w-full sm:w-[460px] sm:h-[650px] sm:max-h-[88vh] bg-slate-950/95 sm:rounded-2xl border border-emerald-500/30 shadow-2xl shadow-emerald-950/50 backdrop-blur-xl flex flex-col overflow-hidden transition-all duration-300 animate-in slide-in-from-bottom-5">
          {/* CABEÇALHO DO BETRON */}
          <div className="relative px-4 py-3 bg-gradient-to-r from-slate-900 via-slate-900 to-emerald-950/70 border-b border-emerald-500/20 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-1 rounded-xl bg-slate-900 border border-emerald-500/30">
                <BetronAvatar size={38} isThinking={isLoading} mood={isLoading ? 'focused' : 'happy'} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-white text-base tracking-wide flex items-center gap-1.5">
                    Betron
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                      Assistente v2.5
                    </span>
                  </h3>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-emerald-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Besouro-Robô Educacional</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <ThemeToggle showLabel={false} />
              <button
                onClick={handleResetPosition}
                className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-300 hover:bg-slate-800/80 transition-colors"
                title="Redefinir posição do Betron no canto inferior da tela"
              >
                <Move className="w-4 h-4" />
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors"
                title="Minimizar Betron"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* BARRA DE NAVEGAÇÃO DE ABAS */}
          <div className="px-3 pt-2 pb-1 bg-slate-900/60 border-b border-slate-800 flex items-center gap-1 overflow-x-auto text-xs scrollbar-none">
            <button
              onClick={() => setActiveTab('chat')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
                activeTab === 'chat'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Conversar</span>
            </button>

            <button
              onClick={() => setActiveTab('study_tip')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-all cursor-pointer ${
                activeTab === 'study_tip'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>Dicas</span>
            </button>
          </div>

          {/* CORPO DO PAINEL */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-sm">
            {/* ABA 1: CHAT & DÚVIDAS */}
            {activeTab === 'chat' && (
              <>
                {messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col ${m.sender === 'user' ? 'items-end' : 'items-start'}`}
                  >
                    <div className="flex items-start gap-2 max-w-[90%]">
                      {m.sender === 'betron' && (
                        <div className="mt-1 flex-shrink-0">
                          <BetronAvatar size={24} />
                        </div>
                      )}

                      <div
                        className={`p-3 rounded-2xl ${
                          m.sender === 'user'
                            ? 'bg-emerald-600 text-white rounded-tr-none shadow-md'
                            : 'bg-slate-900 border border-slate-800 text-slate-200 rounded-tl-none shadow-md'
                        }`}
                      >
                        <div className="whitespace-pre-wrap leading-relaxed text-xs sm:text-sm">
                          {m.text}
                        </div>

                        {m.action === 'open_module1' && (
                          <div className="mt-3">
                            <button
                              type="button"
                              onClick={() => {
                                setIsOpen(false);
                                onNavigateToModule({ targetModule: 'summaries' });
                              }}
                              className="w-full flex items-center justify-center gap-2 py-2 px-3 bg-[#800020] hover:bg-[#9a0026] text-white font-bold text-xs rounded-lg transition-colors cursor-pointer"
                            >
                              <BookOpen className="w-3.5 h-3.5" />
                              <span>Abrir Módulo 1 (Enviar PDF / Fotos)</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}

                        {m.action === 'study_tip' && m.structuredData?.studyTips && (
                          <div className="mt-3 space-y-2">
                            {m.structuredData.studyTips.map((tip, idx) => (
                              <div key={idx} className="p-2.5 bg-slate-950/80 rounded-lg border border-amber-500/30 text-xs text-amber-200/90 flex items-start gap-2">
                                <Zap className="w-4 h-4 text-amber-400 flex-shrink-0 mt-0.5" />
                                <span>{tip}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    <span className="text-[10px] text-slate-500 mt-1 px-1">{m.timestamp}</span>
                  </div>
                ))}

                {isLoading && (
                  <div className="flex items-center gap-2 p-3 bg-slate-900/80 rounded-xl border border-emerald-500/20 text-xs text-emerald-400 animate-pulse">
                    <BetronAvatar size={22} isThinking={true} />
                    <span>{loadingStatusText}</span>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </>
            )}

            {/* ABA 3: DICAS DE ESTUDO & DICAS DO APLICATIVO */}
            {activeTab === 'study_tip' && (
              <div className="space-y-3">
                <div className="text-xs font-semibold text-slate-300 flex items-center gap-2">
                  <Lightbulb className="w-4 h-4 text-amber-400" />
                  <span>Dicas de Estudo &amp; Uso do Aplicativo</span>
                </div>

                <div className="grid grid-cols-1 gap-2.5">
                  <div
                    onClick={() => handleRequestTip('Técnica de Feynman e organização de estudos')}
                    className="p-3 rounded-xl bg-slate-900 border border-slate-800 hover:border-emerald-500/50 cursor-pointer transition-all group"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-xs text-emerald-300 group-hover:text-emerald-200">
                        🎯 Técnica de Feynman
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-emerald-400 group-hover:translate-x-0.5 transition-all" />
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Aprenda a simplificar conteúdos complexos explicando com clareza.
                    </p>
                  </div>

                  <div
                    onClick={() => handleRequestTip('Alertas de Pegadinhas de Provas')}
                    className="p-3 rounded-xl bg-slate-900 border border-slate-800 hover:border-amber-500/50 cursor-pointer transition-all group"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-xs text-amber-300 group-hover:text-amber-200">
                        ⚠️ Alertas de Pegadinhas (Bancas)
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-amber-400 group-hover:translate-x-0.5 transition-all" />
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Descubra como bancas como CEBRASPE, ENEM e FGV formulam distratores.
                    </p>
                  </div>

                  <div
                    onClick={() => {
                      setActiveTab('chat');
                      sendMessage('Como funciona o fluxo do Módulo 1 (Resumos), Módulo 2 (Videoaula), Módulo 3 (Atividades) e Módulo 4 (Provas)?');
                    }}
                    className="p-3 rounded-xl bg-slate-900 border border-slate-800 hover:border-blue-500/50 cursor-pointer transition-all group"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-xs text-blue-300 group-hover:text-blue-200">
                        📘 Dica do App: Resumos (M1), Videoaula (M2), Atividades (M3) &amp; Provas (M4)
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-blue-400 group-hover:translate-x-0.5 transition-all" />
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Crie seu resumo no M1, assista à videoaula no M2, treine no M3 e faça provas no M4.
                    </p>
                  </div>

                  <div
                    onClick={() => {
                      setActiveTab('chat');
                      sendMessage('Como usar o Módulo 5 (Correção por Foto), o Módulo 7 (Diagnóstico) e o PWA?');
                    }}
                    className="p-3 rounded-xl bg-slate-900 border border-slate-800 hover:border-emerald-500/50 cursor-pointer transition-all group"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-xs text-emerald-300 group-hover:text-emerald-200">
                        💾 Dica do App: Correção por Foto (M5), Diagnóstico (M7) &amp; PWA
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-emerald-400 group-hover:translate-x-0.5 transition-all" />
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Corrija tarefas do caderno por foto no M5 e exporte relatórios no Módulo 7.
                    </p>
                  </div>

                  <div
                    onClick={() => handleRequestTip('Dicas para Redação Nota 1000 (Competência 5 e repertório)')}
                    className="p-3 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-500 cursor-pointer transition-all group"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-xs text-slate-200 group-hover:text-white">
                        ✍️ Dica de Estudo: Redação Betron (Módulo 6)
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-slate-300 group-hover:translate-x-0.5 transition-all" />
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      Os 5 elementos obrigatórios da proposta de intervenção para gabaritar a redação.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* PERGUNTAS RÁPIDAS SUGERIDAS (NO CHAT) */}
          {activeTab === 'chat' && (
            <div className="px-3 py-1.5 bg-slate-900/40 border-t border-slate-800/80 flex items-center gap-1.5 overflow-x-auto text-[11px] scrollbar-none">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onNavigateToModule({ targetModule: 'summaries' });
                }}
                className="whitespace-nowrap px-2.5 py-1 rounded-full bg-[#800020]/30 border border-[#ff5c5c]/50 hover:bg-[#800020]/50 text-rose-200 transition-colors flex-shrink-0 cursor-pointer inline-flex items-center gap-1"
              >
                <BookOpen className="w-3 h-3" />
                <span>Módulo 1 (Enviar PDF/Fotos)</span>
              </button>
              <button
                onClick={() => handleRequestTip('técnicas de memorização e revisão espaçada')}
                className="whitespace-nowrap px-2.5 py-1 rounded-full bg-amber-600/30 border border-amber-500/50 hover:bg-amber-600/50 text-amber-200 transition-colors flex-shrink-0 cursor-pointer"
              >
                💡 Dicas de Estudo
              </button>
              <button
                onClick={() => sendMessage('Como funciona o EducaTron e cada um dos 7 módulos?')}
                className="whitespace-nowrap px-2.5 py-1 rounded-full bg-emerald-950/80 border border-emerald-800/60 hover:bg-emerald-900 text-emerald-200 transition-colors flex-shrink-0 cursor-pointer"
              >
                📱 Dicas do Sistema
              </button>
              <button
                onClick={() => sendMessage('Como gerar o relatório em PDF no Módulo 7?')}
                className="whitespace-nowrap px-2.5 py-1 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors flex-shrink-0 cursor-pointer"
              >
                Relatório PDF
              </button>
              <button
                onClick={() => handleRequestTip('Redação Nota 1000 e Competência 5 do ENEM')}
                className="whitespace-nowrap px-2.5 py-1 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors flex-shrink-0 cursor-pointer"
              >
                ✍️ Redação Nota 1000
              </button>
            </div>
          )}

          {/* CAMPO DE ENTRADA DO CHAT (APENAS PERGUNTAS DE TEXTO) */}
          {activeTab === 'chat' && (
            <form onSubmit={handleSendChatMessage} className="p-3 bg-slate-900 border-t border-slate-800 flex items-center gap-2">
              <input
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                placeholder="Peça uma dica de estudo ou tire dúvidas sobre os 7 módulos..."
                disabled={isLoading}
                className="flex-1 px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 transition-colors disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!inputMessage.trim() || isLoading}
                className="p-2.5 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white rounded-xl transition-colors shadow-sm flex items-center justify-center flex-shrink-0 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          )}
        </div>
      )}
    </>
  );
};
