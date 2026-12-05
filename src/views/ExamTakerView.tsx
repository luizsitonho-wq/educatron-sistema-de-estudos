import React, { useState, useEffect } from 'react';
import { 
  CheckCircle2, 
  Clock, 
  ChevronLeft, 
  ChevronRight, 
  Bookmark, 
  AlertTriangle, 
  HelpCircle,
  Sparkles,
  BookOpen,
  ArrowRight
} from 'lucide-react';
import { Exam, StudentAnswer, ExamAttempt } from '../types';
import { ThemeToggle } from '../context/ThemeContext';
import { evaluateDiscursiveLocally } from '../services/activityTrailService';

interface ExamTakerViewProps {
  exam: Exam;
  onFinishExam: (attempt: ExamAttempt) => void;
  onCancel: () => void;
}

export const ExamTakerView: React.FC<ExamTakerViewProps> = ({
  exam,
  onFinishExam,
  onCancel
}) => {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, { selectedOption?: string; discursiveText?: string }>>({});
  const [flaggedForReview, setFlaggedForReview] = useState<Record<string, boolean>>({});
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [isTimerRunning, setIsTimerRunning] = useState(true);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [isGradingWithAi, setIsGradingWithAi] = useState(false);
  const [gradingStepMessage, setGradingStepMessage] = useState('Conectando ao Betron para correção pedagógica...');

  // Cronômetro da prova
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isTimerRunning) {
      timer = setInterval(() => {
        setSecondsElapsed((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isTimerRunning]);

  const currentQuestion = exam.questions[currentQuestionIndex];
  const currentAnswer = answers[currentQuestion.id] || {};
  const isFlagged = !!flaggedForReview[currentQuestion.id];

  // Formatação do tempo decorrido mm:ss
  const formatTime = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Selecionar opção de múltipla escolha
  const handleSelectOption = (optionId: string) => {
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: {
        ...prev[currentQuestion.id],
        selectedOption: optionId
      }
    }));
  };

  // Preencher resposta discursiva
  const handleDiscursiveTextChange = (text: string) => {
    setAnswers((prev) => ({
      ...prev,
      [currentQuestion.id]: {
        ...prev[currentQuestion.id],
        discursiveText: text
      }
    }));
  };

  // Alternar marcação de revisão
  const toggleFlag = () => {
    setFlaggedForReview((prev) => ({
      ...prev,
      [currentQuestion.id]: !prev[currentQuestion.id]
    }));
  };

  // Métricas de progresso
  const totalQuestions = exam.questions.length;
  const answeredCount = Object.keys(answers).filter((qid) => {
    const a = answers[qid];
    return a.selectedOption || (a.discursiveText && a.discursiveText.trim().length > 0);
  }).length;
  const pendingCount = totalQuestions - answeredCount;

  // Finalizar e gerar a correção imediata com Gemini IA
  const handleSubmitFinalExam = async () => {
    setShowConfirmModal(false);
    setIsTimerRunning(false);
    setIsGradingWithAi(true);
    setGradingStepMessage('✨ Betron analisando o caderno de respostas e critérios da banca...');

    let aiResult: any = null;

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 60000);

      setGradingStepMessage('✨ Betron avaliando alternativas objetivas e redações dissertativas...');

      const response = await fetch('/api/betron', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'grade-exam',
          examTitle: exam.title,
          category: exam.category,
          questions: exam.questions,
          answers,
          timeSpentSeconds: secondsElapsed
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        aiResult = await response.json();
      }
    } catch (err) {
      console.warn('Correção remota via Gemini IA indisponível ou timeout, ativando motor local:', err);
    }

    const evaluationsMap: Record<string, {
      isCorrect: boolean;
      scorePercentage?: number;
      feedback: string;
      aiDetailedAnalysis?: string;
    }> = {};

    if (aiResult?.evaluations && Array.isArray(aiResult.evaluations)) {
      for (const ev of aiResult.evaluations) {
        if (ev.questionId) {
          evaluationsMap[ev.questionId] = {
            isCorrect: !!ev.isCorrect,
            scorePercentage: typeof ev.scorePercentage === 'number' ? ev.scorePercentage : (ev.isCorrect ? 100 : 0),
            feedback: ev.feedback || '',
            aiDetailedAnalysis: ev.aiDetailedAnalysis || ''
          };
        }
      }
    }

    const evaluatedAnswers: Record<string, StudentAnswer> = {};
    let correctCount = 0;
    let verifiedTotal = 0;

    // Agrupamentos para diagnóstico de padrões (apenas questões com gabarito verificável / discursivas)
    const subjectMap: Record<string, { correct: number; total: number }> = {};
    const topicMap: Record<string, { subject: string; correct: number; total: number }> = {};
    const errorTopics: Record<string, { topic: string; subject: string; count: number }> = {};

    exam.questions.forEach((q) => {
      if (!subjectMap[q.subject]) subjectMap[q.subject] = { correct: 0, total: 0 };
      if (!topicMap[q.topic]) topicMap[q.topic] = { subject: q.subject, correct: 0, total: 0 };

      const userAns = answers[q.id];
      const aiEval = evaluationsMap[q.id];
      const isUnkeyedMcq =
        q.type === 'multiple_choice' && (q.answerVerified === false || !q.correctAnswer);

      let isCorrect = false;
      let feedback = '';
      let scorePercentage = 0;
      let aiDetailedAnalysis = '';

      if (isUnkeyedMcq) {
        feedback =
          'Questão sem gabarito oficial localizado no documento enviado (não contabilizada na nota).';
      } else {
        verifiedTotal += 1;
        subjectMap[q.subject].total += 1;
        topicMap[q.topic].total += 1;

        if (aiEval) {
          isCorrect = aiEval.isCorrect;
          scorePercentage = aiEval.scorePercentage ?? (isCorrect ? 100 : 0);
          feedback = aiEval.feedback;
          aiDetailedAnalysis = aiEval.aiDetailedAnalysis || '';

          if (isCorrect) {
            correctCount++;
            subjectMap[q.subject].correct += 1;
            topicMap[q.topic].correct += 1;
          } else {
            if (!errorTopics[q.topic]) {
              errorTopics[q.topic] = { topic: q.topic, subject: q.subject, count: 0 };
            }
            errorTopics[q.topic].count += 1;
          }
        } else {
          // Fallback local determinístico quando a IA não retornar avaliação
          if (q.type === 'multiple_choice') {
            const selected = userAns?.selectedOption;
            isCorrect = selected === q.correctAnswer;
            scorePercentage = isCorrect ? 100 : 0;
            if (isCorrect) {
              correctCount++;
              subjectMap[q.subject].correct += 1;
              topicMap[q.topic].correct += 1;
              feedback = 'Parabéns! Sua resposta coincide com o gabarito oficial.';
            } else {
              feedback = selected
                ? `Você assinalou (${selected}), mas a alternativa correta é (${q.correctAnswer}).`
                : `Questão não respondida. O gabarito é (${q.correctAnswer}).`;

              if (!errorTopics[q.topic]) {
                errorTopics[q.topic] = { topic: q.topic, subject: q.subject, count: 0 };
              }
              errorTopics[q.topic].count += 1;
            }
            feedback = `${feedback} ${q.explanation}`;
          } else {
            const text = userAns?.discursiveText?.trim() || '';
            if (text.length > 0) {
              const discEval = evaluateDiscursiveLocally({
                question: q.text,
                studentAnswer: text,
                referenceAnswer: q.correctAnswer || q.explanation || '',
                expectedKeywords: q.expectedKeywords || []
              });
              isCorrect = discEval.verdict === 'completa' || discEval.scorePct >= 60;
              scorePercentage = discEval.scorePct;
              if (isCorrect) {
                correctCount++;
                subjectMap[q.subject].correct += 1;
                topicMap[q.topic].correct += 1;
                feedback = discEval.feedback;
              } else {
                feedback = discEval.feedback;
                if (!errorTopics[q.topic]) {
                  errorTopics[q.topic] = { topic: q.topic, subject: q.subject, count: 0 };
                }
                errorTopics[q.topic].count += 1;
              }
            } else {
              feedback = 'Questão discursiva em branco.';
              scorePercentage = 0;
              if (!errorTopics[q.topic]) {
                errorTopics[q.topic] = { topic: q.topic, subject: q.subject, count: 0 };
              }
              errorTopics[q.topic].count += 1;
            }
            feedback = `${feedback} Critério pedagógico: ${q.explanation}`;
          }
        }
      }

      evaluatedAnswers[q.id] = {
        questionId: q.id,
        selectedOption: userAns?.selectedOption,
        discursiveText: userAns?.discursiveText,
        isCorrect,
        scorePercentage,
        feedback,
        aiDetailedAnalysis
      };
    });

    const performanceBySubject = Object.entries(subjectMap)
      .filter(([, data]) => data.total > 0)
      .map(([subject, data]) => ({
        subject,
        correct: data.correct,
        total: data.total,
        percentage: Math.round((data.correct / data.total) * 100)
      }));

    const performanceByTopic = Object.entries(topicMap)
      .filter(([, data]) => data.total > 0)
      .map(([topic, data]) => ({
        topic,
        subject: data.subject,
        correct: data.correct,
        total: data.total,
        percentage: Math.round((data.correct / data.total) * 100)
      }));

    const incorrectTopicClusters = Object.values(errorTopics).map((err) => ({
      topic: err.topic,
      subject: err.subject,
      errorCount: err.count,
      recommendation: `Reforçar conceitos essenciais de ${err.topic} (${err.subject}) com trilha de atividades diversas (quiz, pares, discursivas e flashcards).`
    }));

    const effectiveTotalQuestions = verifiedTotal > 0 ? verifiedTotal : 0;

    const newAttempt: ExamAttempt = {
      id: `att_${Date.now()}`,
      examId: exam.id,
      examTitle: exam.title,
      category: exam.category,
      date: new Date().toISOString(),
      score: correctCount,
      totalQuestions: effectiveTotalQuestions,
      percentage: effectiveTotalQuestions > 0 ? Math.round((correctCount / effectiveTotalQuestions) * 100) : 0,
      timeSpentSeconds: secondsElapsed,
      answers: evaluatedAnswers,
      performanceBySubject,
      performanceByTopic,
      incorrectTopicClusters,
      aiDiagnosis: aiResult ? {
        overallFeedback: aiResult.overallFeedback || 'Simulado avaliado com sucesso com critérios oficiais.',
        strengths: aiResult.strengths || [],
        weaknesses: aiResult.weaknesses || [],
        studyPlanAdvice: aiResult.studyPlanAdvice || ''
      } : undefined
    };

    setIsGradingWithAi(false);
    onFinishExam(newAttempt);
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-16">
      
      {/* Barra Superior de Status da Prova: Título, Cronômetro e Progresso */}
      <div className="sticky top-16 lg:top-20 z-30 bg-white/95 backdrop-blur rounded-2xl border border-slate-200 p-3.5 sm:p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center font-bold text-xs border border-purple-200 shrink-0 tabular-nums">
            {currentQuestionIndex + 1}/{totalQuestions}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-bold text-slate-900 truncate">{exam.title}</h2>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
              <span className="font-semibold text-purple-600">{exam.category}</span>
              {exam.sourceFileName && (
                <span className="text-[10px] px-2 py-0.5 rounded bg-purple-50 text-purple-700 font-semibold border border-purple-100 truncate max-w-[180px] sm:max-w-none">
                  Origem: {exam.sourceFileName} {exam.parsedWithOCR ? '(OCR)' : '(PDF)'}
                </span>
              )}
              <span>•</span>
              <span className="tabular-nums">{answeredCount} de {totalQuestions} respondidas</span>
            </div>

          </div>
        </div>

        {/* Cronômetro, Modo Escuro e Ação de Finalizar */}
        <div className="flex items-center justify-between sm:justify-end gap-2.5">
          <ThemeToggle showLabel={false} />

          <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 font-mono font-bold text-xs">
            <Clock className="w-3.5 h-3.5 text-purple-600" />
            <span>{formatTime(secondsElapsed)}</span>
          </div>

          <button
            onClick={() => setShowConfirmModal(true)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Finalizar e Corrigir</span>
          </button>
        </div>

      </div>

      {/* Grade Rápida de Navegação pelas Questões (Pills Numeradas no Mobile/Tablet) */}
      <div className="lg:hidden bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs flex items-center gap-2 overflow-x-auto">
        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider pl-1 shrink-0">
          Questões:
        </span>
        <div className="flex items-center gap-1.5">
          {exam.questions.map((q, idx) => {
            const ans = answers[q.id];
            const isAnswered = ans && (ans.selectedOption || (ans.discursiveText && ans.discursiveText.trim().length > 0));
            const isCurrent = idx === currentQuestionIndex;
            const flagged = flaggedForReview[q.id];

            return (
              <button
                key={q.id}
                onClick={() => setCurrentQuestionIndex(idx)}
                className={`relative w-8 h-8 rounded-lg font-bold text-xs transition-all flex items-center justify-center shrink-0 ${
                  isCurrent
                    ? 'ring-2 ring-purple-600 bg-purple-600 text-white shadow-xs'
                    : isAnswered
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
                title={`Questão ${idx + 1} (${q.type === 'multiple_choice' ? 'Múltipla Escolha' : 'Discursiva'})`}
              >
                {idx + 1}
                {flagged && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-400 border border-white" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Área Principal da Prova no Computador (Questão + Navegador Lateral Fixo) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Área da Questão Atual */}
      <div className="lg:col-span-8 xl:col-span-9 bg-white rounded-3xl border border-slate-200 p-4 sm:p-8 xl:p-9 shadow-xs space-y-5 sm:space-y-6">
        
        {/* Cabeçalho da Questão: Disciplina, Tópico e Botão de Revisão */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-100 pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 text-xs font-bold border border-purple-100">
              Questão {currentQuestion.number}
            </span>
            <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${
              currentQuestion.type === 'multiple_choice'
                ? 'bg-purple-50 text-purple-700 border-purple-200'
                : 'bg-violet-50 text-violet-700 border-violet-200'
            }`}>
              {currentQuestion.type === 'multiple_choice' ? 'Múltipla Escolha' : 'Discursiva (Resposta Escrita)'}
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium">
              {currentQuestion.subject}
            </span>
          </div>


          <button
            onClick={toggleFlag}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
              isFlagged
                ? 'bg-amber-100 text-amber-800 border border-amber-300'
                : 'text-slate-500 hover:bg-slate-100 border border-transparent'
            }`}
          >
            <Bookmark className={`w-3.5 h-3.5 ${isFlagged ? 'fill-amber-600 text-amber-600' : ''}`} />
            <span>{isFlagged ? 'Marcada para Revisar' : 'Marcar p/ Revisão'}</span>
          </button>
        </div>

        {/* Texto do Enunciado */}
        <div className="prose max-w-none text-slate-800 text-sm sm:text-base leading-relaxed font-normal">
          {currentQuestion.text}
        </div>

        {/* Resolução para MÚLTIPLA ESCOLHA */}
        {currentQuestion.type === 'multiple_choice' && currentQuestion.options && (
          <div className="space-y-3 pt-2">
            <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Selecione uma alternativa:
            </label>

            <div className="space-y-2.5">
              {currentQuestion.options.map((option) => {
                const isSelected = currentAnswer.selectedOption === option.id;

                return (
                  <button
                    key={option.id}
                    onClick={() => handleSelectOption(option.id)}
                    className={`w-full text-left p-4 rounded-2xl border transition-all flex items-start gap-3.5 ${
                      isSelected
                        ? 'border-purple-600 bg-purple-50/70 shadow-xs ring-1 ring-purple-500'
                        : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50/70 bg-white'
                    }`}
                  >
                    <span className={`w-8 h-8 rounded-xl font-bold text-xs flex items-center justify-center shrink-0 transition-colors ${
                      isSelected
                        ? 'bg-purple-600 text-white shadow-xs'
                        : 'bg-slate-100 text-slate-700'
                    }`}>
                      {option.id}
                    </span>

                    <span className={`text-xs sm:text-sm pt-1 leading-relaxed ${
                      isSelected ? 'font-semibold text-slate-900' : 'text-slate-700'
                    }`}>
                      {option.text}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Resolução para DISCURSIVA CURTA */}
        {currentQuestion.type === 'discursive' && (
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                <span>Sua Resposta Escrita:</span>
                <span className="text-[10px] text-purple-700 bg-purple-50 px-2 py-0.5 rounded font-semibold">
                  Questão Discursiva Curta
                </span>
              </label>

              <span className="text-[11px] text-slate-400 font-mono">
                {currentAnswer.discursiveText?.length || 0} caracteres
              </span>
            </div>

            <textarea
              value={currentAnswer.discursiveText || ''}
              onChange={(e) => handleDiscursiveTextChange(e.target.value)}
              placeholder="Digite aqui sua resposta objetiva, mencionando termos conceituais e justificativa completa..."
              rows={5}
              className="w-full p-4 rounded-2xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-purple-500 text-xs sm:text-sm text-slate-800 leading-relaxed placeholder:text-slate-400"
            />

            <p className="text-[11px] text-slate-500 italic">
              💡 Dica pedagógica: Redija de forma concisa apontando causas, consequências ou definições formais que atendam ao padrão de resposta da banca examinadora.
            </p>
          </div>
        )}

        {/* Rodapé com Navegação Anterior / Próxima */}
        <div className="flex items-center justify-between border-t border-slate-100 pt-6">
          <button
            onClick={() => setCurrentQuestionIndex((prev) => Math.max(0, prev - 1))}
            disabled={currentQuestionIndex === 0}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-semibold text-xs disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Questão Anterior</span>
          </button>

          <div className="text-xs text-slate-400 hidden sm:block">
            Questão {currentQuestionIndex + 1} de {totalQuestions}
          </div>

          {currentQuestionIndex < totalQuestions - 1 ? (
            <button
              onClick={() => setCurrentQuestionIndex((prev) => Math.min(totalQuestions - 1, prev + 1))}
              className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs transition-colors shadow-xs"
            >
              <span>Próxima Questão</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={() => setShowConfirmModal(true)}
              className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs transition-colors shadow-xs cursor-pointer"
            >
              <span>Finalizar Prova</span>
              <CheckCircle2 className="w-4 h-4" />
            </button>
          )}
        </div>

      </div>

      {/* Painel Lateral Fixo de Navegação pelas Questões (Desktop lg+) */}
      <aside className="hidden lg:block lg:col-span-4 xl:col-span-3 lg:sticky lg:top-36 bg-white rounded-3xl border border-slate-200 p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
            Navegador de Questões
          </h3>
          <span className="text-[11px] font-mono font-bold text-purple-600 tabular-nums">
            {answeredCount}/{totalQuestions}
          </span>
        </div>

        <div className="grid grid-cols-5 gap-2 max-h-64 overflow-y-auto pr-0.5">
          {exam.questions.map((q, idx) => {
            const ans = answers[q.id];
            const isAnswered =
              ans && (ans.selectedOption || (ans.discursiveText && ans.discursiveText.trim().length > 0));
            const isCurrent = idx === currentQuestionIndex;
            const flagged = flaggedForReview[q.id];

            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentQuestionIndex(idx)}
                className={`relative h-9 rounded-xl font-bold text-xs transition-all flex items-center justify-center cursor-pointer tabular-nums ${
                  isCurrent
                    ? 'ring-2 ring-purple-600 bg-purple-600 text-white shadow-xs'
                    : isAnswered
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200 hover:bg-emerald-200/80'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
                title={`Questão ${idx + 1} (${q.type === 'multiple_choice' ? 'Múltipla Escolha' : 'Discursiva'})`}
              >
                {idx + 1}
                {flagged && (
                  <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-amber-400 border border-white" />
                )}
              </button>
            );
          })}
        </div>

        <div className="space-y-1.5 pt-3 border-t border-slate-100 text-[11px]">
          <div className="flex items-center justify-between text-slate-600">
            <span>Respondidas</span>
            <strong className="text-emerald-700 tabular-nums">{answeredCount}</strong>
          </div>
          <div className="flex items-center justify-between text-slate-600">
            <span>Em branco</span>
            <strong className="text-slate-800 tabular-nums">{pendingCount}</strong>
          </div>
          <div className="flex items-center justify-between text-slate-600">
            <span>Marcadas p/ revisão</span>
            <strong className="text-amber-700 tabular-nums">
              {Object.values(flaggedForReview).filter(Boolean).length}
            </strong>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowConfirmModal(true)}
          className="w-full flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>Finalizar e Corrigir</span>
        </button>
      </aside>
      </div>

      {/* Modal de Confirmação de Finalização */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-5">
            <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center border border-purple-100">
              <CheckCircle2 className="w-6 h-6" />
            </div>

            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-purple-50 text-purple-700 text-[11px] font-bold border border-purple-100 mb-1.5">
                <Sparkles className="w-3 h-3 text-purple-600" />
                <span>MÓDULO 04 · CORREÇÃO INTEGRADA</span>
              </div>
              <h3 className="text-lg font-bold text-slate-900">Finalizar e Corrigir Prova?</h3>
              <p className="text-xs text-slate-500 mt-1">
                O sistema analisará suas escolhas nas questões de múltipla escolha e avaliará suas respostas dissertativas com critérios de banca oficial, gerando gabarito comentado dentro do Módulo 4.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-600">Total de questões:</span>
                <span className="font-bold text-slate-900">{totalQuestions}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Questões respondidas:</span>
                <span className="font-bold text-emerald-600">{answeredCount}</span>
              </div>
              {pendingCount > 0 && (
                <div className="flex justify-between text-amber-600">
                  <span className="flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" /> Questões em branco:
                  </span>
                  <span className="font-bold">{pendingCount}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-600">Tempo decorrido:</span>
                <span className="font-mono font-bold text-slate-900">{formatTime(secondsElapsed)}</span>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={() => setShowConfirmModal(false)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-semibold text-xs hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Continuar Respondendo
              </button>
              <button
                onClick={() => {
                  setShowConfirmModal(false);
                  handleSubmitFinalExam();
                }}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs shadow-md shadow-purple-200 transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Corrigir Agora</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Overlay de Carregamento da Correção */}
      {isGradingWithAi && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl text-center space-y-5 animate-in fade-in zoom-in-95 border border-purple-100">
            <div className="w-16 h-16 rounded-2xl bg-purple-50 border border-purple-200 text-purple-600 flex items-center justify-center mx-auto shadow-sm">
              <Sparkles className="w-8 h-8 animate-spin text-purple-600" style={{ animationDuration: '3s' }} />
            </div>

            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 text-purple-700 text-xs font-bold border border-purple-200">
                <Sparkles className="w-3.5 h-3.5" />
                <span>CORREÇÃO INTEGRADA · MÓDULO 04</span>
              </span>
              <h3 className="text-lg font-extrabold text-slate-900">
                Avaliando suas Respostas...
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {gradingStepMessage}
              </p>
            </div>

            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
              <div className="bg-gradient-to-r from-purple-500 via-violet-500 to-purple-600 h-full w-full animate-pulse rounded-full" />
            </div>

            <p className="text-[11px] text-slate-400">
              Analisando alternativas objetivas, fundamentação dissertativa e critérios de banca.
            </p>
          </div>
        </div>
      )}

    </div>
  );
};
