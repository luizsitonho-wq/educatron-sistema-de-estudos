import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Sparkles, 
  ArrowRight, 
  RotateCcw, 
  BarChart3, 
  Layers, 
  AlertTriangle, 
  Filter,
  Check,
  X,
  FileCheck2
} from 'lucide-react';
import { Exam, ExamAttempt } from '../types';
import { formatLocalDateTime } from '../utils/dateTime';

interface ExamResultViewProps {
  attempt: ExamAttempt;
  exam: Exam;
  onRetake: () => void;
  onNavigateToProfile: () => void;
  onGenerateFlashcardsForMistakes: (topics: string[]) => void;
}

export const ExamResultView: React.FC<ExamResultViewProps> = ({
  attempt,
  exam,
  onRetake,
  onNavigateToProfile,
  onGenerateFlashcardsForMistakes
}) => {
  const [filterView, setFilterView] = useState<'ALL' | 'CORRECT' | 'INCORRECT'>('ALL');

  useEffect(() => {
    // Solta confetes comemorativos se o aluno acertou 70% ou mais
    if (attempt.percentage >= 70) {
      try {
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 }
        });
      } catch {
        // Fallback gracioso
      }
    }
  }, [attempt.percentage]);

  const formatTime = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins}m ${secs}s`;
  };

  const avgTimePerQuestion = Math.round(attempt.timeSpentSeconds / Math.max(1, exam.questions.length));

  const isQuestionUnkeyed = (q: Exam['questions'][number]) =>
    q.type === 'multiple_choice' && (q.answerVerified === false || !q.correctAnswer);

  // Filtragem das questões
  const filteredQuestions = exam.questions.filter((q) => {
    const ans = attempt.answers[q.id];
    const unkeyed = isQuestionUnkeyed(q);
    if (filterView === 'CORRECT') return !unkeyed && !!ans?.isCorrect;
    if (filterView === 'INCORRECT') return !unkeyed && !ans?.isCorrect;
    return true;
  });

  const incorrectCount = Math.max(0, attempt.totalQuestions - attempt.score);

  // Tópicos com erros para sugestão de flashcards
  const mistakeTopics = attempt.incorrectTopicClusters.map(c => c.topic);

  return (
    <div className="max-w-7xl mx-auto space-y-8 pb-16">
      
      {/* Placar de Desempenho e Feedback Imediato */}
      <section className="bg-white rounded-3xl border border-slate-200 p-4 sm:p-8 shadow-sm space-y-5 sm:space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5 sm:pb-6">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-purple-600 text-white text-[11px] sm:text-xs font-bold mb-1.5">
              <FileCheck2 className="w-3.5 h-3.5 shrink-0" />
              <span>MÓDULO 04 · CORREÇÃO E GABARITO</span>
            </div>
            <h1 className="text-xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
              Resultado: {exam.title}
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              {exam.category} • {exam.institution} • Simulado concluído em {formatLocalDateTime(attempt.date)}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0 w-full sm:w-auto">
            <button
              onClick={onRetake}
              className="flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-2 rounded-xl border border-purple-200 text-purple-700 bg-purple-50 hover:bg-purple-100 font-semibold text-xs transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>Refazer</span>
            </button>

            <button
              onClick={onNavigateToProfile}
              className="flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-2.5 sm:py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
            >
              <BarChart3 className="w-3.5 h-3.5 shrink-0" />
              <span>Diagnóstico (M7)</span>
            </button>
          </div>
        </div>

        {/* Grade de Estatísticas da Tentativa */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className={`p-3.5 sm:p-4 rounded-2xl border ${
            attempt.percentage >= 70
              ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
              : 'bg-amber-50/70 border-amber-200 text-amber-900'
          }`}>
            <div className="text-[11px] sm:text-xs font-bold uppercase tracking-wider opacity-80">Taxa de Acerto</div>
            <div className="text-2xl sm:text-3xl font-black mt-1 tabular-nums">{attempt.percentage}%</div>
            <div className="text-[11px] sm:text-xs opacity-70 mt-0.5 tabular-nums">{attempt.score} de {attempt.totalQuestions} acertadas</div>
          </div>

          <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-800">
            <div className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-500">Tempo Total</div>
            <div className="text-2xl sm:text-3xl font-black mt-1 font-mono tabular-nums">{formatTime(attempt.timeSpentSeconds)}</div>
            <div className="text-[11px] sm:text-xs text-slate-500 mt-0.5 tabular-nums">Estimado: {exam.durationMinutes} min</div>
          </div>

          <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50 border border-slate-200 text-slate-800">
            <div className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-500">Tempo / Questão</div>
            <div className="text-2xl sm:text-3xl font-black mt-1 font-mono tabular-nums">{avgTimePerQuestion}s</div>
            <div className="text-[11px] sm:text-xs text-slate-500 mt-0.5">Ritmo médio</div>
          </div>

          <div className="p-3.5 sm:p-4 rounded-2xl bg-rose-50/70 border border-rose-200 text-rose-900">
            <div className="text-[11px] sm:text-xs font-bold uppercase tracking-wider opacity-80">Para Revisão</div>
            <div className="text-2xl sm:text-3xl font-black mt-1 tabular-nums">{incorrectCount}</div>
            <div className="text-[11px] sm:text-xs opacity-70 mt-0.5">Comentadas abaixo</div>
          </div>
        </div>

        {/* Parecer Pedagógico Geral integrado no Módulo 4 (Índigo) */}
        {attempt.aiDiagnosis && (
          <div className="p-6 sm:p-7 rounded-3xl bg-gradient-to-br from-slate-900 via-purple-950 to-slate-900 text-white shadow-xl space-y-4 border border-purple-500/30">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-purple-800/60 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-500/30 flex items-center justify-center text-violet-300 border border-purple-400/40 shadow-xs">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base text-white flex items-center gap-2">
                    <span>Parecer Pedagógico Individualizado</span>
                  </h3>
                  <p className="text-[11px] text-purple-200">
                    Avaliação do seu caderno de respostas (objetivas e dissertativas)
                  </p>
                </div>
              </div>

              <span className="text-[10px] font-bold px-3 py-1 rounded-full bg-purple-500/20 text-purple-200 border border-purple-400/40">
                ✓ Correção Integrada · Módulo 4
              </span>
            </div>

            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed font-normal">
              {attempt.aiDiagnosis.overallFeedback}
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
              {attempt.aiDiagnosis.strengths && attempt.aiDiagnosis.strengths.length > 0 && (
                <div className="p-4 rounded-2xl bg-emerald-950/40 border border-emerald-500/30 space-y-2">
                  <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    Pontos Fortes Demonstrados na Prova:
                  </span>
                  <ul className="text-xs text-emerald-100 space-y-1 list-disc list-inside leading-relaxed">
                    {attempt.aiDiagnosis.strengths.map((st, i) => (
                      <li key={i}>{st}</li>
                    ))}
                  </ul>
                </div>
              )}

              {attempt.aiDiagnosis.weaknesses && attempt.aiDiagnosis.weaknesses.length > 0 && (
                <div className="p-4 rounded-2xl bg-amber-950/40 border border-amber-500/30 space-y-2">
                  <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                    Pontos de Atenção &amp; Conteúdos a Revisar:
                  </span>
                  <ul className="text-xs text-amber-100 space-y-1 list-disc list-inside leading-relaxed">
                    {attempt.aiDiagnosis.weaknesses.map((wk, i) => (
                      <li key={i}>{wk}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {attempt.aiDiagnosis.studyPlanAdvice && (
              <div className="p-4 rounded-2xl bg-purple-900/40 border border-purple-400/30 text-xs text-purple-100 space-y-1">
                <span className="font-bold text-violet-300 flex items-center gap-1 text-[11px] uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5 text-violet-300" />
                  Orientação para seus Próximos Estudos:
                </span>
                <p className="leading-relaxed text-slate-200">{attempt.aiDiagnosis.studyPlanAdvice}</p>
              </div>
            )}
          </div>
        )}

        {/* Identificação de Padrões e Diagnóstico de Erros */}
        {attempt.incorrectTopicClusters.length > 0 && (
          <div className="p-5 rounded-2xl bg-amber-50 border border-amber-200 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Identificação de Padrões de Erro por Assunto</span>
              </div>

              {mistakeTopics.length > 0 && (
                <button
                  onClick={() => onGenerateFlashcardsForMistakes(mistakeTopics)}
                  className="self-start sm:self-auto flex items-center gap-1.5 px-3 py-2 sm:py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs shadow-xs transition-colors cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5 shrink-0" />
                  <span>Treinar Erros em Atividades</span>
                </button>
              )}
            </div>

            <p className="text-xs text-amber-800 leading-relaxed">
              O sistema detectou que seus erros se concentram em temas específicos. Recomendamos atenção concentrada nestes tópicos antes da sua próxima tentativa:
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
              {attempt.incorrectTopicClusters.map((cluster, i) => (
                <div key={i} className="p-3 bg-white/90 rounded-xl border border-amber-200/80 text-xs space-y-1">
                  <div className="flex items-center justify-between font-bold text-slate-900">
                    <span>{cluster.topic}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold">
                      {cluster.subject}
                    </span>
                  </div>
                  <p className="text-slate-600 text-[11px] leading-relaxed">{cluster.recommendation}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Detalhamento Questão por Questão com Feedback Imediato e Gabarito */}
      <section className="space-y-4">
        
        {/* Barra de Filtro de Questões */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Gabarito Comentado e Análise das Respostas</h2>
            <p className="text-xs text-slate-500">Revise o feedback pedagógico de cada item</p>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <button
              onClick={() => setFilterView('ALL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filterView === 'ALL'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              Todas ({exam.questions.length})
            </button>
            <button
              onClick={() => setFilterView('CORRECT')}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filterView === 'CORRECT'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white border border-slate-200 text-emerald-700 hover:bg-emerald-50'
              }`}
            >
              <Check className="w-3 h-3" />
              <span>Acertos ({attempt.score})</span>
            </button>
            <button
              onClick={() => setFilterView('INCORRECT')}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filterView === 'INCORRECT'
                  ? 'bg-rose-600 text-white'
                  : 'bg-white border border-slate-200 text-rose-700 hover:bg-rose-50'
              }`}
            >
              <X className="w-3 h-3" />
              <span>Erros ({incorrectCount})</span>
            </button>
          </div>
        </div>

        {/* Lista de Questões com Feedback Visual */}
        <div className="space-y-4">
          {filteredQuestions.map((q) => {
            const studentAns = attempt.answers[q.id];
            const isUnkeyed = isQuestionUnkeyed(q);
            const isCorrect = !isUnkeyed && !!studentAns?.isCorrect;

            return (
              <div
                key={q.id}
                className={`p-4 sm:p-6 rounded-3xl border transition-all bg-white shadow-xs ${
                  isUnkeyed
                    ? 'border-slate-200 hover:border-slate-300'
                    : isCorrect
                    ? 'border-emerald-200 hover:border-emerald-300'
                    : 'border-rose-200 hover:border-rose-300'
                }`}
              >
                {/* Cabeçalho da Questão */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-800 font-bold text-xs flex items-center justify-center">
                      {q.number}
                    </span>
                    <span className="text-xs font-bold text-slate-700">{q.subject}</span>
                    <span className="text-xs text-purple-600 font-medium">• {q.topic}</span>
                  </div>

                  {/* Indicador Visual Imediato de Acerto, Erro ou Sem Gabarito */}
                  <div className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                    isUnkeyed
                      ? 'bg-slate-100 text-slate-700'
                      : isCorrect
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-rose-100 text-rose-800'
                  }`}>
                    {isUnkeyed ? (
                      <>
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Sem gabarito</span>
                      </>
                    ) : isCorrect ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Acertou</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Errou</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Conteúdo em 2 colunas no computador: Enunciado/Alternativas à esquerda e Parecer/Resolução à direita */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  <div className="lg:col-span-7 space-y-4 min-w-0">
                    {/* Enunciado */}
                    <p className="text-xs sm:text-sm text-slate-800 leading-relaxed font-normal">
                      {q.text}
                    </p>

                    {/* Exibição para Múltipla Escolha */}
                    {q.type === 'multiple_choice' && q.options && (
                      <div className="space-y-2">
                        {q.options.map((opt) => {
                          const isStudentChoice = studentAns?.selectedOption === opt.id;
                          const isOfficialCorrect = !isUnkeyed && q.correctAnswer === opt.id;

                          let style = 'border-slate-100 bg-slate-50/50 text-slate-600';
                          if (isOfficialCorrect) {
                            style = 'border-emerald-300 bg-emerald-50 text-emerald-900 font-semibold ring-1 ring-emerald-400';
                          } else if (isStudentChoice && isUnkeyed) {
                            style = 'border-purple-300 bg-purple-50 text-purple-900 font-semibold';
                          } else if (isStudentChoice && !isCorrect) {
                            style = 'border-rose-300 bg-rose-50 text-rose-900 font-semibold';
                          }

                          return (
                            <div
                              key={opt.id}
                              className={`p-3 rounded-xl border text-xs flex items-start gap-3 ${style}`}
                            >
                              <span className={`w-6 h-6 rounded-md font-bold text-xs flex items-center justify-center shrink-0 ${
                                isOfficialCorrect
                                  ? 'bg-emerald-600 text-white'
                                  : isStudentChoice && isUnkeyed
                                  ? 'bg-purple-600 text-white'
                                  : isStudentChoice
                                  ? 'bg-rose-600 text-white'
                                  : 'bg-slate-200 text-slate-700'
                              }`}>
                                {opt.id}
                              </span>
                              <span className="pt-0.5 leading-relaxed">{opt.text}</span>

                              {isOfficialCorrect && (
                                <span className="ml-auto text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded shrink-0">
                                  Gabarito Oficial
                                </span>
                              )}
                              {isStudentChoice && !isOfficialCorrect && (
                                <span className={`ml-auto text-[10px] font-bold px-2 py-0.5 rounded shrink-0 ${
                                  isUnkeyed ? 'text-purple-700 bg-purple-100' : 'text-rose-700 bg-rose-100'
                                }`}>
                                  Sua Escolha
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Exibição para Discursiva */}
                    {q.type === 'discursive' && (
                      <div className="space-y-3">
                        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-600 text-[11px]">Sua Resposta:</span>
                            {typeof studentAns?.scorePercentage === 'number' && (
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                                studentAns.scorePercentage >= 70
                                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                  : studentAns.scorePercentage >= 50
                                  ? 'bg-amber-100 text-amber-800 border-amber-300'
                                  : 'bg-rose-100 text-rose-800 border-rose-300'
                              }`}>
                                Nota atribuída pelo Betron: {studentAns.scorePercentage}%
                              </span>
                            )}
                          </div>
                          <p className="text-slate-800 italic leading-relaxed">
                            {studentAns?.discursiveText || '(Nenhuma resposta redigida)'}
                          </p>
                        </div>

                        <div className="p-3 bg-emerald-50/70 rounded-xl border border-emerald-200 text-xs space-y-1">
                          <span className="font-bold text-emerald-900 text-[11px]">Padrão de Resposta Esperado da Banca:</span>
                          <p className="text-slate-800 leading-relaxed">{q.correctAnswer}</p>
                          {q.expectedKeywords && q.expectedKeywords.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1 pt-1.5">
                              <span className="text-[10px] font-semibold text-emerald-800">Termos essenciais:</span>
                              {q.expectedKeywords.map((kw, i) => (
                                <span key={i} className="px-1.5 py-0.5 rounded bg-white text-emerald-800 text-[10px] border border-emerald-200 font-mono">
                                  {kw}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="lg:col-span-5 space-y-3 min-w-0">
                    {/* Feedback Personalizado do Corretor IA */}
                    {studentAns?.feedback && (
                      <div className={`p-3.5 rounded-2xl border text-xs space-y-1 ${
                        isUnkeyed
                          ? 'bg-slate-50 border-slate-200 text-slate-700'
                          : isCorrect
                          ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                          : 'bg-rose-50/70 border-rose-200 text-rose-900'
                      }`}>
                        <div className="flex items-center gap-1.5 font-bold text-[11px]">
                          <Sparkles className="w-3.5 h-3.5 shrink-0" />
                          <span>Parecer do Betron sobre sua Resposta:</span>
                        </div>
                        <p className="leading-relaxed">{studentAns.feedback}</p>
                      </div>
                    )}

                    {/* Análise Detalhada Individual do Betron */}
                    {studentAns?.aiDetailedAnalysis && (
                      <div className="p-3.5 rounded-2xl bg-violet-50/80 border border-violet-200 text-xs text-violet-950 space-y-1">
                        <div className="flex items-center gap-1.5 font-bold text-violet-900 text-[11px]">
                          <Sparkles className="w-3.5 h-3.5 text-violet-600 shrink-0" />
                          <span>Análise Técnica e Critérios de Nota (Betron):</span>
                        </div>
                        <p className="leading-relaxed">{studentAns.aiDetailedAnalysis}</p>
                      </div>
                    )}

                    {/* Explicação Pedagógica da Questão */}
                    <div className="p-4 rounded-2xl bg-purple-50/70 border border-purple-100 text-xs text-slate-700 space-y-1">
                      <div className="flex items-center gap-1.5 font-bold text-purple-900">
                        <Sparkles className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                        <span>Resolução Oficial Comentada:</span>
                      </div>
                      <p className="text-slate-700 leading-relaxed">{q.explanation}</p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Barra de Ações no Rodapé */}
      <section className="p-4 sm:p-6 rounded-3xl bg-slate-900 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-base">Próximo Passo nos seus Estudos</h3>
          <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
            Veja a evolução das suas notas no Perfil ou pratique uma trilha de atividades diversas (quiz, pares, discursivas e flashcards) sobre os tópicos errados.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 w-full sm:w-auto shrink-0">
          {mistakeTopics.length > 0 && (
            <button
              onClick={() => onGenerateFlashcardsForMistakes(mistakeTopics)}
              className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs shadow-xs transition-colors cursor-pointer"
            >
              <Layers className="w-4 h-4 shrink-0" />
              <span>Praticar Erros em Atividades</span>
            </button>
          )}

          <button
            onClick={onNavigateToProfile}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
          >
            <span>Ver Diagnóstico Completo (Módulo 7)</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </button>
        </div>
      </section>

    </div>
  );
};
