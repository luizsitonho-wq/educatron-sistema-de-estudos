import React, { useEffect, useMemo, useState } from 'react';
import {
  FileUp,
  BarChart3,
  Layers,
  Clock,
  FileText,
  Award,
  Flame,
  Zap,
  PenTool,
  ChevronRight,
  Sparkles,
  BookOpen,
  BookMarked,
  Megaphone,
  PlayCircle,
  Trash2,
  Camera,
  Eye,
  Download,
  X,
  CheckCircle2,
  Trophy
} from 'lucide-react';
import {
  ActivitiesStorageState,
  ActivityTrail,
  BetronSummaryTransfer,
  Exam,
  ExamCategory,
  PhotoCorrectionRecord,
  SavedSummaryRecord,
  SystemConfigRecord,
  SystemModuleKey,
  SystemModuleOverride,
  UserProfile,
  EssayCorrectionResult,
  EssayExamModel
} from '../types';
import { ActiveTab } from '../components/Navbar';
import { CetiColorBar } from '../components/CetiBrandMark';
import {
  isCetiStudentProfile,
  getLocalEssayState,
  hydrateEssayStateFromIdb,
  getLocalActivitiesState,
  saveLocalActivitiesState,
  hydrateActivitiesStateFromIdb
} from '../services/localStorageDb';
import { resolveAccurateExamYear } from '../utils/examYear';
import { databaseService, DEFAULT_ESSAY_BANCAS } from '../services/databaseService';
import { downloadNotesPdf } from '../services/betronPdfNotesGenerator';
import { buildSummaryTransferFromTrail } from '../services/betronSummaryUtils';
import {
  ReadingSummaryData,
  SummaryReadingModal
} from '../components/SummaryReadingModal';
import { formatLocalDate, formatEssayCorrectedAt } from '../utils/dateTime';

interface HomeViewProps {
  exams: Exam[];
  userEmail?: string;
  userProfile: UserProfile;
  systemConfig?: SystemConfigRecord;
  avisoGeral?: string;
  onSelectExam: (exam: Exam) => void;
  onDeleteExam?: (examId: string) => void;
  onNavigate: (tab: ActiveTab) => void;
  onOpenGuide: () => void;
  onSendSummaryToModule2?: (transfer: BetronSummaryTransfer) => void;
  onSendSummaryToModule3?: (transfer: BetronSummaryTransfer) => void;
  onSendSummaryToModule4?: (transfer: BetronSummaryTransfer) => void;
}

function toSummaryReadingData(summary: SavedSummaryRecord): ReadingSummaryData {
  return {
    summaryTitle: summary.summaryTitle,
    subject: summary.subject,
    topic: summary.topic,
    overview: summary.overview,
    keyPoints: summary.keyPoints || [],
    keyTopics: summary.keyTopics || [],
    examTip: summary.examTip,
    fullSummaryText: summary.fullSummaryText
  };
}

function toSummaryModuleTransfer(summary: SavedSummaryRecord): BetronSummaryTransfer {
  return {
    transferId: Date.now(),
    title: summary.summaryTitle,
    subject: summary.subject,
    topic: summary.topic,
    overview: summary.overview || '',
    keyTopics: summary.keyTopics || [],
    keyPoints: summary.keyPoints || [],
    examTip: summary.examTip,
    fullSummaryText: summary.fullSummaryText
  };
}

function parseHexRgb(hex: string): [number, number, number] | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixRgb(
  rgb: [number, number, number],
  target: [number, number, number],
  weight: number
): string {
  const r = Math.round(rgb[0] * (1 - weight) + target[0] * weight);
  const g = Math.round(rgb[1] * (1 - weight) + target[1] * weight);
  const b = Math.round(rgb[2] * (1 - weight) + target[2] * weight);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function buildCourseHeroVars(hexColor?: string): React.CSSProperties | undefined {
  if (!hexColor) return undefined;
  const rgb = parseHexRgb(hexColor);
  if (!rgb) return undefined;
  const luminance = (0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2]) / 255;
  const midDarken = luminance > 0.62 ? 0.34 : luminance > 0.48 ? 0.18 : 0;
  const fromColor = mixRgb(rgb, [0, 0, 0], Math.max(0.12, midDarken + 0.08));
  const viaColor = midDarken > 0 ? mixRgb(rgb, [0, 0, 0], midDarken) : hexColor;
  const toColor = mixRgb(rgb, [0, 0, 0], Math.max(0.42, midDarken + 0.32));
  const borderColor = mixRgb(rgb, [0, 0, 0], Math.max(0.28, midDarken + 0.2));
  const glowLight = mixRgb(rgb, [255, 255, 255], 0.22);
  const glowDeep = mixRgb(rgb, [0, 0, 0], 0.32);

  return {
    '--hero-from': fromColor,
    '--hero-via': viaColor,
    '--hero-to': toColor,
    '--hero-border': borderColor,
    '--hero-shadow': `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.40)`,
    '--hero-glow-radial': `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0.45)`,
    '--hero-glow-light': glowLight,
    '--hero-glow-deep': glowDeep
  } as React.CSSProperties;
}

const BackgroundBookSilhouette: React.FC<{ className?: string; themed?: boolean }> = ({
  className = '',
  themed = false
}) => (
  <div className={`absolute inset-0 pointer-events-none overflow-hidden select-none ${className}`}>
    {/* Brilho especular vibrante e tecnológico acompanhando a cor da placa */}
    <div
      className={
        themed
          ? 'absolute inset-0 bg-[radial-gradient(circle_at_78%_28%,var(--hero-glow-radial),transparent_72%)]'
          : 'absolute inset-0 bg-[radial-gradient(circle_at_78%_28%,rgba(239,28,28,0.44),rgba(185,12,12,0.16)_48%,transparent_75%)]'
      }
    />
    <div
      className={
        themed
          ? 'absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-white/15 via-white/5 to-transparent'
          : 'absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-white/15 via-red-100/5 to-transparent'
      }
    />
    <div
      className={`absolute -top-24 -right-12 w-[460px] h-[460px] rounded-full blur-3xl ${
        themed ? 'bg-[var(--hero-glow-light)]/30' : 'bg-[#e61212]/30'
      }`}
    />
    <div
      className={`absolute -bottom-32 right-1/4 w-[420px] h-[420px] rounded-full blur-3xl ${
        themed ? 'bg-[var(--hero-glow-deep)]/35' : 'bg-[#b80000]/30'
      }`}
    />
    <div
      className={`absolute top-1/3 -left-16 w-72 h-72 rounded-full blur-3xl ${
        themed ? 'bg-[var(--hero-glow-light)]/20' : 'bg-[#dc1414]/15'
      }`}
    />

    {/* Grade e matriz tecnológica sutil */}
    <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:36px_36px] opacity-60" />
    <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.18)_1px,transparent_1px)] [background-size:18px_18px] opacity-25" />

    {/* Malha geométrica e ondas fluidas tecnológicas ao longo da placa */}
    <svg
      viewBox="0 0 1200 420"
      preserveAspectRatio="none"
      className="absolute inset-0 w-full h-full opacity-65"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="crimsonWaveA" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.03" />
          <stop offset="50%" stopColor="#ffffff" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#fef2f2" stopOpacity="0.34" />
        </linearGradient>
        <linearGradient id="crimsonWaveB" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.02" />
          <stop offset="55%" stopColor="#fee2e2" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.26" />
        </linearGradient>
      </defs>

      {/* Conexões sutis de rede inspiradas na logo */}
      <g stroke="#ffffff" strokeOpacity="0.12" strokeWidth="1">
        <line x1="70" y1="75" x2="210" y2="45" />
        <line x1="210" y1="45" x2="360" y2="95" />
        <line x1="360" y1="95" x2="520" y2="55" />
        <line x1="70" y1="75" x2="165" y2="170" />
        <line x1="165" y1="170" x2="360" y2="95" />
        <line x1="940" y1="65" x2="1095" y2="45" />
        <line x1="1095" y1="45" x2="1155" y2="145" />
        <circle cx="210" cy="45" r="3" fill="#ffffff" fillOpacity="0.22" stroke="none" />
        <circle cx="360" cy="95" r="2.5" fill="#ffffff" fillOpacity="0.2" stroke="none" />
        <circle cx="520" cy="55" r="3" fill="#ffffff" fillOpacity="0.18" stroke="none" />
        <circle cx="1095" cy="45" r="3.5" fill="#ffffff" fillOpacity="0.24" stroke="none" />
      </g>

      {/* Ondas fluidas */}
      <path
        d="M -40 325 C 210 245, 450 385, 740 275 C 950 195, 1085 240, 1240 160"
        stroke="url(#crimsonWaveA)"
        strokeWidth="2"
      />
      <path
        d="M -40 360 C 260 280, 500 405, 790 305 C 985 235, 1110 280, 1240 215"
        stroke="url(#crimsonWaveB)"
        strokeWidth="1.4"
        strokeDasharray="6 6"
      />
      <path
        d="M 220 415 C 460 320, 650 365, 890 250 C 1040 180, 1140 195, 1240 125"
        stroke="url(#crimsonWaveA)"
        strokeWidth="1.2"
        opacity="0.7"
      />
    </svg>

    {/* Livro Aberto Maior e Mais Suave (estilo translúcido e tecnológico à direita) */}
    <div className="absolute inset-y-0 right-0 flex items-center justify-end pr-0 sm:pr-2 md:pr-4">
      <svg
        viewBox="0 0 340 250"
        className="w-80 h-60 sm:w-[430px] sm:h-[320px] md:w-[540px] md:h-[395px] opacity-40 sm:opacity-48 mr-[-38px] sm:mr-[-16px] md:mr-2 transition-all duration-700"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="softBookCoverGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.34" />
            <stop offset="50%" stopColor="#fef2f2" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.1" />
          </linearGradient>
          <linearGradient id="softPageLeftGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.1" />
          </linearGradient>
          <linearGradient id="softPageRightGrad" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.08" />
          </linearGradient>
          <linearGradient id="softFlowGrad" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.7" />
            <stop offset="55%" stopColor="#fee2e2" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#bef264" stopOpacity="0.65" />
          </linearGradient>
        </defs>

        {/* Órbitas suaves tecnológicas envolvendo o livro */}
        <ellipse
          cx="172"
          cy="134"
          rx="144"
          ry="54"
          transform="rotate(-9 172 134)"
          stroke="#ffffff"
          strokeWidth="1"
          strokeOpacity="0.28"
          strokeDasharray="5 7"
        />
        <ellipse
          cx="172"
          cy="130"
          rx="120"
          ry="42"
          transform="rotate(7 172 130)"
          stroke="#ffffff"
          strokeWidth="1"
          strokeOpacity="0.2"
        />

        {/* Capa / Base arredondada e suave do livro */}
        <path
          d="M 172 208 Q 108 225 36 205 L 30 192 Q 106 212 172 194 Q 238 212 314 192 L 308 205 Q 236 225 172 208 Z"
          fill="url(#softBookCoverGrad)"
          stroke="#ffffff"
          strokeOpacity="0.32"
          strokeWidth="1"
        />

        {/* Camada externa suave das páginas */}
        <path
          d="M 172 192 C 120 170 72 173 42 186 L 42 82 C 72 69 120 66 172 88 Z"
          fill="url(#softPageLeftGrad)"
          stroke="#ffffff"
          strokeWidth="1.2"
          strokeOpacity="0.4"
        />
        <path
          d="M 172 192 C 224 170 272 173 302 186 L 302 82 C 272 69 224 66 172 88 Z"
          fill="url(#softPageRightGrad)"
          stroke="#ffffff"
          strokeWidth="1.2"
          strokeOpacity="0.4"
        />

        {/* Folhas internas flutuantes com curvas fluidas */}
        <path
          d="M 172 183 C 126 163 82 166 54 177 L 58 75 C 86 64 128 62 172 84 Z"
          fill="#ffffff"
          fillOpacity="0.16"
          stroke="#ffffff"
          strokeWidth="1.15"
          strokeOpacity="0.52"
        />
        <path
          d="M 172 183 C 218 163 262 166 290 177 L 286 75 C 258 64 216 62 172 84 Z"
          fill="#ffffff"
          fillOpacity="0.13"
          stroke="#ffffff"
          strokeWidth="1.15"
          strokeOpacity="0.52"
        />

        {/* Lombada central luminosa */}
        <path
          d="M 172 80 L 172 200"
          stroke="#ffffff"
          strokeOpacity="0.55"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Linhas suaves de conteúdo e trilhas na página esquerda */}
        <line x1="76" y1="98" x2="150" y2="105" stroke="#ffffff" strokeWidth="1.4" strokeOpacity="0.38" strokeLinecap="round" />
        <line x1="76" y1="115" x2="138" y2="120" stroke="#ffffff" strokeWidth="1.3" strokeOpacity="0.32" strokeLinecap="round" />
        <line x1="76" y1="132" x2="148" y2="137" stroke="#ffffff" strokeWidth="1.3" strokeOpacity="0.35" strokeLinecap="round" />
        <path d="M 76 150 H 116 L 128 143 H 150" stroke="#ffffff" strokeWidth="1.2" strokeOpacity="0.35" strokeLinecap="round" />
        <circle cx="152" cy="143" r="2.3" fill="#ffffff" fillOpacity="0.6" />

        {/* Curva suave e nós conectados na página direita */}
        <path
          d="M 192 146 C 206 144, 214 126, 232 132 C 248 138, 256 108, 272 110"
          stroke="#ffffff"
          strokeWidth="1.6"
          strokeOpacity="0.5"
          strokeLinecap="round"
        />
        <circle cx="212" cy="133" r="2.4" fill="#ffffff" fillOpacity="0.7" />
        <circle cx="232" cy="132" r="2.2" fill="#ffffff" fillOpacity="0.65" />
        <circle cx="256" cy="113" r="2.8" fill="#bef264" fillOpacity="0.75" />
        <line x1="192" y1="101" x2="256" y2="96" stroke="#ffffff" strokeWidth="1.3" strokeOpacity="0.35" strokeLinecap="round" />

        {/* Fluxos ascendentes suaves saindo do livro */}
        <path
          d="M 172 82 C 160 54, 128 44, 98 32"
          stroke="url(#softFlowGrad)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeDasharray="4 4"
        />
        <path
          d="M 172 82 C 180 48, 212 36, 250 26"
          stroke="url(#softFlowGrad)"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M 172 82 C 198 62, 240 62, 282 46"
          stroke="#ffffff"
          strokeWidth="1.25"
          strokeOpacity="0.42"
          strokeLinecap="round"
          strokeDasharray="3 5"
        />

        {/* Nós flutuantes */}
        <circle cx="98" cy="32" r="3.4" fill="#ffffff" fillOpacity="0.72" />
        <circle cx="98" cy="32" r="7.5" stroke="#ffffff" strokeOpacity="0.28" strokeWidth="1" />
        <circle cx="250" cy="26" r="3.8" fill="#bef264" fillOpacity="0.78" />
        <circle cx="250" cy="26" r="8.5" stroke="#ffffff" strokeOpacity="0.28" strokeWidth="1" />
        <circle cx="282" cy="46" r="2.8" fill="#ffffff" fillOpacity="0.65" />
        <circle cx="172" cy="44" r="2.4" fill="#ffffff" fillOpacity="0.58" />
      </svg>
    </div>

    {/* Véu suave na esquerda para preservar legibilidade total sobre o vermelho puro forte */}
    <div className="absolute inset-0 bg-gradient-to-r from-[#5c0000]/65 via-[#8f0000]/25 to-transparent" />
  </div>
);

export const HomeView: React.FC<HomeViewProps> = ({
  exams,
  userEmail,
  userProfile,
  systemConfig,
  avisoGeral,
  onSelectExam,
  onDeleteExam,
  onNavigate,
  onSendSummaryToModule2,
  onSendSummaryToModule3,
  onSendSummaryToModule4
}) => {
  const effectiveEmail = (userEmail || userProfile.email || '').trim();
  const [selectedFilter, setSelectedFilter] = useState<'TODOS' | ExamCategory>('TODOS');
  const [confirmDeleteExamId, setConfirmDeleteExamId] = useState<string | null>(null);
  const [savedSummaries, setSavedSummaries] = useState<SavedSummaryRecord[]>(() =>
    databaseService.getSavedSummariesSync(effectiveEmail)
  );
  const [liveSystemConfig, setLiveSystemConfig] = useState<SystemConfigRecord>(
    () => systemConfig || databaseService.getSystemConfigSync()
  );
  const [selectedSubjectFilter, setSelectedSubjectFilter] = useState<string>('TODAS');
  const [confirmDeleteSummaryId, setConfirmDeleteSummaryId] = useState<string | null>(null);
  const [readingSummaryModalData, setReadingSummaryModalData] = useState<ReadingSummaryData | null>(null);
  const [downloadingSummaryId, setDownloadingSummaryId] = useState<string | null>(null);
  const isCetiStudent = isCetiStudentProfile(userProfile);

  useEffect(() => {
    if (systemConfig) {
      setLiveSystemConfig(systemConfig);
    }
  }, [systemConfig]);

  useEffect(() => {
    const handleConfigUpdated = () => {
      setLiveSystemConfig(databaseService.getSystemConfigSync());
    };
    window.addEventListener('educatron-system-config-updated', handleConfigUpdated);
    return () => window.removeEventListener('educatron-system-config-updated', handleConfigUpdated);
  }, []);

  const {
    courseSpecific: courseSpecificDisciplines,
    all: studentDisciplines,
    courseName: studentCourseName,
    courseColor: studentCourseColor
  } = useMemo(
    () => databaseService.getDisciplinesForStudentSync(userProfile, liveSystemConfig),
    [userProfile, liveSystemConfig]
  );

  const courseSpecificSet = useMemo(
    () => new Set(courseSpecificDisciplines.map((s) => s.toLowerCase())),
    [courseSpecificDisciplines]
  );

  useEffect(() => {
    let cancelled = false;
    setSavedSummaries(databaseService.getSavedSummariesSync(effectiveEmail));

    const loadSummaries = async () => {
      if (!effectiveEmail) return;
      const list = await databaseService.getSavedSummaries(effectiveEmail);
      if (!cancelled) {
        setSavedSummaries(list);
      }
    };
    void loadSummaries();

    const handleUpdated = () => {
      setSavedSummaries(databaseService.getSavedSummariesSync(effectiveEmail));
    };
    window.addEventListener('educatron-summaries-updated', handleUpdated);
    return () => {
      cancelled = true;
      window.removeEventListener('educatron-summaries-updated', handleUpdated);
    };
  }, [effectiveEmail]);

  const [activitiesState, setActivitiesState] = useState<ActivitiesStorageState>(() =>
    getLocalActivitiesState(effectiveEmail)
  );
  const [selectedTrailSubjectFilter, setSelectedTrailSubjectFilter] = useState<string>('TODAS');
  const [confirmDeleteTrailId, setConfirmDeleteTrailId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setActivitiesState(getLocalActivitiesState(effectiveEmail));

    const loadActivities = async () => {
      if (!effectiveEmail) return;
      const hydrated = await hydrateActivitiesStateFromIdb(effectiveEmail);
      if (!cancelled && hydrated) {
        setActivitiesState(hydrated);
      }
    };
    void loadActivities();

    const handleActivitiesUpdated = () => {
      setActivitiesState(getLocalActivitiesState(effectiveEmail));
    };
    window.addEventListener('educatron-activities-updated', handleActivitiesUpdated);
    return () => {
      cancelled = true;
      window.removeEventListener('educatron-activities-updated', handleActivitiesUpdated);
    };
  }, [effectiveEmail]);

  const completedTrails = useMemo(() => {
    const completedSet = new Set(activitiesState.completedLessonIds || []);
    const completionsMap = activitiesState.lessonCompletions || {};
    const list: Array<{
      trail: ActivityTrail;
      totalXp: number;
      avgScorePct: number;
      lastCompletedAt: string;
    }> = [];

    for (const trail of activitiesState.customTrails || []) {
      const lessons = Array.isArray(trail.lessons) ? trail.lessons : [];
      if (lessons.length === 0) continue;
      const allCompleted = lessons.every((l) => completedSet.has(l.id));
      if (!allCompleted) continue;

      let totalXp = 0;
      let scoreSum = 0;
      let scoreCount = 0;
      let lastCompletedAt = trail.createdAt || '';

      for (const ls of lessons) {
        const comp = completionsMap[ls.id];
        totalXp += typeof comp?.xpEarned === 'number' ? comp.xpEarned : ls.xpReward || 0;
        if (typeof comp?.scorePct === 'number') {
          scoreSum += comp.scorePct;
          scoreCount += 1;
        }
        if (comp?.completedAt && comp.completedAt > lastCompletedAt) {
          lastCompletedAt = comp.completedAt;
        }
      }

      list.push({
        trail,
        totalXp,
        avgScorePct: scoreCount > 0 ? Math.round(scoreSum / scoreCount) : 100,
        lastCompletedAt
      });
    }

    return list.sort((a, b) => (b.lastCompletedAt || '').localeCompare(a.lastCompletedAt || ''));
  }, [activitiesState]);

  const trailSubjectFilterOptions = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of completedTrails) {
      const subj = (item.trail.subject || 'Geral').trim() || 'Geral';
      counts[subj] = (counts[subj] || 0) + 1;
    }
    return ['TODAS', ...Object.keys(counts).sort((a, b) => a.localeCompare(b, 'pt-BR'))];
  }, [completedTrails]);

  useEffect(() => {
    if (
      selectedTrailSubjectFilter !== 'TODAS' &&
      !trailSubjectFilterOptions.includes(selectedTrailSubjectFilter)
    ) {
      setSelectedTrailSubjectFilter('TODAS');
    }
  }, [selectedTrailSubjectFilter, trailSubjectFilterOptions]);

  const filteredCompletedTrails = useMemo(() => {
    if (selectedTrailSubjectFilter === 'TODAS') return completedTrails;
    return completedTrails.filter(
      (item) =>
        ((item.trail.subject || 'Geral').trim() || 'Geral').toLowerCase() ===
        selectedTrailSubjectFilter.toLowerCase()
    );
  }, [completedTrails, selectedTrailSubjectFilter]);

  const handleOpenCompletedTrail = (trailId: string) => {
    if (effectiveEmail) {
      const nextState: ActivitiesStorageState = {
        ...activitiesState,
        selectedTrailId: trailId
      };
      setActivitiesState(nextState);
      saveLocalActivitiesState(effectiveEmail, nextState);
    }
    onNavigate('flashcards');
  };

  const handleDeleteCompletedTrail = (trailId: string) => {
    const target = (activitiesState.customTrails || []).find((t) => t.id === trailId);
    if (!target || !effectiveEmail) return;
    const deletedLessonIds = new Set((target.lessons || []).map((l) => l.id));
    const nextCustomTrails = (activitiesState.customTrails || []).filter((t) => t.id !== trailId);
    const nextCompletedLessonIds = (activitiesState.completedLessonIds || []).filter(
      (id) => !deletedLessonIds.has(id)
    );
    const nextCompletions: Record<string, any> = {};
    Object.entries(activitiesState.lessonCompletions || {}).forEach(([k, v]) => {
      if (!deletedLessonIds.has(k)) {
        nextCompletions[k] = v;
      }
    });
    const nextPendingReviews = (activitiesState.pendingReviewExercises || []).filter(
      (item) => item.trailId !== trailId && !deletedLessonIds.has(item.lessonId)
    );
    const nextState: ActivitiesStorageState = {
      ...activitiesState,
      customTrails: nextCustomTrails,
      selectedTrailId:
        activitiesState.selectedTrailId === trailId
          ? nextCustomTrails[0]?.id || null
          : activitiesState.selectedTrailId,
      completedLessonIds: nextCompletedLessonIds,
      lessonCompletions: nextCompletions,
      pendingReviewExercises: nextPendingReviews
    };
    setActivitiesState(nextState);
    saveLocalActivitiesState(effectiveEmail, nextState);
    setConfirmDeleteTrailId(null);
  };

  const [savedPhotoCorrections, setSavedPhotoCorrections] = useState<PhotoCorrectionRecord[]>(() =>
    databaseService.getPhotoCorrectionsSync(effectiveEmail)
  );
  const [selectedPhotoSubjectFilter, setSelectedPhotoSubjectFilter] = useState<string>('TODAS');
  const [confirmDeletePhotoCorrectionId, setConfirmDeletePhotoCorrectionId] = useState<string | null>(null);
  const [inspectingPhotoCorrection, setInspectingPhotoCorrection] = useState<PhotoCorrectionRecord | null>(null);

  const [savedEssays, setSavedEssays] = useState<EssayCorrectionResult[]>(() => {
    const st = getLocalEssayState(effectiveEmail);
    return st?.history || [];
  });
  const [selectedEssayModelFilter, setSelectedEssayModelFilter] = useState<'TODOS' | EssayExamModel>('TODOS');
  const [confirmDeleteEssayId, setConfirmDeleteEssayId] = useState<string | null>(null);
  const [inspectingEssay, setInspectingEssay] = useState<EssayCorrectionResult | null>(null);

  useEffect(() => {
    let cancelled = false;
    const loadSavedEssays = async () => {
      if (!effectiveEmail) return;
      await databaseService.initialize();
      const st = await hydrateEssayStateFromIdb(effectiveEmail);
      if (!cancelled && st?.history) {
        setSavedEssays(st.history);
      }
    };
    void loadSavedEssays();

    const handleEssaysUpdated = () => {
      const st = getLocalEssayState(effectiveEmail);
      setSavedEssays(st?.history || []);
    };
    window.addEventListener('educatron-essays-updated', handleEssaysUpdated);
    return () => {
      cancelled = true;
      window.removeEventListener('educatron-essays-updated', handleEssaysUpdated);
    };
  }, [effectiveEmail]);

  const essayModelFilterOptions = useMemo(() => {
    const fromConfig = liveSystemConfig.bancas_instituicoes || DEFAULT_ESSAY_BANCAS;
    const fromSaved = savedEssays.map((e) => e.examModel).filter(Boolean);
    const set = new Set<string>();
    for (const b of [...fromConfig, ...fromSaved]) {
      if (b) set.add(b.trim());
    }
    return ['TODOS', ...Array.from(set)];
  }, [liveSystemConfig.bancas_instituicoes, savedEssays]);

  const filteredEssays = useMemo(() => {
    if (selectedEssayModelFilter === 'TODOS') return savedEssays;
    return savedEssays.filter(
      (e) => (e.examModel || '').trim().toUpperCase() === selectedEssayModelFilter.trim().toUpperCase()
    );
  }, [savedEssays, selectedEssayModelFilter]);

  const handleDeleteEssay = async (essayId: string) => {
    if (!effectiveEmail) return;
    const remaining = await databaseService.deleteEssayCorrection(effectiveEmail, essayId);
    setSavedEssays(remaining);
    setConfirmDeleteEssayId(null);
    if (inspectingEssay?.id === essayId) {
      setInspectingEssay(null);
    }
  };

  useEffect(() => {
    let cancelled = false;
    const loadPhotos = async () => {
      if (!effectiveEmail) return;
      const list = await databaseService.getPhotoCorrections(effectiveEmail);
      if (!cancelled) setSavedPhotoCorrections(list);
    };
    void loadPhotos();

    const handlePhotosUpdated = () => {
      setSavedPhotoCorrections(databaseService.getPhotoCorrectionsSync(effectiveEmail));
    };
    window.addEventListener('educatron-photo-corrections-updated', handlePhotosUpdated);
    return () => {
      cancelled = true;
      window.removeEventListener('educatron-photo-corrections-updated', handlePhotosUpdated);
    };
  }, [effectiveEmail]);

  const photoSubjects = useMemo(() => {
    const set = new Set<string>();
    for (const p of savedPhotoCorrections) {
      if (p.subject) set.add(p.subject.trim());
    }
    return ['TODAS', ...Array.from(set).sort()];
  }, [savedPhotoCorrections]);

  const filteredPhotoCorrections = useMemo(() => {
    if (selectedPhotoSubjectFilter === 'TODAS') return savedPhotoCorrections;
    return savedPhotoCorrections.filter(
      (p) => (p.subject || '').trim().toLowerCase() === selectedPhotoSubjectFilter.toLowerCase()
    );
  }, [savedPhotoCorrections, selectedPhotoSubjectFilter]);

  const handleDeletePhotoCorrection = async (id: string) => {
    if (!effectiveEmail) return;
    const remaining = await databaseService.deletePhotoCorrection(effectiveEmail, id);
    setSavedPhotoCorrections(remaining);
    setConfirmDeletePhotoCorrectionId(null);
    if (inspectingPhotoCorrection?.id === id) {
      setInspectingPhotoCorrection(null);
    }
  };

  const subjectCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of savedSummaries) {
      const subj = (item.subject || 'Conhecimentos Gerais ENEM').trim() || 'Conhecimentos Gerais ENEM';
      counts[subj] = (counts[subj] || 0) + 1;
    }
    return counts;
  }, [savedSummaries]);

  const subjectFilterOptions = useMemo(() => {
    const withSummaries = Object.keys(subjectCounts).sort((a, b) => {
      const idxA = studentDisciplines.indexOf(a);
      const idxB = studentDisciplines.indexOf(b);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return a.localeCompare(b, 'pt-BR');
    });
    const remaining = studentDisciplines.filter((d) => !subjectCounts[d]);
    return ['TODAS', ...withSummaries, ...remaining];
  }, [subjectCounts, studentDisciplines]);

  useEffect(() => {
    if (
      selectedSubjectFilter !== 'TODAS' &&
      !subjectFilterOptions.includes(selectedSubjectFilter)
    ) {
      setSelectedSubjectFilter('TODAS');
    }
  }, [selectedSubjectFilter, subjectFilterOptions]);

  const filteredSummaries = useMemo(() => {
    if (selectedSubjectFilter === 'TODAS') return savedSummaries;
    return savedSummaries.filter(
      (s) =>
        ((s.subject || 'Conhecimentos Gerais ENEM').trim() || 'Conhecimentos Gerais ENEM') ===
        selectedSubjectFilter
    );
  }, [savedSummaries, selectedSubjectFilter]);

  const groupedSummariesBySubject = useMemo(() => {
    const groups = new Map<string, SavedSummaryRecord[]>();
    for (const item of filteredSummaries) {
      const subj = (item.subject || 'Conhecimentos Gerais ENEM').trim() || 'Conhecimentos Gerais ENEM';
      const bucket = groups.get(subj);
      if (bucket) {
        bucket.push(item);
      } else {
        groups.set(subj, [item]);
      }
    }
    return Array.from(groups.entries())
      .sort(([a], [b]) => {
        const idxA = studentDisciplines.indexOf(a);
        const idxB = studentDisciplines.indexOf(b);
        if (idxA !== -1 && idxB !== -1) return idxA - idxB;
        if (idxA !== -1) return -1;
        if (idxB !== -1) return 1;
        return a.localeCompare(b, 'pt-BR');
      })
      .map(([subject, items]) => ({ subject, items }));
  }, [filteredSummaries, studentDisciplines]);

  const courseGroups = useMemo(
    () => groupedSummariesBySubject.filter((g) => courseSpecificSet.has(g.subject.toLowerCase())),
    [groupedSummariesBySubject, courseSpecificSet]
  );

  const generalGroups = useMemo(
    () => groupedSummariesBySubject.filter((g) => !courseSpecificSet.has(g.subject.toLowerCase())),
    [groupedSummariesBySubject, courseSpecificSet]
  );

  const handleDeleteSummary = async (summaryId: string) => {
    if (!effectiveEmail) return;
    const remaining = await databaseService.deleteSavedSummary(effectiveEmail, summaryId);
    setSavedSummaries(remaining);
  };

  const activeModulesMap: Partial<Record<SystemModuleKey, boolean>> = liveSystemConfig.modulos_ativos ?? {};
  const customModulesMap: Partial<Record<SystemModuleKey, SystemModuleOverride>> = liveSystemConfig.modulos_custom ?? {};
  const showGamification = liveSystemConfig.recursos_ativos?.gamificacao_ativa !== false;
  const allowStudentPdf = liveSystemConfig.recursos_ativos?.permitir_pdf_aluno !== false;
  const showAvisoGeral =
    liveSystemConfig.aviso_ativo !== false &&
    Boolean((avisoGeral ?? liveSystemConfig.aviso_geral ?? '').trim());
  const globalExamIds = useMemo(
    () => new Set((liveSystemConfig.provas_globais || []).map((g) => g.id)),
    [liveSystemConfig.provas_globais]
  );
  const systemName = liveSystemConfig.nome_sistema?.trim() || 'EducaTron';
  const schoolName = liveSystemConfig.nome_escola?.trim() || 'CETI Governador Alberto Tavares Silva';
  const systemSubtitle = liveSystemConfig.subtitulo_sistema?.trim() || 'Sistema de Estudos';
  const heroTitle =
    liveSystemConfig.texto_hero_titulo?.trim() ||
    'Simulados inteligentes & aprendizagem guiada pelo Betron';
  const heroSubtitle =
    liveSystemConfig.texto_hero_subtitulo?.trim() ||
    'Organize seu material em resumos no Módulo 1, assista à videoaula no Módulo 2, pratique trilhas estilo Duolingo no Módulo 3, resolva simulados no Módulo 4, corrija atividades do caderno por foto no Módulo 5, treine redação no Módulo 6 e acompanhe seu diagnóstico no Módulo 7.';

  const handleDownloadSummaryPdf = async (summary: SavedSummaryRecord) => {
    setDownloadingSummaryId(summary.id);
    try {
      await downloadNotesPdf({
        topic: summary.summaryTitle,
        notesText: summary.fullSummaryText,
        source: 'Módulo 1 — Resumo Betron',
        subject: summary.subject,
        overview: summary.overview,
        keyPoints: summary.keyPoints,
        examTip: summary.examTip,
        keyTopics: summary.keyTopics,
        student: {
          name: userProfile.name,
          email: userProfile.email,
          avatarUrl: userProfile.avatarUrl,
          accountType: userProfile.accountType,
          tipo_usuario: userProfile.tipo_usuario,
          schoolOrPrep: userProfile.schoolOrPrep,
          targetGoal: userProfile.targetGoal,
          technicalCourse: userProfile.technicalCourse
        }
      });
    } finally {
      setDownloadingSummaryId(null);
    }
  };

  const filteredExams = selectedFilter === 'TODOS'
    ? exams
    : exams.filter(e => e.category === selectedFilter);

  // 7 módulos oficiais na ordem exata e com suas cores individuais:
  // 01. Resumos e Material (Vermelho #800020 — cor do título principal)
  // 02. Videoaula + Leitura (Azul)
  // 03. Atividades Variadas estilo Duolingo (Amarelo)
  // 04. Provas/Simulados e Correção (Roxo)
  // 05. Correção Orientada por Foto (Rosa)
  // 06. Redação (Cinza Escuro)
  // 07. Diagnóstico e Relatório (Verde)
  const rawModules = [
    {
      id: 'summaries' as ActiveTab,
      num: '01',
      title: 'Resumos & Material',
      desc: 'Envie PDFs e fotos do caderno para gerar resumos com Modo Leitura e PDF com sua foto',
      icon: BookOpen,
      iconBox: 'bg-[#800020] text-white shadow-xs',
      titleHover: 'group-hover:text-[#800020] dark:group-hover:text-[#ff5c5c]',
      numColor: 'text-[#800020] dark:text-[#ff5c5c]',
      cardStyle: 'bg-rose-50/60 dark:bg-rose-950/20 border-[#800020]/25 dark:border-[#ff5c5c]/35 hover:border-[#800020] dark:hover:border-[#ff5c5c]',
      btnStyle: 'bg-[#800020]/10 text-[#800020] dark:text-[#ff5c5c] group-hover:bg-[#800020] group-hover:text-white'
    },
    {
      id: 'videolesson' as ActiveTab,
      num: '02',
      title: 'Videoaula + Leitura',
      desc: 'Assista a videoaula real do YouTube em tela dividida com o resumo do Módulo 1',
      icon: PlayCircle,
      iconBox: 'bg-blue-700 text-white shadow-xs',
      titleHover: 'group-hover:text-blue-700 dark:group-hover:text-blue-300',
      numColor: 'text-blue-700 dark:text-blue-400',
      cardStyle: 'bg-blue-50/70 dark:bg-blue-950/25 border-blue-200 dark:border-blue-800/70 hover:border-blue-500 dark:hover:border-blue-500',
      btnStyle: 'bg-blue-700/10 text-blue-700 dark:text-blue-200 group-hover:bg-blue-700 group-hover:text-white'
    },
    {
      id: 'flashcards' as ActiveTab,
      num: '03',
      title: 'Atividades',
      desc: 'Trilhas estilo Duolingo: quiz, associação, discursivas e flashcards',
      icon: Layers,
      iconBox: 'bg-amber-400 text-slate-950 shadow-xs',
      titleHover: 'group-hover:text-amber-700 dark:group-hover:text-amber-300',
      numColor: 'text-amber-700 dark:text-amber-300',
      cardStyle: 'bg-amber-50/70 dark:bg-amber-950/25 border-amber-300/80 dark:border-amber-700/60 hover:border-amber-500 dark:hover:border-amber-400',
      btnStyle: 'bg-amber-400/25 text-amber-800 dark:text-amber-200 group-hover:bg-amber-400 group-hover:text-slate-950'
    },
    {
      id: 'upload' as ActiveTab,
      num: '04',
      title: 'Provas & Simulados',
      desc: 'Use os resumos do Módulo 1 para gerar simulados com correção integrada',
      icon: FileUp,
      iconBox: 'bg-purple-700 text-white shadow-xs',
      titleHover: 'group-hover:text-purple-700 dark:group-hover:text-purple-300',
      numColor: 'text-purple-700 dark:text-purple-400',
      cardStyle: 'bg-purple-50/70 dark:bg-purple-950/25 border-purple-200 dark:border-purple-800/70 hover:border-purple-500 dark:hover:border-purple-500',
      btnStyle: 'bg-purple-700/10 text-purple-700 dark:text-purple-200 group-hover:bg-purple-700 group-hover:text-white'
    },
    {
      id: 'photocorrection' as ActiveTab,
      num: '05',
      title: 'Correção por Foto',
      desc: 'Fotografe o caderno, livro ou apostila para receber correção passo a passo por questão',
      icon: Camera,
      iconBox: 'bg-pink-600 text-white shadow-xs',
      titleHover: 'group-hover:text-pink-700 dark:group-hover:text-pink-300',
      numColor: 'text-pink-600 dark:text-pink-400',
      cardStyle: 'bg-pink-50/70 dark:bg-pink-950/25 border-pink-200 dark:border-pink-800/70 hover:border-pink-500 dark:hover:border-pink-500',
      btnStyle: 'bg-pink-600/10 text-pink-700 dark:text-pink-200 group-hover:bg-pink-600 group-hover:text-white'
    },
    {
      id: 'essays' as ActiveTab,
      num: '06',
      title: 'Redação Betron',
      desc: 'Correção oficial nas 5 competências do ENEM e vestibulares',
      icon: PenTool,
      iconBox: 'bg-slate-800 text-white shadow-xs',
      titleHover: 'group-hover:text-slate-800 dark:group-hover:text-white',
      numColor: 'text-slate-800 dark:text-slate-200',
      cardStyle: 'bg-slate-50/80 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600',
      btnStyle: 'bg-slate-800/10 text-slate-800 dark:text-slate-200 group-hover:bg-slate-800 group-hover:text-white'
    },
    {
      id: 'profile' as ActiveTab,
      num: '07',
      title: 'Diagnóstico',
      desc: 'Métricas de evolução, histórico e relatório pedagógico em PDF',
      icon: BarChart3,
      iconBox: 'bg-emerald-600 text-white shadow-xs',
      titleHover: 'group-hover:text-emerald-600 dark:group-hover:text-emerald-400',
      numColor: 'text-emerald-600 dark:text-emerald-400',
      cardStyle: 'bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-800/70 hover:border-emerald-500 dark:hover:border-emerald-500',
      btnStyle: 'bg-emerald-600/10 text-emerald-700 dark:text-emerald-300 group-hover:bg-emerald-600 group-hover:text-white'
    }
  ];

  const modules = rawModules
    .filter((m) => (activeModulesMap as Record<string, boolean>)[m.id] !== false)
    .map((m) => {
      const custom = (customModulesMap as Record<string, { title?: string; description?: string }>)[m.id];
      return {
        ...m,
        title: custom?.title?.trim() || m.title,
        desc: custom?.description?.trim() || m.desc
      };
    });

  const allSevenActive = modules.length === 7;

  const quickActions = [
    { tab: 'summaries' as ActiveTab, shortLabel: 'Resumos', title: 'Módulo 1: Material de Estudo e Resumos (Vermelho)', icon: BookOpen, cls: 'bg-[#800020] hover:bg-[#6a001a] text-white shadow-black/25 border border-white/45' },
    { tab: 'videolesson' as ActiveTab, shortLabel: 'Vídeo', title: 'Módulo 2: Videoaula e Estudo Guiado (Azul)', icon: PlayCircle, cls: 'bg-blue-700 hover:bg-blue-600 text-white shadow-black/20 border border-white/30' },
    { tab: 'flashcards' as ActiveTab, shortLabel: 'Trilhas', title: 'Módulo 3: Sessão de Atividades Diversas (Amarelo)', icon: Layers, cls: 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-black/20 border border-white/40' },
    { tab: 'upload' as ActiveTab, shortLabel: 'Provas', title: 'Módulo 4: Geração de Provas e Correção (Roxo)', icon: FileUp, cls: 'bg-purple-700 hover:bg-purple-600 text-white shadow-black/20 border border-white/30' },
    { tab: 'photocorrection' as ActiveTab, shortLabel: 'Foto', title: 'Módulo 5: Correção Orientada por Foto (Rosa)', icon: Camera, cls: 'bg-pink-600 hover:bg-pink-500 text-white shadow-black/20 border border-white/30' },
    { tab: 'essays' as ActiveTab, shortLabel: 'Redação', title: 'Módulo 6: Laboratório de Redação ENEM (Cinza Escuro)', icon: PenTool, cls: 'bg-slate-800 hover:bg-slate-700 text-white shadow-black/25 border border-white/30' },
    { tab: 'profile' as ActiveTab, shortLabel: 'Diagnóst.', title: 'Módulo 7: Diagnóstico e Relatórios (Verde)', icon: BarChart3, cls: 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-black/20 border border-white/30' }
  ]
    .filter((q) => (activeModulesMap as Record<string, boolean>)[q.tab] !== false)
    .map((q) => {
      const custom = (customModulesMap as Record<string, { title?: string; description?: string }>)[q.tab];
      return {
        ...q,
        shortLabel: custom?.title?.trim() ? custom.title.trim().split(/\s+/)[0] : q.shortLabel,
        title: custom?.title?.trim() || q.title
      };
    });

  return (
    <div className="space-y-7 pb-12 max-w-7xl mx-auto">

      {showAvisoGeral && (
        <div className="p-4 rounded-2xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-300/80 dark:border-amber-700/60 flex items-start gap-3">
          <div className="w-8 h-8 rounded-xl bg-amber-400/25 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
            <Megaphone className="w-4 h-4" />
          </div>
          <div className="space-y-0.5 text-xs">
            <div className="font-extrabold text-amber-900 dark:text-amber-200 uppercase tracking-wide text-[11px]">
              Comunicado Geral
            </div>
            <p className="text-amber-900/90 dark:text-amber-100/90 leading-relaxed whitespace-pre-line">
              {avisoGeral || liveSystemConfig.aviso_geral}
            </p>
          </div>
        </div>
      )}

      {/* HERO PRINCIPAL (Cor do curso técnico para alunos CETI, vermelho padrão para usuários externos) */}
      {(() => {
        const heroCourseVars =
          isCetiStudent && studentCourseColor ? buildCourseHeroVars(studentCourseColor) : undefined;
        const hasCourseHeroColor = Boolean(heroCourseVars);
        return (
          <section
            style={heroCourseVars}
            className={`relative overflow-hidden rounded-3xl text-white p-5 sm:p-8 lg:p-10 xl:p-12 border-4 ring-1 ring-inset ring-white/15 shadow-xl transition-colors duration-300 ${
              hasCourseHeroColor
                ? 'bg-gradient-to-br from-[var(--hero-from)] via-[var(--hero-via)] to-[var(--hero-to)] border-[var(--hero-border)] shadow-[0_20px_25px_-5px_var(--hero-shadow)]'
                : 'bg-gradient-to-br from-[#a80000] via-[#cc0808] to-[#660000] dark:from-[#960000] dark:via-[#b80606] dark:to-[#540000] border-[#800020] shadow-[#800020]/40'
            }`}
          >
            <BackgroundBookSilhouette themed={hasCourseHeroColor} />

            <div className="relative z-10 max-w-2xl xl:max-w-3xl space-y-4 lg:space-y-5">
              <CetiColorBar height="h-1" className="mb-5 opacity-95 rounded-full max-w-xs" />

              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-white/90">
                <span>
                  {isCetiStudent ? schoolName : systemSubtitle} &middot;{' '}
                  <span className="text-white font-black">{systemName}</span>
                </span>
                {studentCourseName && studentCourseColor && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-black/25 border border-white/25 text-white backdrop-blur-xs">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 ring-1 ring-white/75"
                      style={{ backgroundColor: studentCourseColor }}
                    />
                    <span>{studentCourseName}</span>
                  </span>
                )}
              </div>

              <h1 className="text-2xl sm:text-4xl xl:text-[2.6rem] font-black tracking-tight text-white leading-tight [text-wrap:balance] drop-shadow-xs">
                {heroTitle}
              </h1>

              <p className="text-xs sm:text-sm text-white/95 leading-relaxed max-w-2xl">
                {heroSubtitle}
              </p>

          {/* Ações Rápidas seguindo a ordem e cor dos módulos ativos */}
          {quickActions.length > 0 && (
            <div className="pt-2 grid grid-cols-4 sm:flex sm:flex-wrap items-start sm:items-center gap-2.5 sm:gap-3 lg:gap-3.5">
              {quickActions.map((quick) => {
                const QIcon = quick.icon;
                return (
                  <button
                    key={quick.tab}
                    type="button"
                    onClick={() => onNavigate(quick.tab)}
                    title={quick.title}
                    aria-label={quick.title}
                    className="flex flex-col items-center gap-1.5 group cursor-pointer"
                  >
                    <span
                      className={`w-11 h-11 xl:w-12 xl:h-12 rounded-full flex items-center justify-center transition-all duration-200 group-hover:scale-105 shadow-md ${quick.cls}`}
                    >
                      <QIcon className="w-5 h-5" />
                    </span>
                    <span className="sm:hidden text-[10px] font-semibold text-white/95 leading-none tracking-tight">
                      {quick.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
            </div>
          </section>
        );
      })()}

      {/* PAINEL RÁPIDO DE DESEMPENHO (HUD DO ALUNO) */}
      {showGamification && (
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3.5 xl:gap-4">
          {[
            {
              icon: Flame,
              val: `${userProfile.streakDays} dias`,
              label: 'Ofensiva de Estudos',
              color: 'text-amber-600 dark:text-amber-400',
              border: 'border-amber-500/25',
              badgeBg: 'bg-amber-500/15'
            },
            {
              icon: FileText,
              val: `${userProfile.totalExamsTaken} provas · ${userProfile.totalPhotoCorrectionsTaken ?? 0} fotos · ${userProfile.totalEssaysTaken ?? 0} red.`,
              label: 'Simulados, Fotos & Redações',
              color: 'text-blue-600 dark:text-blue-400',
              border: 'border-blue-500/25',
              badgeBg: 'bg-blue-500/10'
            },
            {
              icon: Award,
              val: `${userProfile.totalCorrectAnswers ?? 0}/${userProfile.totalSolvedQuestions ?? 0} (${userProfile.overallAccuracy}%)`,
              label: 'Acertos / Questões Resolvidas',
              color: 'text-emerald-600 dark:text-emerald-400',
              border: 'border-emerald-500/25',
              badgeBg: 'bg-emerald-500/10'
            },
            {
              icon: Clock,
              val: `${userProfile.xp ?? 0} XP · ${((userProfile.totalStudySeconds ?? 0) / 3600).toFixed(1)}h`,
              label: 'Pontuação & Horas de Estudo',
              color: 'text-slate-700 dark:text-slate-300',
              border: 'border-slate-400/35 dark:border-slate-700',
              badgeBg: 'bg-slate-200/70 dark:bg-slate-800'
            }
          ].map((item, i) => (
            <div
              key={i}
              className={`p-3.5 sm:p-4 xl:p-5 rounded-2xl bg-slate-50/80 dark:bg-slate-900/70 border ${item.border} flex flex-col sm:flex-row items-start sm:items-center gap-2.5 xl:gap-3.5 transition-all hover:translate-y-[-2px] shadow-xs`}
            >
              <div className={`w-9 h-9 xl:w-10 xl:h-10 rounded-xl ${item.badgeBg} ${item.color} flex items-center justify-center shrink-0`}>
                <item.icon className="w-4 h-4 xl:w-5 xl:h-5" />
              </div>
              <div className="min-w-0 w-full">
                <div className="text-xs sm:text-[13px] xl:text-sm font-black text-slate-900 dark:text-white leading-snug tabular-nums break-words">
                  {item.val}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-tight font-medium">
                  {item.label}
                </div>
              </div>
            </div>
          ))}
        </section>
      )}

      {/* SEÇÃO DOS MÓDULOS COM CORES DISTINTAS */}
      {modules.length > 0 && (
        <section className="space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-[#800020] dark:text-[#ff5c5c]" />
              <span>Módulos de Estudo</span>
            </h2>
            <span className="text-[11px] text-slate-400 font-semibold">
              {isCetiStudent ? 'CETI' : systemName} &bull; {modules.length}{' '}
              {modules.length === 1 ? 'Módulo Ativo' : 'Módulos Integrados'}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 xl:gap-5">
            {modules.map((m) => {
              const Icon = m.icon;
              const isDiagnostic = allSevenActive && m.id === 'profile';
              const desktopPlacement = allSevenActive
                ? m.id === 'photocorrection'
                  ? 'lg:col-start-2'
                  : m.id === 'essays'
                  ? 'lg:col-start-3'
                  : ''
                : '';

              const cardElement = (
                <div
                  key={m.id}
                  onClick={() => onNavigate(m.id)}
                  className={`group p-4 sm:p-5 xl:p-6 rounded-2xl border ${m.cardStyle} hover:shadow-md transition-all duration-200 cursor-pointer flex flex-col justify-between w-full ${
                    isDiagnostic
                      ? 'sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-3rem)/4)] xl:w-[calc((100%-3.75rem)/4)]'
                      : desktopPlacement
                  }`}
                >
                  <div className="space-y-2.5 sm:space-y-3">
                    <div className="flex items-center justify-between gap-2.5">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={`w-10 h-10 rounded-xl ${m.iconBox} flex items-center justify-center transition-transform group-hover:scale-105 shrink-0`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="sm:hidden min-w-0">
                          <div className={`text-[10px] font-mono font-black ${m.numColor}`}>
                            MÓDULO {m.num}
                          </div>
                          <h3 className={`text-sm font-extrabold text-slate-900 dark:text-white truncate transition-colors ${m.titleHover}`}>
                            {m.title}
                          </h3>
                        </div>
                      </div>
                      <span className={`hidden sm:inline text-xs font-mono font-black ${m.numColor}`}>
                        {m.num}
                      </span>
                      <button
                        type="button"
                        title={`Abrir ${m.title}`}
                        aria-label={`Abrir ${m.title}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onNavigate(m.id);
                        }}
                        className={`sm:hidden w-9 h-9 rounded-full flex items-center justify-center transition-all cursor-pointer shrink-0 ${m.btnStyle}`}
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>

                    <div>
                      <h3 className={`hidden sm:block text-sm font-extrabold text-slate-900 dark:text-white transition-colors ${m.titleHover}`}>
                        {m.title}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400 sm:line-clamp-2 xl:line-clamp-3 sm:mt-1 leading-relaxed">
                        {m.desc}
                      </p>
                    </div>
                  </div>

                  <div className="hidden sm:flex pt-4 justify-end">
                    <button
                      type="button"
                      title={`Abrir ${m.title}`}
                      aria-label={`Abrir ${m.title}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onNavigate(m.id);
                      }}
                      className={`w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer ${m.btnStyle}`}
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );

              if (isDiagnostic) {
                return (
                  <div
                    key={m.id}
                    className="sm:col-span-2 lg:col-span-4 flex justify-center"
                  >
                    {cardElement}
                  </div>
                );
              }

              return cardElement;
            })}
          </div>
        </section>
      )}

      {/* BANCO DE RESUMOS POR MATÉRIA (Integrado ao Módulo 1 - Vermelho) */}
      {activeModulesMap.summaries !== false && (
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-2">
              <BookMarked className="w-3.5 h-3.5 text-[#800020] dark:text-[#ff5c5c]" />
              <span>Banco de Resumos por Matéria</span>
            </h2>
            {savedSummaries.length > 0 && (
              <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                &middot; {savedSummaries.length} {savedSummaries.length === 1 ? 'resumo' : 'resumos'}
              </span>
            )}
          </div>

          <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800/80 rounded-full border border-slate-200/60 dark:border-slate-700/60 w-full sm:w-auto max-w-full overflow-x-auto">
            {subjectFilterOptions.map((subj) => {
              const count = subj === 'TODAS' ? savedSummaries.length : subjectCounts[subj] || 0;
              const isCourseSubj = subj !== 'TODAS' && courseSpecificSet.has(subj.toLowerCase());
              const isSelected = selectedSubjectFilter === subj;
              return (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setSelectedSubjectFilter(subj)}
                  style={
                    isCourseSubj && studentCourseColor
                      ? ({ '--course-color': studentCourseColor } as React.CSSProperties)
                      : undefined
                  }
                  className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                    isSelected
                      ? isCourseSubj && studentCourseColor
                        ? 'bg-white dark:bg-slate-700 text-[var(--course-color)] shadow-xs'
                        : 'bg-white dark:bg-slate-700 text-[#800020] dark:text-[#ff5c5c] shadow-xs'
                      : isCourseSubj && studentCourseColor
                      ? 'text-[var(--course-color)] hover:opacity-80'
                      : isCourseSubj
                      ? 'text-emerald-700 dark:text-emerald-300 hover:text-emerald-900 dark:hover:text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {isCourseSubj && studentCourseColor && (
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: studentCourseColor }}
                    />
                  )}
                  <span>{subj === 'TODAS' ? 'Todas' : subj}</span>
                  {count > 0 && (
                    <span
                      className={`text-[10px] font-mono font-bold tabular-nums ${
                        isSelected
                          ? isCourseSubj && studentCourseColor
                            ? 'text-[var(--course-color)]'
                            : 'text-[#800020] dark:text-[#ff5c5c]'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {courseSpecificDisciplines.length > 0 && (() => {
          const activeCourseHex = studentCourseColor || '#059669';
          return (
            <div
              style={{ '--course-color': activeCourseHex } as React.CSSProperties}
              className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300 bg-[color-mix(in_srgb,var(--course-color)_10%,transparent)] border border-[color-mix(in_srgb,var(--course-color)_35%,transparent)] rounded-xl px-3.5 py-2"
            >
              <span className="inline-flex items-center gap-1.5 font-extrabold text-[var(--course-color)] uppercase tracking-wider shrink-0">
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/15"
                  style={{ backgroundColor: activeCourseHex }}
                />
                <span>Curso {studentCourseName}:</span>
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {courseSpecificDisciplines.map((subj) => (
                  <button
                    key={subj}
                    type="button"
                    onClick={() =>
                      setSelectedSubjectFilter((prev) => (prev === subj ? 'TODAS' : subj))
                    }
                    className={`px-2.5 py-0.5 rounded-md font-semibold transition-all cursor-pointer ${
                      selectedSubjectFilter === subj
                        ? 'bg-[var(--course-color)] text-white shadow-2xs'
                        : 'bg-white/95 dark:bg-slate-900/90 border border-[color-mix(in_srgb,var(--course-color)_38%,transparent)] text-slate-800 dark:text-slate-100 hover:border-[var(--course-color)]'
                    }`}
                  >
                    {subj}
                  </button>
                ))}
              </div>
            </div>
          );
        })()}

        {filteredSummaries.length === 0 ? (
          <div className="p-5 sm:p-8 rounded-2xl border-2 border-dashed border-[#800020]/25 dark:border-[#ff5c5c]/30 bg-rose-50/35 dark:bg-rose-950/15 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950/60 text-[#800020] dark:text-[#ff5c5c] mx-auto flex items-center justify-center border border-[#800020]/20 dark:border-[#ff5c5c]/30">
              <BookMarked className="w-6 h-6" />
            </div>
            <div className="space-y-1 max-w-md mx-auto">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {savedSummaries.length === 0
                  ? 'Nenhum resumo salvo nesta conta ainda'
                  : `Nenhum resumo salvo em "${selectedSubjectFilter}"`}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Envie PDFs ou fotos do caderno no Módulo 1 para gerar resumos estruturados por matéria, ler no Modo Leitura, baixar em PDF ou enviar direto para Videoaula e Provas.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('summaries')}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#800020] hover:bg-[#9a0026] text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                <span>Criar Resumo (M1)</span>
              </button>
              {savedSummaries.length > 0 && selectedSubjectFilter !== 'TODAS' && (
                <button
                  type="button"
                  onClick={() => setSelectedSubjectFilter('TODAS')}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-200/80 dark:bg-slate-800 hover:bg-slate-300/80 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold text-xs transition-colors cursor-pointer"
                >
                  <span>Ver Todas as Matérias</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-8">
            {courseGroups.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 px-1">
                  <span
                    className="w-3 h-3 rounded-full shrink-0 ring-2 ring-white/50"
                    style={{ backgroundColor: studentCourseColor || '#059669' }}
                  />
                  <h3
                    className="text-xs font-black uppercase tracking-wider"
                    style={{ color: studentCourseColor || '#059669' }}
                  >
                    Matérias Específicas do Curso Técnico &middot; {studentCourseName}
                  </h3>
                  <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                </div>

                <div className="space-y-6">
                  {courseGroups.map((group) => {
                    const isGroupCourseSubj = true;
                    return (
                      <div key={group.subject} className="space-y-3 pl-1 sm:pl-2">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: studentCourseColor || '#059669' }}
                          />
                          <span
                            className="text-xs font-extrabold uppercase tracking-wider"
                            style={{ color: studentCourseColor || '#059669' }}
                          >
                            {group.subject}
                          </span>
                          <span className="text-[11px] font-mono font-semibold text-slate-400 tabular-nums">
                            {group.items.length} {group.items.length === 1 ? 'resumo' : 'resumos'}
                          </span>
                          <div className="h-px flex-1 bg-slate-200/80 dark:bg-slate-800" />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 xl:gap-5">
                          {group.items.map((summary) => {
                            const isConfirmingDelete = confirmDeleteSummaryId === summary.id;
                            const isDownloading = downloadingSummaryId === summary.id;
                            return (
                              <div
                                key={summary.id}
                                className="p-5 rounded-2xl bg-slate-50/90 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 hover:border-[#800020]/50 dark:hover:border-[#ff5c5c]/50 hover:shadow-md transition-all duration-200 flex flex-col justify-between space-y-4"
                              >
                                <div className="space-y-1.5">
                                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                    <span
                                      className="font-bold uppercase tracking-wider truncate"
                                      style={{ color: studentCourseColor || '#059669' }}
                                    >
                                      {summary.subject}
                                    </span>
                                    <span className="font-mono tabular-nums shrink-0">
                                      {formatLocalDate(summary.createdAt)}
                                    </span>
                                  </div>

                                  <h3 className="font-bold text-slate-900 dark:text-white text-sm leading-snug line-clamp-2">
                                    {summary.summaryTitle}
                                  </h3>
                                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                                    {summary.overview || summary.topic}
                                  </p>
                                </div>

                                {isConfirmingDelete ? (
                                  <div className="pt-3 border-t border-rose-200 dark:border-rose-900/60 flex items-center justify-between gap-2 text-[11px]">
                                    <span className="font-bold text-rose-700 dark:text-rose-300">
                                      Apagar resumo?
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setConfirmDeleteSummaryId(null);
                                          void handleDeleteSummary(summary.id);
                                        }}
                                        className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                                      >
                                        Confirmar
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteSummaryId(null)}
                                        className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
                                      >
                                        Cancelar
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="pt-3 border-t border-slate-200/60 dark:border-slate-800 flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 font-medium tabular-nums">
                                      <span>{summary.keyPoints?.length || 0} pontos</span>
                                    </div>

                                    <div className="flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteSummaryId(summary.id)}
                                        title="Apagar Resumo"
                                        aria-label={`Apagar resumo ${summary.summaryTitle}`}
                                        className="w-8 h-8 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center justify-center transition-colors cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                      {allowStudentPdf && (
                                        <button
                                          type="button"
                                          disabled={isDownloading}
                                          onClick={() => void handleDownloadSummaryPdf(summary)}
                                          title="Baixar Resumo em PDF"
                                          aria-label={`Baixar PDF de ${summary.summaryTitle}`}
                                          className="w-8 h-8 rounded-full text-slate-500 hover:text-[#800020] dark:hover:text-[#ff5c5c] hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40"
                                        >
                                          <Download className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                      {activeModulesMap.videolesson !== false && onSendSummaryToModule2 && (
                                        <button
                                          type="button"
                                          onClick={() => onSendSummaryToModule2(toSummaryModuleTransfer(summary))}
                                          title="Estudar Videoaula (Módulo 2)"
                                          aria-label={`Enviar ${summary.summaryTitle} para Videoaula`}
                                          className="w-8 h-8 rounded-full text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 flex items-center justify-center transition-colors cursor-pointer"
                                        >
                                          <PlayCircle className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                      {activeModulesMap.flashcards !== false && onSendSummaryToModule3 && (
                                        <button
                                          type="button"
                                          onClick={() => onSendSummaryToModule3(toSummaryModuleTransfer(summary))}
                                          title="Praticar Atividades (Módulo 3)"
                                          aria-label={`Enviar ${summary.summaryTitle} para Atividades`}
                                          className="w-8 h-8 rounded-full text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 flex items-center justify-center transition-colors cursor-pointer"
                                        >
                                          <Layers className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                      {activeModulesMap.upload !== false && onSendSummaryToModule4 && (
                                        <button
                                          type="button"
                                          onClick={() => onSendSummaryToModule4(toSummaryModuleTransfer(summary))}
                                          title="Gerar Prova (Módulo 4)"
                                          aria-label={`Gerar prova de ${summary.summaryTitle}`}
                                          className="w-8 h-8 rounded-full text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/50 flex items-center justify-center transition-colors cursor-pointer"
                                        >
                                          <FileUp className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => setReadingSummaryModalData(toSummaryReadingData(summary))}
                                        title="Abrir no Modo Leitura"
                                        aria-label={`Ler resumo ${summary.summaryTitle}`}
                                        className="w-8 h-8 rounded-full bg-[#800020] hover:bg-[#9a0026] text-white flex items-center justify-center transition-transform hover:scale-105 cursor-pointer shadow-xs"
                                      >
                                        <Eye className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {generalGroups.length > 0 && (
              <div className="space-y-4 pt-2">
                <div className="flex items-center gap-2 px-1">
                  <span className="w-3 h-3 rounded-full shrink-0 bg-[#800020] dark:bg-[#ff5c5c]" />
                  <h3 className="text-xs font-black uppercase tracking-wider text-[#800020] dark:text-[#ff5c5c]">
                    Matérias Gerais do Sistema (ENEM &amp; Base)
                  </h3>
                  <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                </div>

                <div className="space-y-6">
                  {generalGroups.map((group) => {
                    const isGroupCourseSubj = false;
                    return (
                      <div key={group.subject} className="space-y-3 pl-1 sm:pl-2">
                        <div className="flex items-center gap-2.5">
                          <span className="text-xs font-extrabold uppercase tracking-wider text-[#800020] dark:text-[#ff5c5c]">
                            {group.subject}
                          </span>
                          <span className="text-[11px] font-mono font-semibold text-slate-400 tabular-nums">
                            {group.items.length} {group.items.length === 1 ? 'resumo' : 'resumos'}
                          </span>
                          <div className="h-px flex-1 bg-slate-200/80 dark:bg-slate-800" />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 xl:gap-5">
                          {group.items.map((summary) => {
                            const isConfirmingDelete = confirmDeleteSummaryId === summary.id;
                            const isDownloading = downloadingSummaryId === summary.id;
                            return (
                              <div
                                key={summary.id}
                                className="p-5 rounded-2xl bg-slate-50/90 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 hover:border-[#800020]/50 dark:hover:border-[#ff5c5c]/50 hover:shadow-md transition-all duration-200 flex flex-col justify-between space-y-4"
                              >
                                <div className="space-y-1.5">
                                  <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                                    <span className="font-bold text-[#800020] dark:text-[#ff5c5c] uppercase tracking-wider truncate">
                                      {summary.subject}
                                    </span>
                                    <span className="font-mono tabular-nums shrink-0">
                                      {formatLocalDate(summary.createdAt)}
                                    </span>
                                  </div>

                                  <h3 className="font-bold text-slate-900 dark:text-white text-sm leading-snug line-clamp-2">
                                    {summary.summaryTitle}
                                  </h3>
                                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                                    {summary.overview || summary.topic}
                                  </p>
                                </div>

                                {isConfirmingDelete ? (
                                  <div className="pt-3 border-t border-rose-200 dark:border-rose-900/60 flex items-center justify-between gap-2 text-[11px]">
                                    <span className="font-bold text-rose-700 dark:text-rose-300">
                                      Apagar resumo?
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setConfirmDeleteSummaryId(null);
                                          void handleDeleteSummary(summary.id);
                                        }}
                                        className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                                      >
                                        Confirmar
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteSummaryId(null)}
                                        className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
                                      >
                                        Cancelar
                                      </button>
                                    </div>
                                  </div>
                                ) : (
                                  <div className="pt-3 border-t border-slate-200/60 dark:border-slate-800 flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 font-medium tabular-nums">
                                      <span>{summary.keyPoints?.length || 0} pontos</span>
                                    </div>

                                    <div className="flex items-center gap-1">
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteSummaryId(summary.id)}
                                        title="Apagar Resumo"
                                        aria-label={`Apagar resumo ${summary.summaryTitle}`}
                                        className="w-8 h-8 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center justify-center transition-colors cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                      {allowStudentPdf && (
                                        <button
                                          type="button"
                                          disabled={isDownloading}
                                          onClick={() => void handleDownloadSummaryPdf(summary)}
                                          title="Baixar Resumo em PDF"
                                          aria-label={`Baixar PDF de ${summary.summaryTitle}`}
                                          className="w-8 h-8 rounded-full text-slate-500 hover:text-[#800020] dark:hover:text-[#ff5c5c] hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40"
                                        >
                                          <Download className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                      {activeModulesMap.videolesson !== false && onSendSummaryToModule2 && (
                                        <button
                                          type="button"
                                          onClick={() => onSendSummaryToModule2(toSummaryModuleTransfer(summary))}
                                          title="Estudar Videoaula (Módulo 2)"
                                          aria-label={`Enviar ${summary.summaryTitle} para Videoaula`}
                                          className="w-8 h-8 rounded-full text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 flex items-center justify-center transition-colors cursor-pointer"
                                        >
                                          <PlayCircle className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                      {activeModulesMap.flashcards !== false && onSendSummaryToModule3 && (
                                        <button
                                          type="button"
                                          onClick={() => onSendSummaryToModule3(toSummaryModuleTransfer(summary))}
                                          title="Praticar Atividades (Módulo 3)"
                                          aria-label={`Enviar ${summary.summaryTitle} para Atividades`}
                                          className="w-8 h-8 rounded-full text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 flex items-center justify-center transition-colors cursor-pointer"
                                        >
                                          <Layers className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                      {activeModulesMap.upload !== false && onSendSummaryToModule4 && (
                                        <button
                                          type="button"
                                          onClick={() => onSendSummaryToModule4(toSummaryModuleTransfer(summary))}
                                          title="Gerar Prova (Módulo 4)"
                                          aria-label={`Gerar prova de ${summary.summaryTitle}`}
                                          className="w-8 h-8 rounded-full text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/50 flex items-center justify-center transition-colors cursor-pointer"
                                        >
                                          <FileUp className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => setReadingSummaryModalData(toSummaryReadingData(summary))}
                                        title="Abrir no Modo Leitura"
                                        aria-label={`Ler resumo ${summary.summaryTitle}`}
                                        className="w-8 h-8 rounded-full bg-[#800020] hover:bg-[#9a0026] text-white flex items-center justify-center transition-transform hover:scale-105 cursor-pointer shadow-xs"
                                      >
                                        <Eye className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </section>
      )}

      {/* BANCO DE TRILHAS CONCLUÍDAS (Integrado ao Módulo 3 - Amarelo) */}
      {activeModulesMap.flashcards !== false && (
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-2">
              <Trophy className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>Banco de Trilhas Concluídas</span>
            </h2>
            {completedTrails.length > 0 && (
              <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                &middot; {completedTrails.length}{' '}
                {completedTrails.length === 1 ? 'trilha' : 'trilhas'}
              </span>
            )}
          </div>

          {trailSubjectFilterOptions.length > 1 && (
            <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800/80 rounded-full border border-slate-200/60 dark:border-slate-700/60 w-full sm:w-auto max-w-full overflow-x-auto">
              {trailSubjectFilterOptions.map((subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setSelectedTrailSubjectFilter(subj)}
                  className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    selectedTrailSubjectFilter === subj
                      ? 'bg-white dark:bg-slate-700 text-amber-700 dark:text-amber-300 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {subj === 'TODAS' ? 'Todas' : subj}
                </button>
              ))}
            </div>
          )}
        </div>

        {filteredCompletedTrails.length === 0 ? (
          <div className="p-5 sm:p-8 rounded-2xl border-2 border-dashed border-amber-200 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/15 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 mx-auto flex items-center justify-center border border-amber-200 dark:border-amber-800">
              <Layers className="w-6 h-6" />
            </div>
            <div className="space-y-1 max-w-md mx-auto">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {completedTrails.length === 0
                  ? 'Nenhuma trilha concluída nesta conta ainda'
                  : `Nenhuma trilha concluída em "${selectedTrailSubjectFilter}"`}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Finalize todas as lições de uma trilha de atividades no Módulo 3 (Amarelo) para registrá-la aqui, revisar quando quiser ou gerar um simulado completo no Módulo 4.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('flashcards')}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-xs transition-colors cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5 shrink-0" />
                <span>Ir para Atividades Variadas (M3)</span>
              </button>
              {completedTrails.length > 0 && selectedTrailSubjectFilter !== 'TODAS' && (
                <button
                  type="button"
                  onClick={() => setSelectedTrailSubjectFilter('TODAS')}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-200/80 dark:bg-slate-800 hover:bg-slate-300/80 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-semibold text-xs transition-colors cursor-pointer"
                >
                  <span>Ver Todas as Matérias</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 xl:gap-5">
            {filteredCompletedTrails.map(({ trail, totalXp, avgScorePct, lastCompletedAt }) => {
              const isConfirming = confirmDeleteTrailId === trail.id;
              return (
                <div
                  key={trail.id}
                  className="p-5 rounded-2xl bg-slate-50/90 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 hover:border-amber-500/60 hover:shadow-md transition-all duration-200 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      <span className="font-bold text-amber-700 dark:text-amber-400 uppercase tracking-wider truncate">
                        {trail.subject || 'Trilha de Estudos'}
                      </span>
                      <span className="font-mono tabular-nums shrink-0">
                        {lastCompletedAt ? formatLocalDate(lastCompletedAt) : 'Concluída'}
                      </span>
                    </div>

                    <h3 className="font-bold text-slate-900 dark:text-white text-sm leading-snug line-clamp-2">
                      {trail.title}
                    </h3>

                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 leading-relaxed">
                      {trail.description || trail.topic}
                    </p>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold pt-1">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 text-[10px]">
                        <CheckCircle2 className="w-3 h-3 shrink-0" />
                        <span>Concluída ({avgScorePct}%)</span>
                      </span>
                      <span className="text-[11px] font-mono text-amber-700 dark:text-amber-300 tabular-nums">
                        +{totalXp} XP
                      </span>
                    </div>
                  </div>

                  {isConfirming ? (
                    <div className="pt-3 border-t border-rose-200 dark:border-rose-900/60 flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-bold text-rose-700 dark:text-rose-300">
                        Apagar trilha?
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleDeleteCompletedTrail(trail.id)}
                          className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                        >
                          Confirmar
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteTrailId(null)}
                          className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="pt-3 border-t border-slate-200/60 dark:border-slate-800 flex items-center justify-between gap-2">
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium tabular-nums">
                        {trail.lessons.length} {trail.lessons.length === 1 ? 'lição' : 'lições'}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteTrailId(trail.id)}
                          title="Apagar Trilha"
                          aria-label={`Apagar trilha ${trail.title}`}
                          className="w-8 h-8 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        {onSendSummaryToModule4 && (
                          <button
                            type="button"
                            onClick={() => onSendSummaryToModule4(buildSummaryTransferFromTrail(trail))}
                            title="Gerar Simulado da Trilha (Módulo 4)"
                            aria-label={`Gerar simulado da trilha ${trail.title}`}
                            className="w-8 h-8 rounded-full text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/50 flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <FileUp className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleOpenCompletedTrail(trail.id)}
                          title="Abrir e Revisar Trilha no Módulo 3"
                          aria-label={`Abrir trilha ${trail.title}`}
                          className="w-8 h-8 rounded-full bg-amber-500 hover:bg-amber-400 text-slate-950 flex items-center justify-center transition-transform hover:scale-105 cursor-pointer shadow-xs"
                        >
                          <Layers className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
      )}

      {/* BANCO DE SIMULADOS (Integrado ao Módulo 4 - Roxo) */}
      {activeModulesMap.upload !== false && (
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-2">
            <BookOpen className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
            <span>Banco de Provas &amp; Simulados</span>
          </h2>

          <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800/80 rounded-full border border-slate-200/60 dark:border-slate-700/60 w-full sm:w-auto overflow-x-auto">
            {(['TODOS', 'Simulado de Trilha', 'ENEM', 'Vestibular', 'Concurso'] as const).map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedFilter(cat)}
                className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedFilter === cat
                    ? 'bg-white dark:bg-slate-700 text-purple-600 dark:text-purple-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {filteredExams.length === 0 ? (
          <div className="p-5 sm:p-8 rounded-2xl border-2 border-dashed border-purple-200 dark:border-purple-900/60 bg-purple-50/40 dark:bg-purple-950/15 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 mx-auto flex items-center justify-center border border-purple-200 dark:border-purple-800">
              <FileUp className="w-6 h-6" />
            </div>
            <div className="space-y-1 max-w-md mx-auto">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {exams.length === 0
                  ? 'Nenhum simulado cadastrado nesta conta ainda'
                  : `Nenhum simulado na categoria "${selectedFilter}"`}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Acesse o Módulo 4 (Roxo) para gerar provas e simulados personalizados a partir de materiais ou resolver simulados completos.
              </p>
            </div>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => onNavigate('upload')}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
              >
                <FileUp className="w-3.5 h-3.5 shrink-0" />
                <span>Ir para Provas &amp; Simulados (M4)</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 xl:gap-5">
            {filteredExams.map((exam) => {
              const isGlobalExam = globalExamIds.has(exam.id);
              const isConfirmingDelete = !isGlobalExam && confirmDeleteExamId === exam.id;
              return (
                <div
                  key={exam.id}
                  className="p-5 rounded-2xl bg-slate-50/90 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 hover:border-purple-500/50 hover:shadow-md transition-all duration-200 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-bold text-purple-600 dark:text-purple-400 uppercase tracking-wider truncate">
                          {exam.category}
                        </span>
                        {isGlobalExam && (
                          <span className="px-1.5 py-0.5 rounded bg-purple-600/15 text-purple-700 dark:text-purple-300 text-[9px] font-extrabold uppercase shrink-0">
                            Oficial · ADM
                          </span>
                        )}
                      </div>
                      <span className="font-mono tabular-nums shrink-0">
                        {resolveAccurateExamYear({
                          rawYear: exam.year,
                          title: exam.title,
                          sourceFileName: exam.sourceFileName,
                          uploadDate: exam.uploadDate,
                          id: exam.id,
                          institution: exam.institution,
                          category: exam.category
                        })}
                      </span>
                    </div>

                    <h3 className="font-bold text-slate-900 dark:text-white text-sm leading-snug">
                      {exam.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {exam.institution}
                    </p>
                  </div>

                  {isConfirmingDelete ? (
                    <div className="pt-3 border-t border-rose-200 dark:border-rose-900/60 flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-bold text-rose-700 dark:text-rose-300">
                        Apagar prova?
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDeleteExamId(null);
                            onDeleteExam?.(exam.id);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                        >
                          Confirmar
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteExamId(null)}
                          className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="pt-3 border-t border-slate-200/60 dark:border-slate-800 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400 font-medium tabular-nums">
                        <span>{exam.totalQuestions} questões</span>
                        <span>&middot;</span>
                        <span>{exam.durationMinutes} min</span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {!isGlobalExam && onDeleteExam && (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteExamId(exam.id)}
                            title="Apagar Prova"
                            aria-label={`Apagar prova ${exam.title}`}
                            className="w-8 h-8 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onSelectExam(exam)}
                          title="Iniciar Simulado"
                          aria-label={`Iniciar simulado ${exam.title}`}
                          className="w-8 h-8 rounded-full bg-purple-600 hover:bg-purple-500 text-white flex items-center justify-center transition-transform hover:scale-105 cursor-pointer shadow-xs"
                        >
                          <Zap className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
      )}

      {/* BANCO DE ATIVIDADES ESCOLARES CORRIGIDAS (Módulo 5 - Rosa) */}
      {activeModulesMap.photocorrection !== false && (
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-2">
              <Camera className="w-3.5 h-3.5 text-pink-600 dark:text-pink-400" />
              <span>Banco de Atividades Escolares Corrigidas</span>
            </h2>
            {savedPhotoCorrections.length > 0 && (
              <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                &middot; {savedPhotoCorrections.length} {savedPhotoCorrections.length === 1 ? 'atividade' : 'atividades'}
              </span>
            )}
          </div>

          {photoSubjects.length > 1 && (
            <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800/80 rounded-full border border-slate-200/60 dark:border-slate-700/60 w-full sm:w-auto overflow-x-auto">
              {photoSubjects.map((subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setSelectedPhotoSubjectFilter(subj)}
                  className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    selectedPhotoSubjectFilter === subj
                      ? 'bg-white dark:bg-slate-700 text-pink-600 dark:text-pink-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {subj === 'TODAS' ? 'Todas' : subj}
                </button>
              ))}
            </div>
          )}
        </div>

        {filteredPhotoCorrections.length === 0 ? (
          <div className="p-5 sm:p-8 rounded-2xl border-2 border-dashed border-pink-200 dark:border-pink-900/60 bg-pink-50/40 dark:bg-pink-950/15 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-pink-100 dark:bg-pink-950/60 text-pink-600 dark:text-pink-400 mx-auto flex items-center justify-center border border-pink-200 dark:border-pink-800">
              <Camera className="w-6 h-6" />
            </div>
            <div className="space-y-1 max-w-md mx-auto">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {savedPhotoCorrections.length === 0
                  ? 'Nenhuma atividade corrigida por foto nesta conta ainda'
                  : `Nenhuma atividade em "${selectedPhotoSubjectFilter}"`}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Envie fotos das suas tarefas e exercícios do caderno ou apostila no Módulo 5 (Rosa) para que o Betron corrija passo a passo com Gemini Vision.
              </p>
            </div>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => onNavigate('photocorrection')}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-pink-600 hover:bg-pink-500 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5 shrink-0" />
                <span>Corrigir Atividade por Foto (M5)</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 xl:gap-5">
            {filteredPhotoCorrections.map((photo) => {
              const isConfirming = confirmDeletePhotoCorrectionId === photo.id;
              return (
                <div
                  key={photo.id}
                  className="p-5 rounded-2xl bg-slate-50/90 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 hover:border-pink-500/50 hover:shadow-md transition-all duration-200 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      <span className="font-bold text-pink-600 dark:text-pink-400 uppercase tracking-wider truncate">
                        {photo.subject || 'Atividade Geral'}
                      </span>
                      <span className="font-mono tabular-nums shrink-0">
                        {photo.correctedAt || formatLocalDate(photo.correctedAtIso)}
                      </span>
                    </div>

                    <h3 className="font-bold text-slate-900 dark:text-white text-sm leading-snug line-clamp-2">
                      {photo.activityTitle}
                    </h3>

                    {photo.imagePreviewDataUrl && (
                      <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 h-32">
                        <img
                          src={photo.imagePreviewDataUrl}
                          alt={photo.activityTitle}
                          className="w-full h-full object-cover object-top"
                        />
                      </div>
                    )}

                    <div className="flex items-center justify-between text-xs font-bold pt-1">
                      <span className="text-slate-600 dark:text-slate-300">
                        Acerto: {photo.correctCount}/{photo.totalQuestions} ({photo.accuracyPct}%)
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] ${
                          photo.accuracyPct >= 70
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : photo.accuracyPct >= 40
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                            : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                        }`}
                      >
                        {photo.accuracyPct >= 70 ? 'Bom Desempenho' : photo.accuracyPct >= 40 ? 'Parcial' : 'Revisar'}
                      </span>
                    </div>
                  </div>

                  {isConfirming ? (
                    <div className="pt-3 border-t border-rose-200 dark:border-rose-900/60 flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-bold text-rose-700 dark:text-rose-300">
                        Apagar registro?
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleDeletePhotoCorrection(photo.id)}
                          className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                        >
                          Confirmar
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeletePhotoCorrectionId(null)}
                          className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="pt-3 border-t border-slate-200/60 dark:border-slate-800 flex items-center justify-between gap-2">
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                        {photo.questions?.length || 0} questão(ões) analisadas
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setConfirmDeletePhotoCorrectionId(photo.id)}
                          title="Apagar Correção"
                          aria-label={`Apagar correção ${photo.activityTitle}`}
                          className="w-8 h-8 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setInspectingPhotoCorrection(photo)}
                          title="Ver Correção Detalhada"
                          aria-label={`Ver detalhes da correção ${photo.activityTitle}`}
                          className="w-8 h-8 rounded-full bg-pink-600 hover:bg-pink-500 text-white flex items-center justify-center transition-transform hover:scale-105 cursor-pointer shadow-xs"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
      )}

      {/* BANCO DE REDAÇÕES FEITAS (Módulo 6 - Cinza Escuro) */}
      {activeModulesMap.essays !== false && (
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-2">
              <PenTool className="w-3.5 h-3.5 text-slate-800 dark:text-slate-200" />
              <span>Banco de Redações Feitas</span>
            </h2>
            {savedEssays.length > 0 && (
              <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                &middot; {savedEssays.length} {savedEssays.length === 1 ? 'redação' : 'redações'}
              </span>
            )}
          </div>

          <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800/80 rounded-full border border-slate-200/60 dark:border-slate-700/60 w-full sm:w-auto overflow-x-auto">
            {essayModelFilterOptions.map((mod) => (
              <button
                key={mod}
                type="button"
                onClick={() => setSelectedEssayModelFilter(mod as any)}
                className={`px-3.5 sm:px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  selectedEssayModelFilter === mod
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {mod}
              </button>
            ))}
          </div>
        </div>

        {filteredEssays.length === 0 ? (
          <div className="p-5 sm:p-8 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/30 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 mx-auto flex items-center justify-center border border-slate-300 dark:border-slate-700">
              <PenTool className="w-6 h-6" />
            </div>
            <div className="space-y-1 max-w-md mx-auto">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {savedEssays.length === 0
                  ? 'Nenhuma redação corrigida nesta conta ainda'
                  : `Nenhuma redação no modelo "${selectedEssayModelFilter}"`}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Escreva ou cole sua redação no Módulo 6 (Redação Betron) para receber avaliação completa nas 5 competências do ENEM e vestibulares.
              </p>
            </div>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => onNavigate('essays')}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
              >
                <PenTool className="w-3.5 h-3.5 shrink-0" />
                <span>Ir para Laboratório de Redação (M6)</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 xl:gap-5">
            {filteredEssays.map((essay) => {
              const isConfirming = confirmDeleteEssayId === essay.id;
              return (
                <div
                  key={essay.id}
                  className="p-5 rounded-2xl bg-slate-50/90 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 hover:border-slate-400 dark:hover:border-slate-600 hover:shadow-md transition-all duration-200 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                      <span className="font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
                        {essay.examModel}
                      </span>
                      <span className="font-mono tabular-nums shrink-0">
                        {essay.correctedAt || formatEssayCorrectedAt(essay)}
                      </span>
                    </div>

                    <h3 className="font-bold text-slate-900 dark:text-white text-sm leading-snug line-clamp-2">
                      {essay.theme}
                    </h3>

                    <div className="flex items-center justify-between text-xs font-bold pt-1">
                      <span className="text-slate-700 dark:text-slate-200 tabular-nums font-black text-sm">
                        {essay.totalScore} <span className="text-xs font-medium text-slate-400">/ {essay.maxTotalScore || 1000} pts</span>
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          essay.totalScore >= 900
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : essay.totalScore >= 700
                            ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                            : essay.totalScore >= 500
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                            : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                        }`}
                      >
                        {essay.gradeTier || 'Avaliado'}
                      </span>
                    </div>
                  </div>

                  {isConfirming ? (
                    <div className="pt-3 border-t border-rose-200 dark:border-rose-900/60 flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-bold text-rose-700 dark:text-rose-300">
                        Apagar redação?
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleDeleteEssay(essay.id)}
                          className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                        >
                          Confirmar
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteEssayId(null)}
                          className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="pt-3 border-t border-slate-200/60 dark:border-slate-800 flex items-center justify-between gap-2">
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
                        {essay.competencies?.length || 0} competências analisadas
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteEssayId(essay.id)}
                          title="Apagar Redação"
                          aria-label={`Apagar redação ${essay.theme}`}
                          className="w-8 h-8 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setInspectingEssay(essay)}
                          title="Ver Correção Detalhada da Redação"
                          aria-label={`Ver detalhes da redação ${essay.theme}`}
                          className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center transition-transform hover:scale-105 cursor-pointer shadow-xs"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
      )}

      <SummaryReadingModal
        summary={readingSummaryModalData}
        studentProfile={userProfile}
        onClose={() => setReadingSummaryModalData(null)}
      />

      {inspectingPhotoCorrection && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-pink-200 dark:border-pink-800 shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-7 space-y-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2.5 rounded-xl bg-pink-600 text-white shadow-xs shrink-0">
                  <Camera className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-mono font-bold text-pink-600 dark:text-pink-400 uppercase">
                    {inspectingPhotoCorrection.subject || 'Atividade Corrigida'} &middot; {inspectingPhotoCorrection.correctedAt}
                  </div>
                  <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white truncate">
                    {inspectingPhotoCorrection.activityTitle}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectingPhotoCorrection(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {inspectingPhotoCorrection.imagePreviewDataUrl && (
              <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950 max-h-72">
                <img
                  src={inspectingPhotoCorrection.imagePreviewDataUrl}
                  alt={inspectingPhotoCorrection.activityTitle}
                  className="w-full h-full object-contain mx-auto max-h-72"
                />
              </div>
            )}

            <div className="p-4 rounded-2xl bg-pink-50 dark:bg-pink-950/30 border border-pink-200 dark:border-pink-800 space-y-1">
              <div className="text-xs font-bold text-pink-900 dark:text-pink-200 uppercase tracking-wide">
                Avaliação Geral do Betron
              </div>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {inspectingPhotoCorrection.overallFeedback}
              </p>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Questões Analisadas ({inspectingPhotoCorrection.questions?.length || 0})
              </h3>
              <div className="space-y-3">
                {(inspectingPhotoCorrection.questions || []).map((q, idx) => (
                  <div
                    key={idx}
                    className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-black text-slate-900 dark:text-white">
                        Questão {q.questionNumber || idx + 1}: {q.identifiedQuestion}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-md text-[10px] font-bold ${
                          q.status === 'Correta'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : q.status === 'Parcial'
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                            : 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300'
                        }`}
                      >
                        {q.status}
                      </span>
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-300">
                      <strong>Resposta do Aluno:</strong> {q.studentAnswer || 'Não informada'}
                    </div>
                    <div className="text-xs text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800 leading-relaxed">
                      <strong>Explicação Passo a Passo:</strong> {q.stepByStepExplanation}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setInspectingPhotoCorrection(null)}
                className="px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white font-bold text-xs cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {inspectingEssay && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-7 space-y-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2.5 rounded-xl bg-slate-800 text-white shadow-xs shrink-0">
                  <PenTool className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-mono font-bold text-slate-600 dark:text-slate-300 uppercase">
                    {inspectingEssay.examModel} &middot; {inspectingEssay.correctedAt || formatEssayCorrectedAt(inspectingEssay)}
                  </div>
                  <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white truncate">
                    {inspectingEssay.theme}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectingEssay(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <div>
                <div className="text-xs font-bold text-slate-500 uppercase">Nota Final</div>
                <div className="text-2xl font-black text-slate-900 dark:text-white tabular-nums">
                  {inspectingEssay.totalScore} <span className="text-xs font-normal text-slate-400">/ {inspectingEssay.maxTotalScore || 1000}</span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs font-bold text-slate-500 uppercase">Desempenho</div>
                <div className="text-xs font-extrabold text-slate-800 dark:text-slate-200 px-3 py-1 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 mt-1">
                  {inspectingEssay.gradeTier}
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700 space-y-1">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wide">
                Parecer Geral do Betron
              </div>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {inspectingEssay.generalComment}
              </p>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Competências Avaliadas ({inspectingEssay.competencies?.length || 0})
              </h3>
              <div className="space-y-2.5">
                {(inspectingEssay.competencies || []).map((comp, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-slate-900 dark:text-white">
                        {comp.name}
                      </span>
                      <span className="text-xs font-mono font-bold text-slate-800 dark:text-slate-200 bg-white dark:bg-slate-900 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-800">
                        {comp.score} / {comp.maxScore || 200} pts
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {comp.feedback}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {inspectingEssay.essayText && (
              <div className="space-y-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Texto da Redação Enviada
                </h3>
                <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed max-h-60 overflow-y-auto">
                  {inspectingEssay.essayText}
                </div>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setInspectingEssay(null)}
                className="px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white font-bold text-xs cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
