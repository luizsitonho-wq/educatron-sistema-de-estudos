import { EssayThemePrompt } from '../types';

export const officialEssayThemes: EssayThemePrompt[] = [
  {
    id: 'theme_enem_2024',
    title: 'Desafios para a valorização da herança africana no Brasil',
    category: 'Cultura',
    exam: 'ENEM',
    year: 2024,
    guidingQuestion: 'A partir da leitura dos textos motivadores e com base nos conhecimentos construídos ao longo de sua formação, redija um texto dissertativo-argumentativo em modalidade escrita formal da língua portuguesa sobre o tema "Desafios para a valorização da herança africana no Brasil", apresentando proposta de intervenção que respeite os direitos humanos.',
    contextTexts: [
      {
        title: 'Texto I - O apagamento histórico e a Lei 10.639/03',
        content: 'A promulgação da Lei 10.639, em 2003, tornou obrigatório o ensino de História e Cultura Afro-Brasileira nas escolas. Contudo, duas décadas após sua criação, mais de 70% dos municípios brasileiros ainda encontram entraves estruturais e pedagógicos para a sua efetiva aplicação. A valorização da herança africana não diz respeito apenas à memória do passado escravocrata, mas à celebração das contribuições científicas, filosóficas, linguísticas, musicais e tecnológicas que alicerçam a identidade nacional brasileira.',
        source: 'Ministério da Educação (MEC) / IPEA'
      },
      {
        title: 'Texto II - Desigualdade e Patrimônio Cultural',
        content: 'Dados do IPHAN apontam que manifestações e territórios de matriz africana, como terreiros tradicionais, quilombos e congadas, enfrentam preconceito religioso persistente e escassez de tombamento patrimonial em comparação com bens de matriz eurocêntrica. O etnocentrismo histórico ainda perpetua visões subalternizadas da cosmovisão africana no imaginário popular.',
        source: 'Instituto do Patrimônio Histórico e Artístico Nacional (IPHAN)'
      },
      {
        title: 'Texto III - Demografia e Pertencimento',
        content: 'Segundo o Censo do IBGE, 55,5% da população brasileira se autodeclara preta ou parda. Apesar de maioria quantitativa, a representatividade em postos de liderança, na produção acadêmica e nos currículos escolares ainda reflete o conceito de "racismo estrutural" cunhado pelo jurista Silvio Almeida.',
        source: 'Censo Demográfico IBGE'
      }
    ]
  },
  {
    id: 'theme_enem_2023',
    title: 'Invisibilidade do trabalho de cuidado realizado pela mulher no Brasil',
    category: 'Sociedade',
    exam: 'ENEM',
    year: 2023,
    guidingQuestion: 'Redija um texto dissertativo-argumentativo sobre o tema "Invisibilidade do trabalho de cuidado realizado pela mulher no Brasil", com proposta de intervenção com os 5 elementos obrigatórios e respeito aos direitos humanos.',
    contextTexts: [
      {
        title: 'Texto I - A Dupla e Tripla Jornada',
        content: 'O trabalho de cuidado envolve atividades essenciais como cuidar de crianças, idosos, doentes e a gestão doméstica cotidiana. No Brasil, as mulheres dedicam, em média, 21,4 horas semanais a afazeres domésticos e cuidados de pessoas, quase o dobro do tempo despendido pelos homens (11 horas).',
        source: 'IBGE / PNAD Contínua'
      },
      {
        title: 'Texto II - A Economia do Cuidado',
        content: 'Se o trabalho não remunerado de cuidados realizado pelas mulheres em todo o mundo fosse monetizado, ele equivaleria a pelo menos 11 trilhões de dólares ao ano na economia global, ultrapassando o faturamento conjunto da indústria global de tecnologia.',
        source: 'Relatório Oxfam Brasil'
      }
    ]
  },
  {
    id: 'theme_enem_2022',
    title: 'Desafios para a valorização de comunidades e povos tradicionais no Brasil',
    category: 'Meio Ambiente',
    exam: 'ENEM',
    year: 2022,
    guidingQuestion: 'Apresente proposta de intervenção que respeite os direitos humanos sobre os "Desafios para a valorização de comunidades e povos tradicionais no Brasil".',
    contextTexts: [
      {
        title: 'Texto I - Diversidade Tradicional',
        content: 'O Brasil abriga povos indígenas, quilombolas, ribeirinhos, marisqueiras, ciganos, seringueiros e comunidades de fundo e fecho de pasto. Essas populações possuem modos de vida intimamente vinculados aos ciclos da natureza e são responsáveis pela preservação de imensa biodiversidade nos biomas brasileiros.',
        source: 'Comissão Nacional de Desenvolvimento Sustentável dos Povos Tradicionais'
      },
      {
        title: 'Texto II - Conflitos de Terra e Visibilidade',
        content: 'A ausência de demarcação regular, invasões ilegais de terras e o avanço da degradação ambiental colocam em risco não apenas a sobrevivência física, mas o patrimônio imaterial e linguístico desses povos.',
        source: 'CPT / Artigo 231 da Constituição Federal'
      }
    ]
  },
  {
    id: 'theme_fuvest_2024',
    title: 'Educação básica e as ilusões da meritocracia no Brasil contemporâneo',
    category: 'Educação',
    exam: 'FUVEST',
    year: 2024,
    guidingQuestion: 'Redija uma dissertação em prosa discutindo se a noção de meritocracia se sustenta frente às profundas disparidades do sistema educacional brasileiro.',
    contextTexts: [
      {
        title: 'Texto I - O mito do ponto de partida igual',
        content: 'O sociólogo Pierre Bourdieu argumenta que a escola muitas vezes reproduz e legitima as desigualdades sociais de origem ao tratar como dons naturais aquilo que é, na realidade, capital cultural herdado da família.',
        source: 'Pierre Bourdieu - A Reprodução'
      },
      {
        title: 'Texto II - Abismo Digital e Infraestrutura',
        content: 'Enquanto estudantes de escolas de alto padrão têm acesso a laboratórios avançados, tutoria e bilinguismo, milhares de colégios públicos ainda carecem de saneamento básico e internet de alta velocidade.',
        source: 'Censo Escolar / Inep'
      }
    ]
  },
  {
    id: 'theme_unicamp_2024',
    title: 'A inteligência artificial e os limites éticos da criação intelectual',
    category: 'Tecnologia',
    exam: 'UNICAMP',
    year: 2024,
    guidingQuestion: 'Escreva um texto dissertativo avaliando os impactos éticos da automação generativa sobre a autoria, a criatividade humana e as relações de trabalho.',
    contextTexts: [
      {
        title: 'Texto I - Autoria e Treinamento de Modelos',
        content: 'Modelos de linguagem são treinados sobre milhões de textos, artes e códigos criados por seres humanos ao longo de séculos, gerando dilemas inéditos sobre direitos autorais, originalidade e plágio velado.',
        source: 'UNESCO - Recomendações sobre Ética da Inteligência Artificial'
      }
    ]
  }
];
