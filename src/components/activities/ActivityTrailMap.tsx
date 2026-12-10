import React, { useState } from 'react';
import {
  CheckCircle2,
  Lock,
  Play,
  RotateCw,
  Sparkles,
  Trash2,
  Trophy
} from 'lucide-react';
import {
  ActivityLesson,
  ActivityLessonCompletion,
  ActivityTrail
} from '../../types';
import { getLessonUnlockStatus } from '../../services/activityTrailService';

interface ActivityTrailMapProps {
  trail: ActivityTrail;
  completedLessonIds: string[];
  lessonCompletions: Record<string, ActivityLessonCompletion>;
  onStartLesson: (lesson: ActivityLesson) => void;
  onStartExamFromTrail?: (trail: ActivityTrail) => void;
  onDeleteTrail?: (trailId: string) => void;
}

const STEP_OFFSETS = ['md:translate-x-0', 'md:translate-x-10', 'md:translate-x-0', 'md:-translate-x-10'];

export const ActivityTrailMap: React.FC<ActivityTrailMapProps> = ({
  trail,
  completedLessonIds,
  lessonCompletions,
  onStartLesson,
  onStartExamFromTrail,
  onDeleteTrail
}) => {
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const completedInTrail = trail.lessons.filter((l) => completedLessonIds.includes(l.id)).length;
  const totalInTrail = Math.max(1, trail.lessons.length);
  const trailProgressPct = Math.round((completedInTrail / totalInTrail) * 100);

  return (
    <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-8 shadow-xs space-y-6 transition-colors">
      {/* Cabeçalho da Trilha Selecionada */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-amber-700 dark:text-amber-300">
            <span>{trail.subject}</span>
            <span>&bull;</span>
            <span>
              {trail.source === 'offline_bank'
                ? 'Banco Base Offline'
                : trail.source === 'pdf_notes'
                ? 'Gerada de Material PDF'
                : 'Gerada pelo Betron'}
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white tracking-tight">
            {trail.title}
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
            {trail.description}
          </p>
        </div>

        <div className="sm:text-right shrink-0 space-y-2 min-w-[180px]">
          <div className="flex items-center sm:justify-end gap-2 text-xs font-bold text-slate-800 dark:text-slate-200">
            <Trophy className="w-4 h-4 text-amber-500" />
            <span>
              {completedInTrail} de {trail.lessons.length} lições concluídas
            </span>
          </div>
          <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-amber-400 rounded-full transition-all duration-300"
              style={{ width: `${trailProgressPct}%` }}
            />
          </div>
          {onDeleteTrail && (
            <div className="flex items-center sm:justify-end gap-2 pt-0.5">
              {confirmingDelete ? (
                <div className="inline-flex items-center gap-1.5 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-2.5 py-1 rounded-xl text-[11px]">
                  <span className="font-bold text-rose-700 dark:text-rose-300">Apagar trilha?</span>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmingDelete(false);
                      onDeleteTrail(trail.id);
                    }}
                    className="px-2 py-0.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                  >
                    Confirmar
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(false)}
                    className="px-2 py-0.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Apagar trilha</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Trilha Visual Sinuosa Estilo Duolingo */}
      <div className="relative py-2 flex flex-col items-center space-y-6">
        {trail.lessons.map((lesson, idx) => {
          const status = getLessonUnlockStatus(trail, idx, completedLessonIds);
          const completion = lessonCompletions[lesson.id];
          const offsetClass = STEP_OFFSETS[idx % STEP_OFFSETS.length];
          const isLast = idx === trail.lessons.length - 1;

          return (
            <div key={lesson.id} className="relative w-full max-w-xl flex flex-col items-center">
              {/* Conector vertical entre etapas */}
              {!isLast && (
                <div
                  aria-hidden="true"
                  className={`hidden sm:block absolute top-16 bottom-[-26px] w-1 rounded-full ${
                    status === 'completed'
                      ? 'bg-emerald-400/70 dark:bg-emerald-700/70'
                      : 'bg-slate-200 dark:bg-slate-800'
                  }`}
                />
              )}

              <div
                className={`relative z-10 w-full transition-transform duration-200 ${offsetClass}`}
              >
                <div
                  className={`rounded-3xl border-2 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
                    status === 'completed'
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/20 border-emerald-400/70 dark:border-emerald-800'
                      : status === 'current'
                      ? 'bg-amber-50/80 dark:bg-amber-950/25 border-amber-400 shadow-md shadow-amber-500/10'
                      : 'bg-slate-50 dark:bg-slate-950/50 border-slate-200 dark:border-slate-800 opacity-75'
                  }`}
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    {/* Ícone da Etapa */}
                    <div
                      className={`w-13 h-13 rounded-2xl flex items-center justify-center shrink-0 font-black shadow-xs ${
                        status === 'completed'
                          ? 'bg-emerald-600 text-white'
                          : status === 'current'
                          ? 'bg-amber-400 text-slate-950 ring-4 ring-amber-400/25'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {status === 'completed' ? (
                        <CheckCircle2 className="w-6 h-6" />
                      ) : status === 'current' ? (
                        <Play className="w-6 h-6 fill-current ml-0.5" />
                      ) : (
                        <Lock className="w-5 h-5" />
                      )}
                    </div>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                        <span
                          className={
                            status === 'completed'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : status === 'current'
                              ? 'text-amber-700 dark:text-amber-300'
                              : 'text-slate-500 dark:text-slate-400'
                          }
                        >
                          {status === 'completed'
                            ? 'CONCLUÍDA'
                            : status === 'current'
                            ? 'ETAPA ATUAL'
                            : 'BLOQUEADA'}
                        </span>
                        <span className="text-slate-400">&bull;</span>
                        <span className="text-amber-600 dark:text-amber-400">
                          +{lesson.xpReward} XP
                        </span>
                        {completion && (
                          <>
                            <span className="text-slate-400">&bull;</span>
                            <span className="text-emerald-700 dark:text-emerald-400">
                              Melhor nota: {completion.scorePct}%
                            </span>
                          </>
                        )}
                      </div>

                      <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white leading-snug">
                        {lesson.title}
                      </h3>
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        {lesson.description}
                      </p>
                      <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 pt-0.5">
                        {lesson.exercises.length} desafios &bull; Flashcard &bull; 4 Opções &bull; Pares &bull; Discursiva
                      </div>
                    </div>
                  </div>

                  {/* Ação da Etapa */}
                  <div className="shrink-0 sm:self-center">
                    {status === 'locked' ? (
                      <div className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-200/80 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-xs font-bold">
                        <Lock className="w-3.5 h-3.5" />
                        <span>Conclua a etapa anterior</span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onStartLesson(lesson)}
                        className={`w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-2xl text-xs font-black transition-all cursor-pointer inline-flex items-center justify-center gap-2 ${
                          status === 'completed'
                            ? 'bg-white dark:bg-slate-800 border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                            : 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-md'
                        }`}
                      >
                        {status === 'completed' ? (
                          <>
                            <RotateCw className="w-3.5 h-3.5" />
                            <span>Praticar Novamente</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Iniciar Lição</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Ação pós-atividades: testar conhecimentos em simulado (Módulo 4 · Roxo) */}
      {completedInTrail > 0 && onStartExamFromTrail && (
        <div
          className={`rounded-2xl border p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
            completedInTrail >= trail.lessons.length
              ? 'bg-purple-50/90 dark:bg-purple-950/30 border-purple-300 dark:border-purple-800'
              : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800'
          }`}
        >
          <div className="space-y-1">
            <div className="text-xs font-black uppercase tracking-wider text-purple-600 dark:text-purple-400">
              {completedInTrail >= trail.lessons.length
                ? 'Trilha concluída! Hora de testar no Módulo 4'
                : 'Prática em andamento'}
            </div>
            <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
              {completedInTrail >= trail.lessons.length
                ? `Fazer Simulado sobre ${trail.title || trail.subject || 'esta trilha'}`
                : `Testar seus conhecimentos em ${trail.title || trail.subject || 'esta trilha'} agora`}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Gere um simulado com 10 questões (9 de múltipla escolha e 1 discursiva) no Módulo 4 totalmente coerente com as perguntas e respostas desta atividade.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onStartExamFromTrail({ ...trail, topic: trail.topic || trail.title || trail.subject })}
            className="w-full sm:w-auto shrink-0 min-h-[46px] px-6 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-500 text-white font-black text-xs sm:text-sm shadow-sm transition-colors cursor-pointer inline-flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            <span>Fazer Simulado Agora</span>
          </button>
        </div>
      )}
    </div>
  );
};
