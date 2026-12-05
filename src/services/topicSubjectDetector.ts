/**
 * Utilitário compartilhado (client + server) para higienização de materiais do Betron/PDF,
 * detecção automática de disciplina/assunto e corte seguro sem truncar palavras ou frases no meio.
 */

export const AUTO_DETECT_SUBJECT_VALUE = 'AUTO';

export const AVAILABLE_DISCIPLINES: string[] = [
  'Matemática',
  'Física',
  'Química',
  'Biologia',
  'História',
  'Geografia',
  'Língua Portuguesa',
  'Literatura',
  'Redação ENEM',
  'Filosofia',
  'Sociologia',
  'Direito Constitucional',
  'Direito Administrativo',
  'Desenvolvimento de Sistemas',
  'Inglês'
];

export function normalizeLookupText(text: string): string {
  return (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\w\s/+.-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Corta texto respeitando fronteira de frase completa (ponto final) ou palavra inteira,
 * evitando frases partidas no meio ("...") em cartões e alternativas.
 */
export function cleanSentenceBoundary(text: string, maxLen: number): string {
  const normalized = (text || '').replace(/\s+/g, ' ').trim();
  if (!normalized || normalized.length <= maxLen) return normalized;

  const slice = normalized.slice(0, maxLen);
  const lastSentenceEnd = Math.max(
    slice.lastIndexOf('. '),
    slice.lastIndexOf('! '),
    slice.lastIndexOf('? ')
  );
  if (lastSentenceEnd >= Math.floor(maxLen * 0.45)) {
    return slice.slice(0, lastSentenceEnd + 1).trim();
  }

  const lastCommaOrSemi = Math.max(slice.lastIndexOf('; '), slice.lastIndexOf(', '));
  if (lastCommaOrSemi >= Math.floor(maxLen * 0.6)) {
    return slice.slice(0, lastCommaOrSemi).trim();
  }

  const lastSpace = slice.lastIndexOf(' ');
  if (lastSpace > 12) {
    return slice.slice(0, lastSpace).replace(/[,;:\-]+$/, '').trim();
  }

  return slice.trim();
}

/**
 * Remove cabeçalhos institucionais, dicas automáticas do PDF do Betron, rodapés e ruídos
 * que antes viravam cards quebrados quando o aluno importava anotações do Betron.
 */
export function sanitizeEducationalMaterial(rawText: string): string {
  if (!rawText) return '';

  const boilerplateLinePatterns: RegExp[] = [
    /^ceti governador alberto tavares silva$/i,
    /^educatron\s*[•\-–]/i,
    /^dica do betron para importa[çc][ãa]o/i,
    /^este pdf foi gerado pelo betron/i,
    /^conte[úu]do estruturado\s*&\s*pontos chave:?$/i,
    /^data:\s*\d{2}\/\d{2}\/\d{4}.*fonte:/i,
    /^s[íi]ntese organizada:\s*o material aborda conceitos centrais/i,
    /^material principal do aluno\s*\(/i,
    /^complemento oficial do banco adm:?/i,
    /^todos os direitos reservados/i,
    /^p[áa]gina\s+\d+(\s+de\s+\d+)?$/i,
    /^anota[çc][õo]es (oficiais|essenciais|de estudo)\s*[:\-–]?$/i,
    /^documento oficial gerado pelo betron/i
  ];

  const lines = rawText
    .replace(/\r\n/g, '\n')
    .replace(/http[s]?:\/\/\S+/gi, '')
    .split('\n');

  const cleanedLines: string[] = [];
  for (const rawLine of lines) {
    let line = rawLine.trim();
    if (!line) continue;

    // Remove rodapé inline gerado no PDF
    line = line
      .replace(/EducaTron\s*•\s*CETI Gov\. Alberto Tavares Silva\s*—\s*Documento Oficial gerado pelo Betron\s*•\s*Página \d+ de \d+/gi, '')
      .replace(/EducaTron\s*•\s*Sistema de Estudos\s*—\s*Anotações Sintetizadas pelo Assistente Betron/gi, '')
      .trim();

    if (!line) continue;
    if (boilerplateLinePatterns.some((re) => re.test(line))) continue;
    if (/^copyright\s*©?\s*\d{4}/i.test(line)) continue;

    cleanedLines.push(line);
  }

  return cleanedLines.join('\n').trim();
}

interface DisciplineRule {
  subject: string;
  exactSubjectAliases: string[];
  strongTopics: string[];
  generalKeywords: string[];
}

const DISCIPLINE_RULES: DisciplineRule[] = [
  {
    subject: 'História',
    exactSubjectAliases: ['historia', 'historia do brasil', 'historia geral', 'humanas'],
    strongTopics: [
      'segunda guerra mundial', 'segunda guerra', 'primeira guerra mundial', 'primeira guerra',
      'guerra fria', 'era vargas', 'estado novo', 'revolucao de 1930', 'revolucao francesa',
      'revolucao industrial', 'revolucao russa', 'ditadura militar', 'regime militar',
      'brasil colonia', 'pacto colonial', 'capitanias hereditarias', 'ciclo do acucar', 'ciclo do ouro',
      'quilombo dos palmares', 'brasil imperio', 'primeiro reinado', 'segundo reinado', 'lei de terras',
      'guerra do paraguai', 'lei aurea', 'proclamacao da republica', 'republica velha', 'republica da espada',
      'tenentismo', 'golpe de 1964', 'ai-5', 'ai5', 'milagre economico', 'leis organicas',
      'tratado de versalhes', 'entreguerras', 'new deal', 'crise de 1929',
      'idade media', 'feudalismo', 'iluminismo', 'renascimento', 'escravidao no brasil',
      'abolição', 'abolicao', 'inconfidencia mineira', 'nazismo', 'fascismo',
      'holocausto', 'antiguidade classica', 'grecia antiga', 'roma antiga', 'mesopotamia',
      'plano cohen', 'getulio vargas', 'dom pedro', 'expansionismo maritimo', 'mercantilismo'
    ],
    generalKeywords: [
      'guerra', 'revolucao', 'vargas', 'clt', 'imperio', 'monarquia', 'colonia', 'seculo',
      'feudal', 'ditadura', 'redemocratizacao', 'diretas ja', 'tratado', 'aliados', 'eixo',
      'imperador', 'oligarquia', 'cafe com leite', 'antigo regime', 'bastilha', 'napoleao',
      'engenho', 'sesmarias', 'derrama', 'constitucionalista', 'regencial'
    ]
  },
  {
    subject: 'Geografia',
    exactSubjectAliases: ['geografia', 'geopolitica', 'geografia fisica', 'geografia humana'],
    strongTopics: [
      'biomas brasileiros', 'biomas do brasil', 'aquecimento global', 'efeito estufa',
      'el nino', 'la nina', 'ilha de calor', 'chuva acida', 'inversao termica',
      'placas tectonicas', 'bacias hidrograficas', 'aquifero guarani', 'fusos horarios', 'cartografia',
      'escala cartografica', 'curvas de nivel', 'projecoes cartograficas', 'relevo brasileiro',
      'planaltos e planicies', 'depressao periferica', 'transicao demografica', 'exodo rural', 'urbanizacao brasileira',
      'globalizacao', 'blocos economicos', 'reforma agraria', 'matriz energetica', 'fontes de energia',
      'energia eolica', 'energia solar', 'vocoroca', 'assoreamento',
      'cerrado', 'caatinga', 'floresta amazonica', 'mata atlantica', 'pampa', 'pantanal'
    ],
    generalKeywords: [
      'clima', 'relevo', 'bioma', 'hidrografia', 'migracao', 'populacao', 'demografia',
      'urbanizacao', 'agropecuaria', 'tectonismo', 'erosao', 'intemperismo', 'solo',
      'latitude', 'longitude', 'geopolitica', 'industrializacao', 'desmatamento', 'desertificacao',
      'escala', 'curva de nivel', 'planalto', 'planicie'
    ]
  },
  {
    subject: 'Física',
    exactSubjectAliases: ['fisica', 'ciencias da natureza'],
    strongTopics: [
      'termodinamica', 'ciclo de carnot', 'leis de newton', 'cinematica', 'movimento uniforme',
      'mruv', 'mcu', 'queda livre', 'lancamento obliquo', 'calorimetria', 'calor sensivel',
      'calor latente', 'eletrodinamica', 'lei de ohm', 'circuitos eletricos', 'potencia eletrica',
      'eletrostatica', 'lei de coulomb', 'eletromagnetismo', 'inducao eletromagnetica',
      'optica geometrica', 'espelhos esfericos', 'lentes esfericas', 'refracao da luz',
      'ondulatoria', 'efeito doppler', 'acustica', 'hidrostatica', 'principio de pascal',
      'empuxo', 'energia mecanica', 'energia cinetica', 'quantidade de movimento', 'gravitacao universal'
    ],
    generalKeywords: [
      'newton', 'velocidade', 'aceleracao', 'forca', 'atrito', 'inercia', 'joule', 'watt',
      'kelvin', 'calor', 'entropia', 'corrente eletrica', 'resistor', 'tensao', 'voltagem',
      'amperagem', 'kwh', 'frequencia', 'comprimento de onda', 'espelho', 'lente', 'pressao', 'empuxo'
    ]
  },
  {
    subject: 'Química',
    exactSubjectAliases: ['quimica', 'quimica geral', 'quimica organica', 'fisico quimica'],
    strongTopics: [
      'eletroquimica', 'pilha de daniell', 'eletrolise', 'oxirreducao', 'estequiometria',
      'ligacoes quimicas', 'ligacao ionica', 'ligacao covalente', 'forças intermoleculares',
      'forcas intermoleculares', 'quimica organica', 'funcoes organicas', 'isomeria',
      'hidrocarbonetos', 'tabela periodica', 'propriedades periodicas', 'funcoes inorganicas',
      'acidos e bases', 'acidos de arrhenius', 'bases de arrhenius', 'sais e oxidos',
      'equilibrio quimico', 'constante de equilibrio', 'deslocamento de equilibrio', 'principio de le chatelier', 'le chatelier',
      'hidrolise salina', 'efeito tampao', 'termoquimica', 'lei de hess', 'entalpia',
      'cinetica quimica', 'solucoes quimicas', 'concentracao molar', 'radioatividade', 'polimeros', 'saponificacao'
    ],
    generalKeywords: [
      'molecula', 'atomo', 'nox', 'anodo', 'catodo', 'ponte salina', 'mol', 'avogadro',
      'ph', 'acido', 'base', 'sal', 'oxido', 'carbono', 'alcool', 'cetona', 'ester', 'acido carboxilico',
      'isomero', 'catalisador', 'exotermica', 'endotermica', 'titulacao', 'solubilidade', 'eletrons', 'kc', 'kp'
    ]
  },
  {
    subject: 'Biologia',
    exactSubjectAliases: ['biologia', 'ciencias biologicas'],
    strongTopics: [
      'citologia', 'organelas celulares', 'membrana plasmatica', 'transporte celular',
      'respiracao celular', 'fotossintese', 'fermentacao', 'divisao celular', 'mitose e meiose',
      'genetica', 'leis de mendel', 'primeira lei de mendel', 'segunda lei de mendel',
      'heredograma', 'sistema abo', 'biotecnologia', 'engenharia genetica', 'crispr',
      'ecologia', 'cadeia alimentar', 'ciclos biogeoquimicos', 'ciclo do nitrogenio',
      'ciclo do carbono', 'eutrofizacao', 'relacoes ecologicas', 'teoria da evolucao',
      'selecao natural', 'lamarck e darwin', 'fisiologia humana', 'sistema imunologico',
      'vacinas e soros', 'botanica', 'zoologia', 'parasitologia', 'sintese proteica'
    ],
    generalKeywords: [
      'celula', 'mitocondria', 'cloroplasto', 'ribossomo', 'lisossomo', 'dna', 'rna',
      'cromossomo', 'alelo', 'genotipo', 'fenotipo', 'homozigoto', 'heterozigoto',
      'ecossistema', 'trofico', 'mutualismo', 'bacterias', 'virus', 'anticorpo', 'antigeno',
      'enzima', 'proteina', 'eucarionte', 'procarionte', 'atp', 'meiose', 'mitose'
    ]
  },
  {
    subject: 'Matemática',
    exactSubjectAliases: ['matematica', 'algebra', 'geometria', 'aritmetica'],
    strongTopics: [
      'funcao afim', 'funcao do 1 grau', 'funcao quadratica', 'funcao do 2 grau',
      'equacao do 2 grau', 'bhaskara', 'funcao exponencial', 'logaritmo', 'funcao logaritmica',
      'analise combinatoria', 'permutacao', 'arranjo e combinacao', 'probabilidade',
      'probabilidade condicional', 'porcentagem', 'juros simples', 'juros compostos',
      'geometria plana', 'geometria espacial', 'teorema de pitagoras', 'trigonometria',
      'seno cosseno tangente', 'progressao aritmetica', 'progressao geometrica',
      'estatistica', 'estatistica descritiva', 'media moda e mediana', 'media ponderada', 'desvio padrao', 'variancia',
      'matrizes', 'matrizes e determinantes', 'regra de sarrus', 'sistemas lineares',
      'regra de tres', 'razao e proporcao', 'area e volume'
    ],
    generalKeywords: [
      'equacao', 'funcao', 'vertice', 'parabola', 'discriminante', 'delta', 'coeficiente',
      'fatorial', 'combinacao', 'arranjo', 'prisma', 'cilindro', 'cone', 'esfera', 'piramide',
      'triangulo', 'circunferencia', 'hipotenusa', 'cateto', 'radiano', 'fator multiplicativo',
      'mediana', 'variancia', 'matriz', 'determinante'
    ]
  },
  {
    subject: 'Língua Portuguesa',
    exactSubjectAliases: ['lingua portuguesa', 'portugues', 'gramatica', 'linguagens'],
    strongTopics: [
      'crase', 'regencia verbal', 'regencia nominal', 'concordancia verbal', 'concordancia nominal',
      'figuras de linguagem', 'funcoes da linguagem', 'funcao referencial', 'funcao metalinguistica',
      'funcao conativa', 'funcao fatica', 'interpretacao de texto', 'variacao linguistica',
      'coesao e coerencia', 'classes gramaticais', 'analise sintatica', 'oracoes subordinadas',
      'oracoes coordenadas', 'pontuacao', 'uso da virgula', 'colocacao pronominal', 'ortografia',
      'semantica', 'polissemia', 'ambiguidade', 'generos textuais', 'sujeito indeterminado', 'voz passiva'
    ],
    generalKeywords: [
      'crase', 'preposicao', 'verbo', 'substantivo', 'adjetivo', 'pronome', 'adverbio',
      'sujeito', 'predicado', 'objeto direto', 'objeto indireto', 'metafora', 'metonimia',
      'antitese', 'ironia', 'pleonasmo', 'prosopopeia', 'hiperbole', 'eufemismo',
      'norma culta', 'regencia', 'concordancia', 'sintaxe', 'metalinguistica'
    ]
  },
  {
    subject: 'Literatura',
    exactSubjectAliases: ['literatura', 'literatura brasileira', 'literatura portuguesa'],
    strongTopics: [
      'quinhentismo', 'barroco brasileiro', 'gregorio de matos', 'arcadismo', 'romantismo brasileiro',
      'realismo brasileiro', 'machado de assis', 'naturalismo', 'parnasianismo', 'simbolismo',
      'pre modernismo', 'modernismo brasileiro', 'semana de arte moderna', 'semana de 1922',
      'clarice lispector', 'carlos drummond', 'guimaraes rosa', 'trovadorismo', 'escolas literarias'
    ],
    generalKeywords: [
      'romance', 'poesia', 'prosa', 'eu lirico', 'vanguarda', 'antropofagia', 'modernismo',
      'realismo', 'romantismo', 'barroco', 'arcadismo', 'indianismo', 'geracao de 30'
    ]
  },
  {
    subject: 'Redação ENEM',
    exactSubjectAliases: ['redacao', 'redacao enem', 'dissertacao argumentativa'],
    strongTopics: [
      'redacao enem', 'competencias do enem', 'proposta de intervencao', 'competencia 5',
      'competencia 1', 'competencia 2', 'competencia 3', 'competencia 4', 'repertorio sociocultural',
      'projeto de texto', 'tese argumentativa', 'conectivos interparagrafos', 'texto dissertativo'
    ],
    generalKeywords: [
      'dissertacao', 'tese', 'argumentacao', 'intervencao', 'repertorio', 'operadores argumentativos',
      'agente acao meio', 'detalhamento', 'direitos humanos', 'desenvolvimento 1'
    ]
  },
  {
    subject: 'Filosofia',
    exactSubjectAliases: ['filosofia', 'filosofia e etica'],
    strongTopics: [
      'filosofia antiga', 'socrates platao aristoteles', 'mito da caverna', 'maieutica',
      'contratualismo', 'hobbes locke rousseau', 'etica kantiana', 'imperativo categorico',
      'racionalismo e empirismo', 'descartes', 'john locke', 'david hume', 'escola de frankfurt',
      'industria cultural', 'adorno e horkheimer', 'existencialismo', 'sartre', 'nietzsche',
      'banalidade do mal', 'hannah arendt', 'bioetica', 'foucault'
    ],
    generalKeywords: [
      'epistemologia', 'etica', 'moral', 'metafisica', 'empirismo', 'racionalismo',
      'contrato social', 'estado de natureza', 'dialetica', 'sofistas', 'polis', 'virtude'
    ]
  },
  {
    subject: 'Sociologia',
    exactSubjectAliases: ['sociologia', 'ciencias sociais'],
    strongTopics: [
      'emile durkheim', 'fato social', 'max weber', 'acao social', 'karl marx', 'mais valia',
      'luta de classes', 'estratificacao social', 'movimentos sociais', 'cidadania e direitos',
      'cultura e diversidade', 'etnocentrismo', 'relativismo cultural', 'zygmunt bauman',
      'modernidade liquida', 'desigualdade social', 'mundo do trabalho', 'fordismo e toyotismo'
    ],
    generalKeywords: [
      'sociologia', 'sociedade', 'cultura', 'ideologia', 'alienacao', 'anomia', 'coercitividade',
      'burocracia', 'patrimonialismo', 'cidadania', 'movimento social', 'preconceito', 'identidade'
    ]
  },
  {
    subject: 'Direito Constitucional',
    exactSubjectAliases: ['direito constitucional', 'constituicao'],
    strongTopics: [
      'direitos fundamentais', 'artigo 5 da constituicao', 'remedios constitucionais',
      'habeas corpus', 'mandado de seguranca', 'habeas data', 'acao popular',
      'mandado de injuncao', 'clausulas petreas', 'clausula petrea', 'separacao dos poderes', 'poder constituinte',
      'inviolabilidade do domicilio'
    ],
    generalKeywords: [
      'constituicao federal', 'cf/88', 'nacionalidade', 'direitos politicos', 'controle de constitucionalidade',
      'stf', 'principio da legalidade', 'clausulas petreas'
    ]
  },
  {
    subject: 'Direito Administrativo',
    exactSubjectAliases: ['direito administrativo', 'administracao publica'],
    strongTopics: [
      'principios limpe', 'atos administrativos', 'anulacao e revogacao', 'teoria dos motivos determinantes',
      'poderes administrativos', 'poder de policia', 'poder hierarquico', 'poder disciplinar',
      'licitacoes', 'lei 14133', 'pregao eletronico', 'dispensa de licitacao', 'inexigibilidade',
      'improbidade administrativa', 'responsabilidade civil do estado', 'risco administrativo', 'responsabilidade objetiva'
    ],
    generalKeywords: [
      'limpe', 'impessoalidade', 'moralidade', 'publicidade', 'eficiencia', 'autoexecutoriedade',
      'autotutela', 'ex tunc', 'ex nunc', 'administracao publica', 'licitacao'
    ]
  },
  {
    subject: 'Desenvolvimento de Sistemas',
    exactSubjectAliases: [
      'desenvolvimento de sistemas', 'tecnologia', 'programacao', 'informatica',
      'tecnologia e programacao', 'banco de dados', 'redes de computadores'
    ],
    strongTopics: [
      'estruturas de dados', 'pilha e fila', 'lifo e fifo', 'algoritmos', 'logica de programacao',
      'banco de dados', 'consultas sql', 'modelagem relacional', 'chave primaria', 'chave estrangeira',
      'sql injection', 'apis rest', 'metodos http', 'html css javascript', 'react e typescript',
      'seguranca da informacao', 'redes de computadores', 'protocolo tcp ip', 'git e github'
    ],
    generalKeywords: [
      'sql', 'select', 'join', 'json', 'http', 'api', 'rest', 'array', 'objeto', 'variavel',
      'funcao recursiva', 'algoritmo', 'backend', 'frontend', 'localstorage', 'indexeddb', 'crud'
    ]
  },
  {
    subject: 'Inglês',
    exactSubjectAliases: ['ingles', 'lingua inglesa', 'english'],
    strongTopics: [
      'falsos cognatos', 'false friends', 'reading comprehension', 'tempos verbais em ingles',
      'simple past', 'present perfect', 'modal verbs', 'linking words', 'passive voice'
    ],
    generalKeywords: [
      'english', 'cognatos', 'verb', 'tense', 'pronoun', 'preposition', 'vocabulary'
    ]
  },
  {
    subject: 'Enfermagem',
    exactSubjectAliases: ['enfermagem', 'tecnico em enfermagem', 'saude coletiva', 'fundamentos de enfermagem'],
    strongTopics: [
      'sinais vitais', 'pressao arterial', 'frequencia cardiaca', 'biosseguranca', 'lavagem das maos',
      'administracao de medicamentos', 'calculo de gotejamento', 'vias de administracao', 'assepsia e antissepsia',
      'feridas e curativos', 'primeiros socorros', 'suporte basico de vida', 'saude da mulher', 'imunizacao'
    ],
    generalKeywords: [
      'enfermeiro', 'paciente', 'prontuario', 'ssvv', 'esterilizacao', 'autoclave', 'epi', 'sus',
      'via intramuscular', 'via intravenosa', 'via subcutanea', 'anamnese', 'triagem'
    ]
  },
  {
    subject: 'Administração',
    exactSubjectAliases: ['administracao', 'gestao empresarial', 'administracao de empresas', 'gestao'],
    strongTopics: [
      'ciclo pdca', 'analise swot', 'planejamento estrategico', 'gestao de pessoas', 'marketing mix',
      'fluxo de caixa', 'capital de giro', 'logistica empresarial', 'cultura organizacional', 'lideranca e motivacao'
    ],
    generalKeywords: [
      'pdca', 'swot', 'kpi', 'organograma', 'departamentalizacao', 'estoque', 'fornecedor', 'stakeholder', 'roi'
    ]
  },
  {
    subject: 'Contabilidade',
    exactSubjectAliases: ['contabilidade', 'ciencias contabeis', 'contabilidade geral'],
    strongTopics: [
      'balanco patrimonial', 'demonstracao do resultado do exercicio', 'ativo e passivo', 'patrimonio liquido',
      'partidas dobradas', 'regime de competencia', 'regime de caixa', 'depreciacao acumulada', 'conciliacao bancaria'
    ],
    generalKeywords: [
      'debito', 'credito', 'ativo circulante', 'passivo exigivel', 'dre', 'balancete', 'lancamento contabil'
    ]
  },
  {
    subject: 'Logística',
    exactSubjectAliases: ['logistica', 'cadeia de suprimentos', 'supply chain'],
    strongTopics: [
      'gestao de estoques', 'curva abc', 'just in time', 'modais de transporte', 'cross docking',
      'armazenagem e movimentacao', 'logistica reversa', 'inventariado e wms'
    ],
    generalKeywords: [
      'estoque', 'almoxarifado', 'frete', 'picking', 'packing', 'fifo', 'peps', 'ueps', 'expedicao'
    ]
  },
  {
    subject: 'Agropecuária',
    exactSubjectAliases: ['agropecuaria', 'agronomia', 'zootecnia', 'agricultura'],
    strongTopics: [
      'manejo do solo', 'adubacao e calagem', 'rotacao de culturas', 'controle biologico de pragas',
      'nutricao animal', 'bovinocultura', 'irrigacao e drenagem', 'plantio direto'
    ],
    generalKeywords: [
      'solo', 'npk', 'ph do solo', 'forragem', 'pastagem', 'silagem', 'fitossanitario', 'cultivar'
    ]
  },
  {
    subject: 'Segurança do Trabalho',
    exactSubjectAliases: ['seguranca do trabalho', 'prevencao de acidentes', 'saude ocupacional'],
    strongTopics: [
      'normas regulamentadoras', 'equipamento de protecao individual', 'mapa de riscos', 'cipa',
      'analise preliminar de risco', 'ergonomia nr 17', 'pcmso', 'pgr e ppra'
    ],
    generalKeywords: [
      'epi', 'epc', 'nr', 'insalubridade', 'periculosidade', 'cat', 'ergonomia', 'risco ambiental'
    ]
  }
];

function escapeRegex(value: string): string {
  return value.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');
}

function matchKeywordInNormalized(haystack: string, keyword: string): boolean {
  if (!haystack || !keyword) return false;
  if (keyword.includes(' ')) {
    return haystack.includes(keyword);
  }
  const re = new RegExp(`\\b${escapeRegex(keyword)}\\b`, 'i');
  return re.test(haystack);
}

export interface TopicDetectionResult {
  cleanTopic: string;
  detectedSubject: string;
  resolvedSubject: string;
  matchedKeywords: string[];
  confidence: number;
  wasAutoDetected: boolean;
}

export function detectTopicAndSubject(params: {
  topic?: string;
  manualSubject?: string;
  materialText?: string;
}): TopicDetectionResult {
  const rawTopic = (params.topic || '').trim();
  const rawManual = (params.manualSubject || '').trim();
  const cleanMaterial = sanitizeEducationalMaterial(params.materialText || '');

  const normTopic = normalizeLookupText(rawTopic);
  const normManual = normalizeLookupText(rawManual);
  const normMaterial = normalizeLookupText(cleanMaterial.slice(0, 12000));

  const isManualAuto =
    !rawManual ||
    rawManual === AUTO_DETECT_SUBJECT_VALUE ||
    normManual.startsWith('detectar automaticamente') ||
    normManual === 'automatico' ||
    normManual === 'auto';

  const scores: Record<string, { score: number; matches: string[] }> = {};
  for (const rule of DISCIPLINE_RULES) {
    scores[rule.subject] = { score: 0, matches: [] };

    for (const alias of rule.exactSubjectAliases) {
      if (normTopic && matchKeywordInNormalized(normTopic, alias)) {
        scores[rule.subject].score += 45;
        scores[rule.subject].matches.push(alias);
      }
      if (!isManualAuto && normManual && matchKeywordInNormalized(normManual, alias)) {
        scores[rule.subject].score += 12;
      }
      if (normMaterial && matchKeywordInNormalized(normMaterial, alias)) {
        scores[rule.subject].score += 15;
      }
    }

    for (const st of rule.strongTopics) {
      if (normTopic && matchKeywordInNormalized(normTopic, st)) {
        scores[rule.subject].score += 40;
        scores[rule.subject].matches.push(st);
      } else if (normMaterial && matchKeywordInNormalized(normMaterial, st)) {
        scores[rule.subject].score += 18;
        scores[rule.subject].matches.push(st);
      }
    }

    for (const kw of rule.generalKeywords) {
      if (normTopic && matchKeywordInNormalized(normTopic, kw)) {
        scores[rule.subject].score += 18;
        scores[rule.subject].matches.push(kw);
      } else if (normMaterial && matchKeywordInNormalized(normMaterial, kw)) {
        scores[rule.subject].score += 6;
        scores[rule.subject].matches.push(kw);
      }
    }
  }

  let bestSubject = '';
  let bestScore = 0;
  let bestMatches: string[] = [];

  for (const [subject, entry] of Object.entries(scores)) {
    if (entry.score > bestScore) {
      bestScore = entry.score;
      bestSubject = subject;
      bestMatches = Array.from(new Set(entry.matches)).slice(0, 6);
    }
  }

  const detectedSubject =
    bestScore >= 12
      ? bestSubject
      : !isManualAuto
      ? rawManual
      : 'Conhecimentos Gerais ENEM';

  const resolvedSubject = isManualAuto ? detectedSubject : rawManual;
  const cleanTopic =
    rawTopic ||
    (!isManualAuto ? rawManual : '') ||
    (bestMatches[0] ? bestMatches[0] : '') ||
    resolvedSubject;

  return {
    cleanTopic,
    detectedSubject,
    resolvedSubject,
    matchedKeywords: bestMatches,
    confidence: bestScore,
    wasAutoDetected: isManualAuto
  };
}

export interface CleanConceptProposition {
  term: string;
  definition: string;
  keyTakeaway: string;
  explanation: string;
}

const META_LABEL_BLOCKLIST = new Set([
  'data', 'fonte', 'destino', 'dica', 'dica de prova', 'dica de estudo', 'dica do betron',
  'titulo', 'disciplina', 'tema', 'assunto', 'materia', 'visao geral', 'visao geral do conteudo',
  'resumo', 'resumo estruturado', 'sintese', 'sintese geral', 'anotacoes', 'anotacao',
  'pagina', 'conteudo', 'conteudo estruturado', 'pontos chave', 'topicos chave', 'topicos principais',
  'observacao', 'obs', 'exemplo', 'exemplos', 'nota', 'notas', 'atencao', 'importante',
  'gabarito', 'resposta', 'resposta correta', 'alternativa correta', 'justificativa',
  'resolucao', 'comentario', 'tipo', 'texto de apoio', 'texto base', 'texto motivador',
  'espelho de resposta', 'padrao de resposta', 'palavras chave', 'palavra chave', 'objetivo',
  'complemento', 'foco da atividade', 'complemento / foco da atividade'
]);

/**
 * Extrai proposições completas ("Termo: Definição" ou "Termo é ...") diretamente do material limpo,
 * filtrando rótulos meta/gabarito e garantindo frases íntegras sem cortes no meio das palavras.
 */
export function extractCleanMaterialPropositions(
  cleanMaterial: string,
  subject: string
): CleanConceptProposition[] {
  if (!cleanMaterial || cleanMaterial.trim().length < 40) return [];

  const lines = cleanMaterial
    .split(/\n+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 22);

  const items: CleanConceptProposition[] = [];
  const usedTerms = new Set<string>();

  const registerItem = (rawTerm: string, rawDef: string) => {
    const term = rawTerm
      .replace(/^[\d]+[\.\)]\s*/, '')
      .replace(/^[\-•\*]+\s*/, '')
      .trim();
    const def = cleanSentenceBoundary(rawDef, 360);
    const termNorm = normalizeLookupText(term);

    if (
      term.length < 3 ||
      term.length > 92 ||
      /[.!?]\s+/.test(term) ||
      def.length < 24 ||
      META_LABEL_BLOCKLIST.has(termNorm) ||
      /^(resumo estruturado de|sintese objetiva|ao revisar)\b/i.test(normalizeLookupText(def)) ||
      usedTerms.has(termNorm)
    ) {
      return;
    }

    usedTerms.add(termNorm);
    items.push({
      term,
      definition: def,
      keyTakeaway: `${term}: ${cleanSentenceBoundary(def, 120)}`,
      explanation: `Conceito extraído do seu material de ${subject}: ${cleanSentenceBoundary(def, 240)}`
    });
  };

  for (const line of lines) {
    const colonMatch = line.match(/^(?:[\d]+[\.\)]|[\-•\*])?\s*([^:\n]{3,92}):\s+(.+)$/);
    if (colonMatch) {
      registerItem(colonMatch[1], colonMatch[2]);
      continue;
    }

    const dashMatch = line.match(/^(?:[\d]+[\.\)]|[\-•\*])\s+([A-ZÀ-Ú][^–—\-\n]{2,80})\s+[–—\-]\s+(.+)$/);
    if (dashMatch) {
      registerItem(dashMatch[1], dashMatch[2]);
    }
  }

  const sentences = cleanMaterial
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 32);

  for (const sentence of sentences) {
    if (items.length >= 16) break;
    const defMatch = sentence.match(
      /^([A-ZÀ-Ú][\wÀ-ú\s/-]{2,56})\s+(?:é|são|consiste em|refere-se a|define-se como|representa|caracteriza-se por)\s+(.+)$/
    );
    if (defMatch) {
      registerItem(defMatch[1], `${defMatch[1]} ${defMatch[2]}`);
    }
  }

  return items;
}

