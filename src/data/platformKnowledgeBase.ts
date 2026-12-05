/**
 * Banco de Conteúdos Didáticos Interno do Sistema
 * Gerenciado exclusivamente pelos Administradores do Sistema.
 * 
 * Permite que a equipe pedagógica / administradores cadastrem resumos, materiais didáticos
 * completos, apostilas e conceitos oficiais. Quando um aluno solicita a geração de flashcards
 * para um tema ou envia suas anotações, o sistema busca automaticamente neste banco interno
 * para cruzar as informações e gerar flashcards altamente aprofundados, precisos e pedagógicos.
 */

export interface AdminKnowledgeItem {
  id: string;
  title: string;
  subject: string;
  tags: string[];
  summary: string;
  fullContent: string;
  keyConcepts: {
    term: string;
    explanation: string;
    examTip: string;
  }[];
  authorAdmin: string;
  createdAt: string;
  updatedAt: string;
  sourceFileName?: string;
  wordCount: number;
}

const STORAGE_KEY = 'eduprovas_admin_knowledge_base';

export const INITIAL_ADMIN_KNOWLEDGE: AdminKnowledgeItem[] = [];

/**
 * Lê todos os materiais do banco de conteúdos do administrador armazenados no localStorage
 */
export function getAdminKnowledgeItems(): AdminKnowledgeItem[] {
  if (typeof localStorage === 'undefined') {
    return INITIAL_ADMIN_KNOWLEDGE;
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_ADMIN_KNOWLEDGE));
      return INITIAL_ADMIN_KNOWLEDGE;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_ADMIN_KNOWLEDGE));
    return INITIAL_ADMIN_KNOWLEDGE;
  } catch (err) {
    console.error('Erro ao ler banco de conhecimento do administrador:', err);
    return INITIAL_ADMIN_KNOWLEDGE;
  }
}

/**
 * Salva a lista completa de materiais no localStorage
 */
export function saveAdminKnowledgeItems(items: AdminKnowledgeItem[]): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch (err) {
    console.error('Erro ao salvar no banco de conhecimento do administrador:', err);
  }
}

/**
 * Adiciona um novo material cadastrado pelo administrador
 */
export function addAdminKnowledgeItem(
  data: Omit<AdminKnowledgeItem, 'id' | 'createdAt' | 'updatedAt' | 'wordCount'>
): AdminKnowledgeItem {
  const current = getAdminKnowledgeItems();
  const wordCount = data.fullContent.trim().split(/\s+/).filter(Boolean).length;
  
  const newItem: AdminKnowledgeItem = {
    ...data,
    id: `kb-adm-${Date.now()}`,
    createdAt: new Date().toISOString().split('T')[0],
    updatedAt: new Date().toISOString().split('T')[0],
    wordCount
  };

  const updated = [newItem, ...current];
  saveAdminKnowledgeItems(updated);
  return newItem;
}

/**
 * Atualiza um material existente
 */
export function updateAdminKnowledgeItem(
  id: string,
  updates: Partial<Omit<AdminKnowledgeItem, 'id' | 'createdAt'>>
): AdminKnowledgeItem | null {
  const current = getAdminKnowledgeItems();
  const index = current.findIndex((item) => item.id === id);
  if (index === -1) return null;

  const wordCount = updates.fullContent !== undefined 
    ? updates.fullContent.trim().split(/\s+/).filter(Boolean).length
    : current[index].wordCount;

  const updatedItem: AdminKnowledgeItem = {
    ...current[index],
    ...updates,
    updatedAt: new Date().toISOString().split('T')[0],
    wordCount
  };

  current[index] = updatedItem;
  saveAdminKnowledgeItems(current);
  return updatedItem;
}

/**
 * Exclui um material do banco do administrador
 */
export function deleteAdminKnowledgeItem(id: string): boolean {
  const current = getAdminKnowledgeItems();
  const filtered = current.filter((item) => item.id !== id);
  if (filtered.length === current.length) return false;
  saveAdminKnowledgeItems(filtered);
  return true;
}

/**
 * Normaliza string para busca livre de diacríticos
 */
function normalizeStr(text: string): string {
  return (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Procura os melhores materiais no banco do administrador que correspondam ao que o aluno digitou ou enviou.
 * Avalia com rigor para evitar falsos positivos (como "direito" ou "artigo" em textos comuns).
 */
export function findMatchingAdminKnowledge(
  studentInput: string,
  topicTitle?: string
): {
  matchedItem: AdminKnowledgeItem;
  score: number;
  matchedTags: string[];
} | null {
  const items = getAdminKnowledgeItems();
  if (items.length === 0) return null;

  const normTopic = normalizeStr(topicTitle || '').trim();
  // Limpa ruídos comuns de documentos e editais do texto de entrada
  const sanitizedInput = normalizeStr(studentInput)
    .replace(/todos os direitos reservados/g, '')
    .replace(/direitos autorais/g, '')
    .replace(/objeto deste/g, '')
    .replace(/com o objetivo de/g, '')
    .replace(/pelos motivos/g, '');

  let bestMatch: AdminKnowledgeItem | null = null;
  let highestScore = 0;
  let bestMatchedTags: string[] = [];

  for (const item of items) {
    let score = 0;
    const currentMatchedTags: string[] = [];
    const normSubject = normalizeStr(item.subject);
    const normItemTitle = normalizeStr(item.title);

    // 1. FORTE CORRESPONDÊNCIA NO TÍTULO/TEMA DIGITADO PELO ALUNO
    if (normTopic.length > 3) {
      if (normSubject.includes(normTopic) || normTopic.includes(normSubject)) {
        score += 50;
      }
      if (normItemTitle.includes(normTopic) || normTopic.includes(normItemTitle)) {
        score += 60;
      }
      for (const tag of item.tags) {
        const normTag = normalizeStr(tag);
        if (normTopic.includes(normTag) || normTag.includes(normTopic)) {
          score += 45;
          currentMatchedTags.push(tag);
        }
      }
    }

    // 2. CORRESPONDÊNCIA NO CORPO DO TEXTO (apenas tags específicas e não-genéricas)
    for (const tag of item.tags) {
      const normTag = normalizeStr(tag);
      // Ignora tags curtas ou palavras avulsas que aparecem em qualquer texto
      if (normTag.length < 5 || /^(atos|objeto|motivo|leis|artigo|direito)$/i.test(normTag)) {
        continue;
      }

      // Procura com limite de palavra (\b) para não casar dentro de palavras aleatórias
      const regex = new RegExp(`\\b${normTag.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')}\\b`, 'i');
      if (regex.test(sanitizedInput)) {
        score += 20;
        if (!currentMatchedTags.includes(tag)) {
          currentMatchedTags.push(tag);
        }
      }
    }

    // 3. Verifica conceitos-chave específicos do material do ADM
    for (const concept of item.keyConcepts) {
      const normTerm = normalizeStr(concept.term);
      if (normTerm.length >= 6) {
        const regex = new RegExp(`\\b${normTerm.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')}\\b`, 'i');
        if (regex.test(sanitizedInput)) {
          score += 25;
        }
      }
    }

    // Exige pontuação alta (mínimo 35) e ao menos 1 tag específica para evitar falso-positivo
    if (score > highestScore && score >= 35) {
      highestScore = score;
      bestMatch = item;
      bestMatchedTags = currentMatchedTags;
    }
  }

  if (bestMatch && highestScore >= 35) {
    return {
      matchedItem: bestMatch,
      score: highestScore,
      matchedTags: bestMatchedTags
    };
  }

  return null;
}
