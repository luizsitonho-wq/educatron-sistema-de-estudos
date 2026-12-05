import { CurriculumTopicModule } from './curriculumBankExactSciences';

export const HUMANITIES_CURRICULUM_BANK: CurriculumTopicModule[] = [
  // ===================== HISTÓRIA =====================
  {
    id: 'cur_his_era_vargas',
    subject: 'História',
    topicTitle: 'Era Vargas, Estado Novo e Trabalhismo (1930–1945)',
    aliases: ['era vargas', 'getulio vargas', 'estado novo', 'revolucao de 1930', 'clt', 'plano cohen', 'trabalhismo', 'dip'],
    description: 'Ruptura da República Velha, Governo Provisório, Constituição de 1934, Estado Novo e legislação trabalhista.',
    lessons: [
      {
        stageTitle: 'Revolução de 1930 & Governo Provisório',
        description: 'Crise do café com leite, Revolução Constitucionalista de 1932 e Carta de 1934.',
        xpReward: 50,
        flashcard: {
          topic: 'Fases da Era Vargas',
          question: 'Quais são as três fases da Era Vargas (1930–1945) e o marco principal de cada uma?',
          answer: '1) Governo Provisório (1930–1934): fim da política do café com leite e centralização via interventores; 2) Governo Constitucional (1934–1937): voto feminino e polarização AIB vs ANL; 3) Estado Novo (1937–1945): ditadura, DIP, CLT e industrialização de base.',
          explanation: 'A crise de 1929 derrubou os preços do café e enfraqueceu a oligarquia paulista no poder.',
          keyTakeaway: 'Provisório (30-34) → Constitucional (34-37) → Estado Novo (37-45)'
        },
        multipleChoice: {
          topic: 'Constituição de 1934',
          question: 'Qual conquista histórica foi consolidada nacionalmente na Constituição Brasileira de 1934, após pressão da Revolução de 1932?',
          options: [
            'Abolição da escravidão e fim da monarquia',
            'Instituição do voto secreto, voto feminino e criação da Justiça do Trabalho',
            'Eleição direta para senadores com mandato vitalício',
            'Fechamento definitivo do Congresso e criação do AI-5'
          ],
          fifthOption: 'Implantação do parlamentarismo com voto censitário masculino',
          correctIndex: 1,
          explanation: 'A Carta de 1934 trouxe o sufrágio feminino, voto secreto, Justiça Eleitoral e avanços trabalhistas.'
        },
        match: {
          topic: 'Marcos Políticos de 1930–1937',
          instruction: 'Associe cada movimento ou grupo político ao seu papel histórico:',
          pairs: [
            { left: 'Revolução de 1930', right: 'Rompeu a hegemonia oligárquica do café com leite' },
            { left: 'Revolução Constitucionalista de 1932', right: 'Levante paulista exigindo nova Constituição e eleições' },
            { left: 'AIB (Ação Integralista Brasileira)', right: 'Movimento de extrema-direita inspirado no fascismo' },
            { left: 'ANL (Aliança Nacional Libertadora)', right: 'Frente antifascista e popular liderada por Luís Carlos Prestes' }
          ],
          explanation: 'A polarização entre AIB e ANL serviu de pano de fundo para o endurecimento político antes de 1937.'
        },
        discursive: {
          topic: 'Crise de 1929 e Política no Brasil',
          question: 'Como a quebra da Bolsa de Nova York em 1929 contribuiu para a queda da República Velha em 1930?',
          referenceAnswer: 'A crise derrubou as exportações e os preços do café brasileiro, enfraquecendo economicamente as oligarquias cafeicultoras paulistas e favorecendo a Aliança Liberal que levou Getúlio Vargas ao poder.',
          expectedKeywords: ['café', 'oligarquias', 'aliança liberal', 'vargas'],
          explanation: 'O rompimento do acordo café com leite somado à crise econômica isolou o governo federal.'
        }
      },
      {
        stageTitle: 'O Golpe do Estado Novo (1937) & Propaganda',
        description: 'Plano Cohen, Constituição Polaca, censura do DIP e populismo.',
        xpReward: 65,
        flashcard: {
          topic: 'Estado Novo e o Plano Cohen',
          question: 'Qual foi o pretexto usado por Vargas em 1937 para fechar o Congresso e instaurar a ditadura do Estado Novo?',
          answer: 'O "Plano Cohen", um documento falso forjado com apoio militar atribuindo aos comunistas uma conspiração violenta, usado para cancelar eleições e outorgar a Constituição autoritária de 1937 ("Polaca").',
          explanation: 'Logo em seguida, o DIP passou a controlar rádios, jornais, cinema e propaganda oficial.',
          keyTakeaway: 'Plano Cohen (pretexto falso) → Estado Novo (1937)'
        },
        multipleChoice: {
          topic: 'Controle da Informação no Estado Novo',
          question: 'Qual órgão criado durante o Estado Novo combinava a censura aos meios de comunicação com a exaltação da imagem de Vargas como "pai dos pobres"?',
          options: [
            'SUDENE',
            'DIP (Departamento de Imprensa e Propaganda)',
            'IBGE',
            'SNI de 1964'
          ],
          fifthOption: 'CONEP de 1988',
          correctIndex: 1,
          explanation: 'O DIP censurava opositores enquanto promovia desfiles cívicos e programas de rádio exaltando Getúlio Vargas.'
        },
        match: {
          topic: 'Estrutura do Estado Novo',
          instruction: 'Associe cada elemento do Estado Novo à sua função:',
          pairs: [
            { left: 'Constituição de 1937 ("Polaca")', right: 'Carta outorgada que concentrou poderes no Executivo' },
            { left: 'DIP', right: 'Órgão de censura e propaganda oficial do regime' },
            { left: 'Hora do Brasil', right: 'Programa radiofônico obrigatório difundindo ações do governo' },
            { left: 'Interventores estaduais', right: 'Substituíam governadores eleitos respondendo a Vargas' }
          ],
          explanation: 'A propaganda estatal foi central para construir apoio popular nas áreas urbanas.'
        },
        discursive: {
          topic: 'Contradição na 2ª Guerra Mundial',
          question: 'Por que a participação do Brasil na Segunda Guerra Mundial (FEB na Itália) enfraqueceu a continuidade da ditadura do Estado Novo em 1945?',
          referenceAnswer: 'Ficou evidente a contradição política de enviar soldados brasileiros para combater regimes autoritários nazifascistas na Europa enquanto o próprio Brasil vivia sob uma ditadura sem eleições nem liberdades democráticas.',
          expectedKeywords: ['contradição', 'ditadura', 'democracia', 'nazifascismo'],
          explanation: 'Pressionado internamente e externamente por redemocratização, Vargas acabou deposto em outubro de 1945.'
        }
      },
      {
        stageTitle: 'Trabalhismo, CLT & Industrialização de Base',
        description: 'Peleguismo sindical, cidadania regulada e criação da CSN e Vale do Rio Doce.',
        xpReward: 80,
        flashcard: {
          topic: 'Trabalhismo e "Cidadania Regulada"',
          question: 'Por que a CLT (1943) é vista pelos historiadores simultaneamente como avanço social e instrumento de controle político?',
          answer: 'Porque garantiu conquistas reais ao trabalhador urbano (salário mínimo, férias, jornada de 8h), mas atrelou os sindicatos ao Ministério do Trabalho (peleguismo), proibiu greves e vinculou direitos à carteira assinada.',
          explanation: 'Trabalhadores rurais ficaram inicialmente excluídos da proteção plena da CLT nessa fase.',
          keyTakeaway: 'CLT = direitos reais + controle sindical pelo Estado'
        },
        multipleChoice: {
          topic: 'Nacional-Desenvolvimentismo Varguista',
          question: 'Qual conjunto de empresas estatais de base foi criado durante a Era Vargas para impulsionar a industrialização pesada no Brasil?',
          options: [
            'Embraer e Telebrás',
            'Companhia Siderúrgica Nacional (CSN) e Companhia Vale do Rio Doce',
            'Correios e Banco do Brasil Colonial',
            'Bandeirantes e Companhia das Índias'
          ],
          fifthOption: 'Itaipu Binacional e Proálcool de 1975',
          correctIndex: 1,
          explanation: 'A CSN (siderurgia em Volta Redonda) e a Vale (mineração) estruturaram a indústria de base nacional.'
        },
        match: {
          topic: 'Economia e Trabalho',
          instruction: 'Associe cada conceito ao seu significado histórico na Era Vargas:',
          pairs: [
            { left: 'CLT (1943)', right: 'Consolidação das Leis do Trabalho para o meio urbano' },
            { left: 'Peleguismo', right: 'Subordinação das lideranças sindicais ao governo federal' },
            { left: 'CSN (Volta Redonda)', right: 'Marco da siderurgia estatal financiada via acordo com os EUA' },
            { left: 'Substituição de importações', right: 'Estímulo à indústria interna para suprir bens antes importados' }
          ],
          explanation: 'A aliança pragmática com os EUA na guerra garantiu financiamento para a construção da CSN.'
        },
        discursive: {
          topic: 'Cidadania Regulada',
          question: 'O que significa o conceito de "cidadania regulada" aplicado à política trabalhista da Era Vargas?',
          referenceAnswer: 'Significa que o acesso aos direitos sociais e trabalhistas não era universal, mas condicionado ao reconhecimento profissional pelo Estado por meio da carteira de trabalho assinada em categorias urbanas regulamentadas.',
          expectedKeywords: ['carteira', 'estado', 'não era universal', 'direitos'],
          explanation: 'Quem trabalhava na informalidade ou no campo permanecia sem os benefícios previdenciários e trabalhistas.'
        }
      }
    ]
  },
  {
    id: 'cur_his_segunda_guerra_fria',
    subject: 'História',
    topicTitle: 'Segunda Guerra Mundial e Guerra Fria',
    aliases: ['segunda guerra mundial', 'segunda guerra', '2 guerra', 'nazismo', 'fascismo', 'eixo', 'aliados', 'holocausto', 'dia d', 'stalingrado', 'guerra fria', 'muro de berlim', 'otan', 'pacto de varsovia'],
    description: 'Ascensão dos totalitarismos, frentes de batalha da 2ª Guerra, Holocausto, ONU e bipolaridade da Guerra Fria.',
    lessons: [
      {
        stageTitle: 'Causas da 2ª Guerra & Regimes Totalitários',
        description: 'Tratado de Versalhes, Crise de 29, Nazifascismo e Política de Apaziguamento.',
        xpReward: 50,
        flashcard: {
          topic: 'Origens da Segunda Guerra Mundial',
          question: 'Quais fatores políticos e econômicos explicam a ascensão do Nazismo e o início da Segunda Guerra (1939)?',
          answer: '1) Revanchismo alemão contra as duras punições do Tratado de Versalhes; 2) Colapso econômico e desemprego da Crise de 1929; 3) Expansionismo militar do Eixo (Alemanha, Itália e Japão) e tolerância inicial da Política de Apaziguamento.',
          explanation: 'O estopim imediato da guerra na Europa foi a invasão alemã da Polônia em 1º de setembro de 1939.',
          keyTakeaway: 'Versalhes + Crise de 29 + Expansionismo → Invasão da Polônia (1939)'
        },
        multipleChoice: {
          topic: 'Blocos da Segunda Guerra',
          question: 'Quais países formavam o núcleo principal das Potências do Eixo durante a Segunda Guerra Mundial?',
          options: [
            'Estados Unidos, França e União Soviética',
            'Alemanha Nazista, Itália Fascista e Império do Japão',
            'Reino Unido, Canadá e Brasil',
            'União Soviética, China e Alemanha'
          ],
          fifthOption: 'Espanha Republicana, Suécia e Portugal',
          correctIndex: 1,
          explanation: 'O Eixo uniu Alemanha (Hitler), Itália (Mussolini) e Japão (Hirohito/Tojo) contra os Aliados.'
        },
        match: {
          topic: 'Conceitos do Período Entreguerras',
          instruction: 'Associe cada evento ou conceito ao seu significado histórico:',
          pairs: [
            { left: 'Tratado de Versalhes (1919)', right: 'Impôs pesadas indenizações e perdas territoriais à Alemanha' },
            { left: 'Política de Apaziguamento', right: 'Concessões de França e Reino Unido para tentar evitar guerra com Hitler' },
            { left: 'Blitzkrieg ("Guerra-Relâmpago")', right: 'Tática alemã de ataques rápidos combinando tanques e aviação' },
            { left: 'Pacto Ribbentrop-Molotov', right: 'Acordo temporário de não agressão entre Alemanha e URSS em 1939' }
          ],
          explanation: 'Em 1941, Hitler quebrou o pacto de não agressão ao invadir a União Soviética (Operação Barbarossa).'
        },
        discursive: {
          topic: 'Entrada dos EUA e URSS em 1941',
          question: 'Quais dois acontecimentos de 1941 transformaram a guerra europeia em conflito verdadeiramente global, levando URSS e EUA para o lado dos Aliados?',
          referenceAnswer: 'Em junho de 1941 a Alemanha invadiu a União Soviética (Operação Barbarossa), e em dezembro de 1941 o Japão atacou a base americana de Pearl Harbor, provocando a entrada imediata dos Estados Unidos.',
          expectedKeywords: ['invasão da urss', 'pearl harbor', 'japão', '1941'],
          explanation: 'A entrada combinada da indústria norte-americana e do exército soviético virou a balança contra o Eixo.'
        }
      },
      {
        stageTitle: 'Virada dos Aliados, Holocausto e Pós-Guerra',
        description: 'Stalingrado, Dia D, Bombas Atômicas e criação da ONU.',
        xpReward: 65,
        flashcard: {
          topic: 'Pontos de Virada da 2ª Guerra',
          question: 'Qual foi o papel decisivo da Batalha de Stalingrado (1942–43) e do Dia D (1944)?',
          answer: 'Stalingrado marcou a primeira grande derrota terrestre do exército alemão no front oriental contra a URSS. O Dia D (Desembarque na Normandia) abriu o front ocidental libertando a França da ocupação nazista.',
          explanation: 'No Pacífico, a rendição japonesa em 1945 seguiu os bombardeios atômicos sobre Hiroshima e Nagasaki.',
          keyTakeaway: 'Stalingrado (Leste) + Dia D (Oeste) derrotaram o Eixo na Europa'
        },
        multipleChoice: {
          topic: 'Criação da ONU (1945)',
          question: 'Qual organismo internacional foi fundado em 1945 após o fim da Segunda Guerra Mundial para substituir a frágil Liga das Nações e preservar a paz mundial?',
          options: [
            'OTAN (Organização do Tratado do Atlântico Norte)',
            'ONU (Organização das Nações Unidas)',
            'Pacto de Varsóvia',
            'Mercosul'
          ],
          fifthOption: 'OPEP (Organização dos Países Exportadores de Petróleo)',
          correctIndex: 1,
          explanation: 'A ONU nasceu em 1945 junto à Declaração Universal dos Direitos Humanos (1948) em resposta às atrocidades da guerra e do Holocausto.'
        },
        match: {
          topic: 'Desfecho da Segunda Guerra',
          instruction: 'Associe cada acontecimento ao seu impacto histórico:',
          pairs: [
            { left: 'Holocausto / Shoah', right: 'Genocídio sistemático de cerca de 6 milhões de judeus e minorias' },
            { left: 'Tribunal de Nuremberg', right: 'Julgou líderes nazistas por crimes contra a humanidade' },
            { left: 'Batalha de Stalingrado', right: 'Ponto de virada soviético derrotando o avanço alemão' },
            { left: 'FEB (Força Expedicionária Brasileira)', right: 'Tropas brasileiras que combateram na campanha da Itália' }
          ],
          explanation: 'O Tribunal de Nuremberg consolidou o conceito jurídico internacional de crimes contra a humanidade.'
        },
        discursive: {
          topic: 'Impacto do Holocausto nos Direitos Humanos',
          question: 'De que modo os horrores revelados nos campos de extermínio nazistas influenciaram a criação da Declaração Universal dos Direitos Humanos de 1948?',
          referenceAnswer: 'A barbárie do Holocausto evidenciou que Estados podem cometer atrocidades legais contra seus próprios cidadãos, levando a comunidade internacional na ONU a estabelecer padrões universais inalienáveis de dignidade e direitos humanos.',
          expectedKeywords: ['onu', '1948', 'dignidade', 'atroz'],
          explanation: 'A proteção aos direitos fundamentais passou a ser reconhecida como responsabilidade internacional.'
        }
      },
      {
        stageTitle: 'Guerra Fria: Bipolaridade & Corrida Armamentista',
        description: 'EUA vs URSS, Plano Marshall, OTAN vs Pacto de Varsóvia e Queda do Muro de Berlim.',
        xpReward: 80,
        flashcard: {
          topic: 'O que foi a Guerra Fria (1947–1991)?',
          question: 'Por que o confronto entre EUA (capitalista) e URSS (socialista) ficou conhecido como "Guerra Fria"?',
          answer: 'Porque não houve guerra militar direta declarada entre as duas superpotências devido ao risco de destruição nuclear mútua; o conflito ocorreu por disputas ideológicas, econômicas, corrida espacial/armamentista e guerras indiretas (Coreia, Vietnã).',
          explanation: 'A Alemanha e Berlim simbolizaram essa divisão bipolar até a queda do Muro de Berlim em 1989.',
          keyTakeaway: 'Bipolaridade EUA × URSS sem combate direto nuclear'
        },
        multipleChoice: {
          topic: 'Planos e Alianças da Guerra Fria',
          question: 'Qual foi o objetivo do Plano Marshall lançado pelos Estados Unidos em 1947?',
          options: [
            'Dividir o continente africano entre potências europeias',
            'Financiar a reconstrução econômica da Europa Ocidental para conter o avanço soviético',
            'Criar uma moeda única socialista para o Leste Europeu',
            'Estabelecer o bloqueio militar contra a ilha de Cuba'
          ],
          fifthOption: 'Unificar as duas Alemanhas sob governo neutro imediato em 1947',
          correctIndex: 1,
          explanation: 'O Plano Marshall injetou bilhões de dólares na Europa Ocidental garantindo mercados e freando partidos comunistas locais.'
        },
        match: {
          topic: 'Símbolos da Guerra Fria',
          instruction: 'Associe cada bloco ou evento ao lado correspondente na Guerra Fria:',
          pairs: [
            { left: 'OTAN', right: 'Aliança militar capitalista liderada pelos Estados Unidos' },
            { left: 'Pacto de Varsóvia', right: 'Aliança militar socialista liderada pela União Soviética' },
            { left: 'Crise dos Mísseis (1962)', right: 'Ápice da tensão nuclear envolvendo Cuba, EUA e URSS' },
            { left: 'Muro de Berlim (1961–1989)', right: 'Símbolo físico da Cortina de Ferro dividindo Berlim' }
          ],
          explanation: 'A dissolução da URSS em 1991 encerrou formalmente a ordem bipolar da Guerra Fria.'
        },
        discursive: {
          topic: 'Destruição Mútua Assegurada',
          question: 'Como o equilíbrio do terror nuclear impediu um enfrentamento militar direto entre Estados Unidos e União Soviética durante a Guerra Fria?',
          referenceAnswer: 'Ambas as superpotências possuíam arsenais nucleares suficientes para aniquilar o adversário mesmo após um ataque surpresa (Destruição Mútua Assegurada), tornando uma guerra direta suicida para ambos os lados.',
          expectedKeywords: ['arsenal nuclear', 'aniquilação', 'ambos', 'guerra direta'],
          explanation: 'Em vez de confronto direto, financiavam conflitos regionais na Ásia, África e América Latina.'
        }
      }
    ]
  },
  {
    id: 'cur_his_iluminismo_revolucoes',
    subject: 'História',
    topicTitle: 'Iluminismo, Revolução Industrial e Revolução Francesa',
    aliases: ['iluminismo', 'revolucao francesa', 'revolucao industrial', 'montesquieu', 'rousseau', 'voltaire', 'john locke', 'absolutismo', 'bastilha', 'antigo regime'],
    description: 'Crítica iluminista ao Absolutismo, divisão dos três poderes, queda da Bastilha e impacto das máquinas fabris.',
    lessons: [
      {
        stageTitle: 'Iluminismo & Crítica ao Absolutismo',
        description: 'Razão, liberdade, Montesquieu, Voltaire, Rousseau e Adam Smith.',
        xpReward: 50,
        flashcard: {
          topic: 'Pensadores Iluministas',
          question: 'Qual a contribuição central de Montesquieu, Rousseau e Voltaire no Iluminismo do século XVIII?',
          answer: 'Montesquieu propôs a tripartição dos Poderes (Executivo, Legislativo e Judiciário) contra a tirania. Rousseau defendeu a soberania popular ("vontade geral"). Voltaire criticou a intolerância religiosa e a censura absolutista.',
          explanation: 'Na economia, Adam Smith criticou o mercantilismo defendendo o liberalismo econômico ("mão invisível").',
          keyTakeaway: 'Montesquieu: 3 Poderes | Rousseau: Povo | Voltaire: Liberdade de expressão'
        },
        multipleChoice: {
          topic: 'Tripartição dos Poderes',
          question: 'Qual princípio iluminista elaborado por Montesquieu na obra "O Espírito das Leis" é adotado pelas constituições democráticas atuais para evitar concentração absoluta de poder?',
          options: [
            'Direito divino dos reis',
            'Separação e equilíbrio entre os Poderes Executivo, Legislativo e Judiciário',
            'Monopólio comercial metropolitano',
            'Servidão feudal hereditária'
          ],
          fifthOption: 'Unificação dos tribunais sob tutela exclusiva do monarca',
          correctIndex: 1,
          explanation: 'Para Montesquieu, "só o poder freia o poder", exigindo funções separadas e independentes.'
        },
        match: {
          topic: 'Ideias do Século das Luzes',
          instruction: 'Associe cada pensador iluminista à sua principal tese:',
          pairs: [
            { left: 'John Locke', right: 'Direitos naturais à vida, liberdade e propriedade privada' },
            { left: 'Montesquieu', right: 'Divisão em Executivo, Legislativo e Judiciário' },
            { left: 'Jean-Jacques Rousseau', right: 'Poder legítimo emana da soberania popular' },
            { left: 'Adam Smith', right: 'Liberalismo econômico e crítica à intervenção mercantilista' }
          ],
          explanation: 'O Iluminismo inspirou diretamente a Independência dos EUA, a Revolução Francesa e a Inconfidência Mineira.'
        },
        discursive: {
          topic: 'Antigo Regime vs Iluminismo',
          question: 'Por que o Iluminismo representava uma ameaça direta aos privilégios da nobreza e do clero no Antigo Regime?',
          referenceAnswer: 'Porque defendia a igualdade jurídica de todos perante a lei, o uso da razão crítica e o fim dos privilégios de nascimento e do poder absoluto dos monarcas.',
          expectedKeywords: ['igualdade', 'privilégios', 'razão', 'absolutismo'],
          explanation: 'A burguesia adotou as ideias iluministas para reivindicar participação política compatível com seu peso econômico.'
        }
      },
      {
        stageTitle: 'Revolução Francesa (1789)',
        description: 'Três Estados, Queda da Bastilha, Declaração dos Direitos do Homem e Era Napoleônica.',
        xpReward: 65,
        flashcard: {
          topic: 'Sociedade Estamental Pré-1789',
          question: 'Como era dividida a sociedade francesa antes de 1789 e por que gerou revolta?',
          answer: '1º Estado (Clero) e 2º Estado (Nobreza) detinham terras, cargos e ISENÇÃO de impostos; o 3º Estado (97% da população: burguesia, camponeses e sans-culottes) pagava sozinho toda a carga tributária.',
          explanation: 'Em 14 de julho de 1789, a tomada da prisão da Bastilha simbolizou o colapso do absolutismo.',
          keyTakeaway: '1º Clero + 2º Nobreza = isentos | 3º Estado pagava tudo'
        },
        multipleChoice: {
          topic: 'Declaração de 1789',
          question: 'Qual documento aprovado em agosto de 1789 pela Assembleia Nacional Francesa aboliu formalmente os privilégios feudais proclamando que "os homens nascem livres e iguais em direitos"?',
          options: [
            'Tratado de Tordesilhas',
            'Declaração dos Direitos do Homem e do Cidadão',
            'Édito de Nantes',
            'Carta Del Lavoro'
          ],
          fifthOption: 'Paz de Vestfália',
          correctIndex: 1,
          explanation: 'A Declaração de 1789 consagrou liberdade, igualdade jurídica e propriedade como direitos fundamentais.'
        },
        match: {
          topic: 'Fases da Revolução Francesa',
          instruction: 'Associe cada grupo ou fase à sua característica:',
          pairs: [
            { left: 'Girondinos', right: 'Alta burguesia moderada favorável à preservação da propriedade' },
            { left: 'Jacobinos (Robespierre)', right: 'Ala radical apoiada pelos sans-culottes; Fase do Terror' },
            { left: 'Queda da Bastilha (14/07/1789)', right: 'Marco inicial popular contra a tirania absolutista' },
            { left: 'Golpe do 18 de Brumário (1799)', right: 'Ascensão de Napoleão Bonaparte consolidando ganhos burgueses' }
          ],
          explanation: 'O Código Civil Napoleônico consolidou a igualdade jurídica e o direito de propriedade.'
        },
        discursive: {
          topic: 'Papel da Burguesia',
          question: 'Por que o voto "por Estado" nos Estados Gerais de 1789 revoltava os representantes do Terceiro Estado?',
          referenceAnswer: 'Porque cada Estado tinha apenas um voto coletivo, fazendo com que Clero e Nobreza sempre vencessem por 2 a 1 nas votações para manter seus privilégios fiscais contra a maioria da população.',
          expectedKeywords: ['um voto', '2 a 1', 'clero e nobreza', 'privilégios'],
          explanation: 'O Terceiro Estado exigia votação individual ("por cabeça") antes de romper e criar a Assembleia Nacional.'
        }
      },
      {
        stageTitle: 'Revolução Industrial & Mundo do Trabalho',
        description: 'Pioneirismo inglês, cercamentos, máquina a vapor, ludismo e cartismo.',
        xpReward: 80,
        flashcard: {
          topic: 'Pioneirismo Inglês na 1ª Revolução Industrial',
          question: 'Quais fatores explicam por que a Revolução Industrial começou na Inglaterra em meados do século XVIII?',
          answer: '1) Acumulação de capitais pelo comércio marítimo; 2) Reservas abundantes de carvão mineral e ferro; 3) Mão de obra barata expulsa do campo pelos Cercamentos (Enclosures); 4) Estabilidade institucional após a Revolução Gloriosa.',
          explanation: 'A substituição da ferramenta artesanal pela máquina a vapor transformou o tempo do trabalho e urbanizou cidades.',
          keyTakeaway: 'Capital + Carvão/Ferro + Cercamentos = Pioneirismo Inglês'
        },
        multipleChoice: {
          topic: 'Movimentos Operários Iniciais',
          question: 'Como ficou conhecido o movimento operário do início do século XIX que quebrava máquinas nas fábricas inglesas culpando-as pelo desemprego e baixos salários?',
          options: [
            'Cartismo',
            'Ludismo',
            'Anarcossindicalismo',
            'Mercantilismo'
          ],
          fifthOption: 'Colbertismo',
          correctIndex: 1,
          explanation: 'Inspirados na figura de Ned Ludd, os ludistas destruíam teares mecânicos; posteriormente surgiu o Cartismo lutando por direitos políticos no Parlamento.'
        },
        match: {
          topic: 'Fases da Industrialização',
          instruction: 'Associe cada fase da Revolução Industrial à sua matriz energética e tecnológica:',
          pairs: [
            { left: '1ª Revolução Industrial (Séc. XVIII)', right: 'Carvão mineral, ferro e máquina a vapor (têxtil)' },
            { left: '2ª Revolução Industrial (Séc. XIX)', right: 'Eletricidade, petróleo, aço e linha de montagem (Fordismo)' },
            { left: '3ª Revolução Industrial (Séc. XX)', right: 'Informática, robótica, internet e Toyotismo' },
            { left: 'Cercamentos (Enclosures)', right: 'Privatização de terras comunais gerando êxodo rural' }
          ],
          explanation: 'A transição da manufatura para a maquinofatura submeteu trabalhadores a jornadas de até 16 horas.'
        },
        discursive: {
          topic: 'Mudança na Noção de Tempo',
          question: 'Como a introdução das fábricas alterou a organização do tempo de trabalho em comparação com o artesanato medieval?',
          referenceAnswer: 'Enquanto o artesão dominava todas as etapas e seguia o ritmo natural do dia/estações, o operário fabril passou a cumprir tarefas parciais e repetitivas ditadas rigorosamente pelo apito da fábrica e pela velocidade das máquinas.',
          expectedKeywords: ['artesão', 'etapas', 'relógio', 'máquinas'],
          explanation: 'Houve perda de autonomia produtiva do trabalhador (alienação do processo).'
        }
      }
    ]
  },
  {
    id: 'cur_his_brasil_colonia',
    subject: 'História',
    topicTitle: 'Brasil Colônia, Escravidão e Ciclo do Ouro',
    aliases: ['brasil colonia', 'periodo colonial', 'pacto colonial', 'plantation', 'escravidao', 'quilombo dos palmares', 'zumbi', 'ciclo do ouro', 'mineracao', 'inconfidencia mineira', 'conjuracao baiana'],
    description: 'Plantation açucareira, Pacto Colonial, resistência escravizada e revoltas emancipacionistas.',
    lessons: [
      {
        stageTitle: 'Plantation Açucareira & Pacto Colonial',
        description: 'Engenhos, trabalho escravizado e exclusivo comercial metropolitano.',
        xpReward: 50,
        flashcard: {
          topic: 'Plantation e Pacto Colonial',
          question: 'Quais são os 4 pilares do modelo de Plantation adotado no Brasil Colonial e o que era o Pacto Colonial?',
          answer: 'Plantation: Latifúndio + Monocultura (cana-de-açúcar) + Trabalho escravo + Produção voltada para exportação. Pelo Pacto Colonial (exclusivo metropolitano), a colônia só podia comercializar com a metrópole Portugal.',
          explanation: 'O açúcar dominou a economia do século XVI e XVII no Nordeste brasileiro.',
          keyTakeaway: 'Plantation = Latifúndio + Monocultura + Escravidão + Exportação'
        },
        multipleChoice: {
          topic: 'Sistema Mercantilista',
          question: 'Como funcionava o Pacto Colonial imposto por Portugal durante o período colonial brasileiro?',
          options: [
            'Garantia liberdade industrial completa às capitanias hereditárias',
            'Estabelecia o exclusivo comercial obrigando a colônia a negociar apenas com a metrópole',
            'Dividia igualmente os lucros do açúcar entre indígenas e senhores de engenho',
            'Proibia a entrada de navios portugueses nos portos de Salvador e Recife'
          ],
          fifthOption: 'Autorizava livre comércio direto entre o Brasil e todas as nações asiáticas',
          correctIndex: 1,
          explanation: 'Pelo exclusivo metropolitano, Portugal comprava matérias-primas baratas e vendia manufaturados caros.'
        },
        match: {
          topic: 'Sociedade Açucareira',
          instruction: 'Associe cada instituição ou elemento do Brasil Colônia ao seu papel:',
          pairs: [
            { left: 'Capitanias Hereditárias', right: 'Faixas de terra doadas a donatários para iniciar a colonização' },
            { left: 'Câmaras Municipais ("Homens Bons")', right: 'Poder político local exercido pela elite proprietária de terras' },
            { left: 'Tráfico Negreiro Atlântico', right: 'Principal motor lucrativo da acumulação comercial mercantilista' },
            { left: 'Bandeirantismo', right: 'Expedições paulistas que capturavam indígenas e buscavam metais' }
          ],
          explanation: 'Apenas São Vicente e Pernambuco prosperaram inicialmente no modelo das capitanias.'
        },
        discursive: {
          topic: 'Estrutura do Engenho Colonial',
          question: 'Por que o modelo de Plantation dependia do latifúndio e da escravização africana para atender ao mercado europeu?',
          referenceAnswer: 'A produção açucareira exigia grandes áreas de terra e alto investimento em equipamentos do engenho, além de mão de obra compulsória em larga escala que também gerava lucro no tráfico atlântico para a metrópole.',
          expectedKeywords: ['latifúndio', 'lucro', 'tráfico', 'escala'],
          explanation: 'A escravização estruturou profundamente as desigualdades sociais brasileiras.'
        }
      },
      {
        stageTitle: 'Resistência Negra & Quilombo dos Palmares',
        description: 'Fugas, quilombos, sincretismo cultural e protagonismo de Zumbi e Dandara.',
        xpReward: 65,
        flashcard: {
          topic: 'Quilombos como Sociedade Alternativa',
          question: 'Como se organizava o Quilombo dos Palmares no século XVII na Serra da Barriga (Alagoas)?',
          answer: 'Palmares reuniu dezenas de milhares de pessoas em mocambos integrados com policultura agrícola, comércio com vilas vizinhas e autodefesa militar liderada por Ganga Zumba, Zumbi e Dandara.',
          explanation: 'A resistência escravizada ia da recusa ao trabalho e sabotagens até a formação de quilombos duradouros.',
          keyTakeaway: 'Palmares: policultura, autodefesa e autonomia por quase 100 anos'
        },
        multipleChoice: {
          topic: 'Resistência à Escravidão',
          question: 'Qual foi o maior e mais duradouro foco organizado de resistência negra à escravidão no Brasil Colonial, situado na Serra da Barriga (AL)?',
          options: [
            'Confederação dos Tamoios',
            'Quilombo dos Palmares (liderado por Ganga Zumba e Zumbi)',
            'Revolta dos Malês em 1835',
            'Sabinada baiana'
          ],
          fifthOption: 'Guerra dos Emboabas em Minas Gerais',
          correctIndex: 1,
          explanation: 'Palmares resistiu por quase um século unindo ex-escravizados com organização própria e agricultura diversificada.'
        },
        match: {
          topic: 'Formas de Resistência Colonial',
          instruction: 'Associe cada expressão histórica ao seu significado:',
          pairs: [
            { left: 'Quilombo / Mocambo', right: 'Comunidade autônoma formada por pessoas escravizadas fugitivas' },
            { left: 'Alforria por compra', right: 'Carta de liberdade obtida via pecúlio ou irmandades negras' },
            { left: 'Sincretismo e Irmandades', right: 'Espaços de preservação religiosa e solidariedade afro-brasileira' },
            { left: '20 de Novembro', right: 'Dia da Consciência Negra em memória da morte de Zumbi em 1695' }
          ],
          explanation: 'As irmandades religiosas negras compravam alforrias e preservavam laços culturais.'
        },
        discursive: {
          topic: 'Economia dos Quilombos',
          question: 'Por que é incorreto afirmar que os quilombos viviam totalmente isolados sem economia própria?',
          referenceAnswer: 'Porque quilombos como Palmares praticavam agricultura variada (milho, mandioca, feijão), criação de animais e realizavam trocas comerciais clandestinas com populações vizinhas, garantindo autonomia material.',
          expectedKeywords: ['agricultura', 'trocas', 'autonomia', 'comerciais'],
          explanation: 'A base produtiva diversa garantiu a sobrevivência de Palmares por décadas.'
        }
      },
      {
        stageTitle: 'Ciclo do Ouro, Inconfidência Mineira & Conjuração Baiana',
        description: 'Mineração no século XVIII, Derrama e revoltas emancipacionistas.',
        xpReward: 80,
        flashcard: {
          topic: 'Mineração e Sociedade Urbana',
          question: 'Quais mudanças a descoberta do ouro em Minas Gerais trouxe para o Brasil no século XVIII?',
          answer: 'Deslocou o eixo econômico do Nordeste para o Sudeste (transferência da capital de Salvador para o Rio de Janeiro em 1763), estimulou a urbanização, o surgimento de classe média urbana e o Barroco Mineiro (Aleijadinho).',
          explanation: 'A cobrança abusiva do Quinto e da Derrama gerou forte insatisfação contra Portugal.',
          keyTakeaway: 'Ouro (séc. XVIII) → eixo Nordeste→Sudeste + urbanização + Derrama'
        },
        multipleChoice: {
          topic: 'Revolta dos Alfaiates (1798)',
          question: 'Qual característica distingue a Conjuração Baiana (1798) da Inconfidência Mineira (1789)?',
          options: [
            'A Conjuração Baiana defendia manter a monarquia absolutista portuguesa',
            'A Conjuração Baiana teve forte base popular e defendeu explicitamente a abolição imediata da escravidão',
            'A Inconfidência Mineira foi liderada exclusivamente por escravizados fugitivos',
            'Ambas obtiveram vitória militar imediata proclamando a República em 1799'
          ],
          fifthOption: 'Apenas os mineiros tiveram influência das ideias iluministas europeias',
          correctIndex: 1,
          explanation: 'Enquanto a Inconfidência Mineira foi elitista e hesitou sobre a escravidão, a Conjuração Baiana foi popular e abolicionista.'
        },
        match: {
          topic: 'Impostos e Revoltas do Século XVIII',
          instruction: 'Associe cada termo da era mineradora à sua definição:',
          pairs: [
            { left: 'Quinto (20%)', right: 'Imposto cobrado pela Coroa sobre todo o ouro extraído' },
            { left: 'Casas de Fundição', right: 'Locais oficiais que transformavam ouro em pó em barras quintadas' },
            { left: 'Derrama', right: 'Cobrança forçada de impostos atrasados com confisco de bens' },
            { left: 'Tiradentes', right: 'Alferes executado em 1792 como exemplo contra a Inconfidência' }
          ],
          explanation: 'A iminência da Derrama precipitou o movimento de 1789 em Vila Rica.'
        },
        discursive: {
          topic: 'Diferença entre Inconfidência Mineira e Conjuração Baiana',
          question: 'Qual é a principal diferença social e quanto à abolição entre a Inconfidência Mineira (1789) e a Conjuração Baiana (1798)?',
          referenceAnswer: 'A Inconfidência Mineira foi composta por elites intelectuais e proprietários que divergiram sobre abolir a escravidão; já a Conjuração Baiana teve participação popular (alfaiates, soldados, negros libertos e escravizados) e defendeu explicitamente a igualdade racial e a abolição.',
          expectedKeywords: ['elite', 'popular', 'abolição', 'escravidão'],
          explanation: 'A repressão da Coroa à Conjuração Baiana foi ainda mais severa por seu caráter popular.'
        }
      }
    ]
  },
  {
    id: 'cur_his_brasil_imperio',
    subject: 'História',
    topicTitle: 'Brasil Império: Independência, Poder Moderador e Abolição',
    aliases: ['brasil imperio', 'primeiro reinado', 'segundo reinado', 'independencia do brasil', 'dom pedro', 'poder moderador', 'constituicao de 1824', 'abolição', 'abolicao', 'lei aurea', 'guerra do paraguai', 'parlamentarismo as avessas'],
    description: 'Independência de 1822, Constituição de 1824, Regências, Café, Guerra do Paraguai e leis abolicionistas.',
    lessons: [
      {
        stageTitle: 'Independência de 1822 & Constituição de 1824',
        description: 'Vinda da Família Real, Primeiro Reinado e Poder Moderador.',
        xpReward: 50,
        flashcard: {
          topic: 'Carta Outorgada de 1824',
          question: 'Quais foram as duas características centrais da Constituição Imperial de 1824?',
          answer: 'Foi OUTORGADA (imposta por Dom Pedro I após fechar a Constituinte) e instituiu QUATRO poderes — Executivo, Legislativo, Judiciário e o Poder Moderador (exclusivo do Imperador) — além de voto censitário por renda.',
          explanation: 'O autoritarismo levou à Confederação do Equador em Pernambuco em 1824 e à abdicação em 1831.',
          keyTakeaway: 'CF/1824: Outorgada + 4 Poderes (Moderador) + Voto Censitário'
        },
        multipleChoice: {
          topic: 'Poder Moderador (1824)',
          question: 'Na Constituição Imperial de 1824, qual instrumento jurídico garantia a Dom Pedro I e depois a Dom Pedro II supremacia sobre Executivo, Legislativo e Judiciário?',
          options: [
            'Ato Adicional Federalista',
            'Poder Moderador',
            'Voto de Cabresto',
            'Parlamentarismo às Avessas absoluto sem rei'
          ],
          fifthOption: 'Mandado de Segurança Imperial',
          correctIndex: 1,
          explanation: 'O Poder Moderador era exclusivo do Imperador, permitindo dissolver a Câmara e nomear ministros e senadores vitalícios.'
        },
        match: {
          topic: 'Primeiro Reinado (1822–1831)',
          instruction: 'Associe cada fato do Primeiro Reinado ao seu significado:',
          pairs: [
            { left: 'Voto Censitário', right: 'Exigia renda mínima anual para votar e ser votado' },
            { left: 'Confederação do Equador (1824)', right: 'Revolta republicana nordestina contra o autoritarismo de D. Pedro I' },
            { left: 'Guerra da Cisplatina', right: 'Conflito desgastante que resultou na independência do Uruguai' },
            { left: 'Noite das Garrafadas / 1831', right: 'Crise política que levou D. Pedro I a abdicar em favor do filho' }
          ],
          explanation: 'Após 1831, o Brasil entrou no agitado Período Regencial até o Golpe da Maioridade (1840).'
        },
        discursive: {
          topic: 'Continuidades da Independência',
          question: 'Por que a Independência do Brasil em 1822 é considerada politicamente conservadora em comparação com a América Espanhola?',
          referenceAnswer: 'Porque manteve a forma monárquica sob um príncipe português, preservou a grande propriedade latifundiária, o trabalho escravo e a unidade territorial sem revolução social popular.',
          expectedKeywords: ['monarquia', 'escravidão', 'latifúndio', 'unidade'],
          explanation: 'Houve emancipação política em relação a Portugal sem ruptura socioeconômica interna.'
        }
      },
      {
        stageTitle: 'Segundo Reinado, Café & Guerra do Paraguai',
        description: 'Parlamentarismo às Avessas, economia cafeeira e desgaste militar.',
        xpReward: 65,
        flashcard: {
          topic: 'Parlamentarismo às Avessas',
          question: 'Por que o sistema político do Segundo Reinado era chamado de "Parlamentarismo às Avessas"?',
          answer: 'Porque na Inglaterra o Parlamento eleito escolhia o primeiro-ministro; no Brasil, Dom Pedro II nomeava o Presidente do Conselho de Ministros primeiro e, se a Câmara discordasse, usava o Poder Moderador para dissolvê-la e convocar novas eleições.',
          explanation: 'Isso alternava no poder os partidos Conservador ("saquaremas") e Liberal ("luzias") sob arbítrio do Imperador.',
          keyTakeaway: 'Imperador nomeia ministro → Câmara obedece ou é dissolvida'
        },
        multipleChoice: {
          topic: 'Consequências da Guerra do Paraguai',
          question: 'Qual impacto político interno a Guerra do Paraguai (1864–1870) gerou para o Império Brasileiro?',
          options: [
            'Consolidou a escravidão sem contestação internacional por mais um século',
            'Fortaleceu o Exército como instituição política favorável à abolição e crítica à Monarquia',
            'Extinguiu os partidos Conservador e Liberal em favor de eleições diretas universais',
            'Eliminou completamente a dívida externa brasileira junto à Inglaterra'
          ],
          fifthOption: 'Anexou permanentemente a Argentina e o Uruguai ao território imperial',
          correctIndex: 1,
          explanation: 'Oficiais vitoriosos passaram a defender modernização republicana e fim da escravidão (Questão Militar).'
        },
        match: {
          topic: 'Segundo Reinado (1840–1889)',
          instruction: 'Associe cada evento do Segundo Reinado ao seu significado:',
          pairs: [
            { left: 'Lei Eusébio de Queirós (1850)', right: 'Extinguiu o tráfico transatlântico de africanos escravizados' },
            { left: 'Lei de Terras (1850)', right: 'Restringiu acesso à terra apenas via compra em dinheiro' },
            { left: 'Guerra do Paraguai (1864–70)', right: 'Fortaleceu o Exército Brasileiro como força política crítica ao Império' },
            { left: 'Parlamentarismo às Avessas', right: 'Imperador escolhia o primeiro-ministro antes da eleição do Parlamento' }
          ],
          explanation: 'A Lei de Terras impediu que ex-escravizados e imigrantes pobres obtivessem terras devolutas gratuitamente.'
        },
        discursive: {
          topic: 'Relação Lei Eusébio de Queirós e Lei de Terras (1850)',
          question: 'Por que a Lei de Terras foi aprovada no mesmo ano (1850) da proibição do tráfico negreiro?',
          referenceAnswer: 'Para garantir que, com a substituição futura do trabalho escravo pelo assalariado/imigrante, trabalhadores livres pobres não pudessem ocupar terras gratuitamente, ficando obrigados a trabalhar nas fazendas de café.',
          expectedKeywords: ['imigrantes', 'mão de obra', 'compra', 'fazendas'],
          explanation: 'As elites agrárias blindaram o monopólio da terra antes da transição ao trabalho livre.'
        }
      },
      {
        stageTitle: 'Movimento Abolicionista, Lei Áurea & Crise do Império',
        description: 'Leis graduais, protagonismo negro e queda da Monarquia em 1889.',
        xpReward: 80,
        flashcard: {
          topic: 'Leis Abolicionistas Graduais',
          question: 'Qual sequência de leis marcou o lento processo abolicionista no Império até 1888?',
          answer: '1) Eusébio de Queirós (1850): fim do tráfico atlântico; 2) Ventre Livre (1871): filhos de escravizadas nascidos após a lei; 3) Sexagenários (1885): maiores de 60/65 anos; 4) Lei Áurea (1888): abolição definitiva sem indenização ou inclusão.',
          explanation: 'A pressão de abolicionistas como Luís Gama, José do Patrocínio e André Rebouças, somada às fugas em massa, acelerou 1888.',
          keyTakeaway: '1850 Tráfico → 1871 Ventre Livre → 1885 Sexagenários → 1888 Áurea'
        },
        multipleChoice: {
          topic: 'Queda da Monarquia (1889)',
          question: 'Quais três questões somadas provocaram a perda de sustentação e a queda da Monarquia brasileira em 15 de novembro de 1889?',
          options: [
            'Questão Religiosa, Questão Militar e Questão Abolicionista (perda de apoio dos cafeicultores escravocratas)',
            'Plano Cohen, Revolução Constitucionalista e Crise do Petróleo',
            'Guerra dos Mascates, Inconfidência Mineira e Sabinada',
            'AI-5, Diretas Já e Bipartidarismo da ARENA'
          ],
          fifthOption: 'Guerra Fria, Plano Marshall e Revolta da Vacina',
          correctIndex: 0,
          explanation: 'A Monarquia perdeu seus três pilares históricos: Igreja Católica, Forças Armadas e elites agrárias do Vale do Paraíba.'
        },
        match: {
          topic: 'Abolição e Proclamação da República',
          instruction: 'Associe cada protagonista ou lei ao seu papel histórico:',
          pairs: [
            { left: 'Luís Gama', right: 'Ex-escravizado e advogado que libertou centenas de pessoas nos tribunais' },
            { left: 'Lei do Ventre Livre (1871)', right: 'Declarou livres crianças nascidas de mães escravizadas a partir da lei' },
            { left: 'Lei Áurea (1888)', right: 'Extinguiu legalmente a escravidão sem políticas de reparação social' },
            { left: 'Marechal Deodoro da Fonseca', right: 'Liderou o movimento militar que proclamou a República em 1889' }
          ],
          explanation: 'A Proclamação da República ocorreu por articulação militar e elites agrárias paulistas sem participação popular direta.'
        },
        discursive: {
          topic: 'Consequência da Abolição sem Políticas de Inclusão',
          question: 'Por que a Lei Áurea de 1888 não garantiu plena cidadania socioeconômica à população negra recém-liberta?',
          referenceAnswer: 'Porque não foi acompanhada de reforma agrária, acesso à educação, crédito ou indenização, somado à Lei de Terras (1850) e ao incentivo estatal à imigração europeia, marginalizando os libertos nas periferias e subempregos.',
          expectedKeywords: ['inclusão', 'terra', 'educação', 'marginalizados'],
          explanation: 'As raízes da desigualdade racial brasileira conectam-se diretamente a essa transição excludente.'
        }
      }
    ]
  },
  {
    id: 'cur_his_ditadura_militar',
    subject: 'História',
    topicTitle: 'Ditadura Militar no Brasil (1964–1985) e Redemocratização',
    aliases: ['ditadura militar', 'regime militar', 'golpe de 1964', 'ai-5', 'ai5', 'atos institucionais', 'milagre economico', 'censura', 'diretas ja', 'redemocratizacao', 'anistia'],
    description: 'Golpe de 1964, AI-2 e bipartidarismo, AI-5 e repressão, Milagre Econômico, resistência e Constituição de 1988.',
    lessons: [
      {
        stageTitle: 'Golpe de 1964 & Atos Institucionais (AI-1 e AI-2)',
        description: 'Contexto da Guerra Fria, deposição de João Goulart e fechamento partidário.',
        xpReward: 50,
        flashcard: {
          topic: 'Causas do Golpe de 1964',
          question: 'Quais fatores internos e externos precipitaram o Golpe Civil-Militar contra João Goulart em 1964?',
          answer: 'No contexto da Guerra Fria (apoio dos EUA via Doutrina de Segurança Nacional), setores conservadores civis, empresariado e militares reagiram às Reformas de Base de Jango (agrária, educacional, tributária) alegando "ameaça comunista".',
          explanation: 'Logo após o golpe, o AI-1 suspendeu direitos políticos de opositores e o AI-2 (1965) extinguiu partidos criando o bipartidarismo.',
          keyTakeaway: 'Guerra Fria + oposição às Reformas de Base → Golpe de 1964'
        },
        multipleChoice: {
          topic: 'Bipartidarismo (AI-2)',
          question: 'Com o Ato Institucional nº 2 (AI-2, 1965), o regime militar extinguiu os partidos existentes e impôs o bipartidarismo formado por:',
          options: [
            'PTB e UDN, mantendo eleições presidenciais diretas',
            'ARENA (apoio ao governo) e MDB (oposição consentida)',
            'ANL e AIB, sob supervisão do Departamento de Imprensa e Propaganda',
            'PSD e PSDB, com parlamentarismo imediato'
          ],
          fifthOption: 'PCB e Arena Liberal, eleitos por sufrágio universal feminino',
          correctIndex: 1,
          explanation: 'A ARENA sustentava o governo militar enquanto o MDB abrigava a oposição legalizada até a reforma partidária de 1979.'
        },
        match: {
          topic: 'Institucionalização do Regime (1964–1967)',
          instruction: 'Associe cada mecanismo político dos primeiros anos do regime ao seu efeito:',
          pairs: [
            { left: 'AI-1 (1964)', right: 'Cassou mandatos, suspendeu direitos políticos e iniciou eleições indiretas' },
            { left: 'AI-2 (1965)', right: 'Implantou o bipartidarismo (ARENA e MDB) e eleições presidenciais indiretas' },
            { left: 'SNI (Serviço Nacional de Informações)', right: 'Órgão de inteligência e vigilância interna criado em 1964' },
            { left: 'Constituição de 1967', right: 'Consolidou o autoritarismo e a centralização do Executivo militar' }
          ],
          explanation: 'O regime utilizou Atos Institucionais acima da própria Constituição para legitimar medidas de exceção.'
        },
        discursive: {
          topic: 'Participação Civil-Militar em 1964',
          question: 'Por que a historiografia contemporânea frequentemente utiliza a expressão "Golpe Civil-Militar" para se referir a 1964?',
          referenceAnswer: 'Porque, embora conduzido e governado pelas Forças Armadas, o golpe contou com apoio decisivo de setores civis, como grandes empresários, parte da imprensa, grupos conservadores (Marcha da Família) e respaldo diplomático dos EUA.',
          expectedKeywords: ['civis', 'empresários', 'imprensa', 'militares'],
          explanation: 'O apoio civil foi fundamental antes e nos primeiros anos do regime.'
        }
      },
      {
        stageTitle: 'AI-5, Censura, Resistência & Milagre Econômico',
        description: 'Os "Anos de Chumbo", violência do DOI-CODI, cultura de resistência e endividamento.',
        xpReward: 65,
        flashcard: {
          topic: 'AI-5 (Ato Institucional nº 5)',
          question: 'Por que o AI-5 (dezembro de 1968) é considerado o marco do fechamento político mais duro da Ditadura Militar?',
          answer: 'Porque permitiu ao presidente fechar o Congresso, cassar mandatos, suspender o habeas corpus para crimes políticos, institucionalizar a censura prévia e intensificar prisões e tortura no sistema DOI-CODI.',
          explanation: 'Artistas responderam com metáforas musicais (Chico Buarque, Caetano Veloso, Geraldo Vandré) para driblar a censura.',
          keyTakeaway: 'AI-5 (1968) = Congresso fechado + censura prévia + sem Habeas Corpus'
        },
        multipleChoice: {
          topic: 'Milagre Econômico (1969–1973)',
          question: 'Qual característica contrastante marcou o chamado "Milagre Econômico" durante os anos mais repressivos do regime militar?',
          options: [
            'Distribuição igualitária de renda com redução da dívida externa',
            'Alto crescimento do PIB apoiado em endividamento externo e arrocho salarial, aumentando a desigualdade',
            'Estatização completa das terras agrícolas e reforma agrária radical',
            'Retorno imediato das eleições diretas presidenciais'
          ],
          fifthOption: 'Eliminação da inflação por meio do bloqueio de poupanças e fim de grandes obras',
          correctIndex: 1,
          explanation: 'O crescimento acelerado baseou-se em empréstimos externos e contenção salarial, ampliando a concentração de renda.'
        },
        match: {
          topic: 'Repressão, Economia e Cultura (1968–1974)',
          instruction: 'Associe cada conceito do período ao seu significado:',
          pairs: [
            { left: 'AI-5 (1968)', right: 'Suspendeu garantias individuais, fechou o Congresso e impôs censura prévia' },
            { left: 'Arrocho salarial', right: 'Contenção do salário mínimo aumentando a concentração de renda' },
            { left: 'OBAN / DOI-CODI', right: 'Estruturas repressivas responsáveis por prisões ilegais e tortura' },
            { left: 'Tropicália e MPB de protesto', right: 'Uso de metáforas artísticas para driblar a censura do regime' }
          ],
          explanation: 'O choque do petróleo em 1973 encerrou o Milagre Econômico e disparou a dívida externa.'
        },
        discursive: {
          topic: 'Fragilidade do Milagre Econômico',
          question: 'Por que o "Milagre Econômico" deixou vulnerabilidades econômicas e sociais para a década de 1980 ("Década Perdida")?',
          referenceAnswer: 'Porque foi financiado por empréstimos internacionais a juros flutuantes e grandes obras estatais; quando os juros globais subiram após os choques do petróleo, a dívida externa e a inflação explodiram junto à desigualdade social.',
          expectedKeywords: ['dívida externa', 'empréstimos', 'inflação', 'desigualdade'],
          explanation: 'A crise econômica minou o apoio das classes médias e empresários ao regime.'
        }
      },
      {
        stageTitle: 'Abertura Política, Diretas Já & Constituição de 1988',
        description: 'Fim do AI-5, Lei da Anistia, pluripartidarismo e redemocratização.',
        xpReward: 80,
        flashcard: {
          topic: 'Transição à Democracia',
          question: 'Quais marcos conduziram o fim da Ditadura Militar entre 1978 e 1988?',
          answer: '1) Revogação do AI-5 (1978); 2) Lei da Anistia e reforma partidária de 1979 (volta de exilados e novos partidos como PT, PMDB, PDT); 3) Greves operárias do ABC e Diretas Já (1983–84); 4) Eleição de Tancredo Neves (1985) e Constituição Cidadã (1988).',
          explanation: 'Apesar do lema "abertura lenta, gradual e segura", a pressão popular e sindical acelerou a queda do regime.',
          keyTakeaway: '1978 Fim AI-5 → 1979 Anistia → 1984 Diretas Já → 1988 Constituição Cidadã'
        },
        multipleChoice: {
          topic: 'Diretas Já (1983–1984)',
          question: 'Qual foi o resultado imediato da campanha popular das "Diretas Já" em favor da Emenda Dante de Oliveira em 1984?',
          options: [
            'A emenda foi aprovada e a população elegeu Tancredo Neves pelo voto direto popular',
            'A emenda foi rejeitada na Câmara por falta de quórum, levando à eleição indireta no Colégio Eleitoral em 1985',
            'Os militares fecharam o Congresso com um novo AI-6 mantendo o regime até 1994',
            'Getúlio Vargas reassumiu a presidência após eleições parlamentares'
          ],
          fifthOption: 'A Constituição de 1988 foi promulgada imediatamente antes da transição presidencial',
          correctIndex: 1,
          explanation: 'Embora rejeitada no Congresso, a força das manifestações deslegitimou o candidato do regime, dando vitória a Tancredo Neves.'
        },
        match: {
          topic: 'Marcos da Redemocratização',
          instruction: 'Associe cada marco histórico ao seu efeito na redemocratização:',
          pairs: [
            { left: 'Lei da Anistia (1979)', right: 'Permitiu retorno de exilados e anistiou presos e agentes políticos' },
            { left: 'Novo Sindicalismo (ABC Paulista)', right: 'Greves metalúrgicas que desafiaram a proibição do regime' },
            { left: 'Diretas Já (1983–84)', right: 'Maior mobilização popular pedindo voto direto presidencial' },
            { left: 'Constituição de 1988', right: 'Estabeleceu voto secreto universal, SUS e proibiu a censura' }
          ],
          explanation: 'A eleição direta para presidente só retornou em 1989 após a promulgação da Carta de 1988.'
        },
        discursive: {
          topic: 'Constituição Cidadã de 1988',
          question: 'Por que a Constituição Federal de 1988 ficou conhecida como "Constituição Cidadã"?',
          referenceAnswer: 'Porque restaurou o Estado Democrático de Direito após 21 anos de ditadura, ampliou direitos individuais e sociais (SUS, educação, voto facultativo aos 16 anos e analfabetos) e proibiu a censura.',
          expectedKeywords: ['democracia', 'direitos', 'voto', 'censura'],
          explanation: 'Promulgada sob presidência de Ulysses Guimarães na Assembleia Constituinte.'
        }
      }
    ]
  },
  {
    id: 'cur_his_primeira_guerra_1929',
    subject: 'História',
    topicTitle: 'Primeira Guerra Mundial, Revolução Russa e Crise de 1929',
    aliases: ['primeira guerra mundial', 'primeira guerra', 'revolucao russa', 'crise de 1929', 'new deal', 'tratado de versalhes', 'beligerancia', 'imperialismo'],
    description: 'Imperialismo e Paz Armada, Revolução Bolchevique de 1917, Tratado de Versalhes e Grande Depressão.',
    lessons: [
      {
        stageTitle: 'Causas e Fases da Primeira Guerra (1914–1918)',
        description: 'Imperialismo, sistema de alianças, trincheiras e Tratado de Versalhes.',
        xpReward: 50,
        flashcard: {
          topic: 'Paz Armada e Blocos',
          question: 'Quais fatores estruturais levaram à Primeira Guerra Mundial e quais blocos se enfrentaram?',
          answer: 'Disputas imperialistas por colônias na África/Ásia, nacionalismos exacerbados (pan-eslavismo/revanchismo francês) e corrida armamentista ("Paz Armada"). Enfrentaram-se a Tríplice Entente (Reino Unido, França, Rússia — depois EUA) e os Impérios Centrais (Alemanha, Áustria-Hungria, Império Otomano).',
          explanation: 'O assassinato do arquiduque Francisco Ferdinando em Sarajevo (1914) foi o estopim da guerra.',
          keyTakeaway: 'Imperialismo + Alianças + Assassinato em Sarajevo → 1ª Guerra (1914-18)'
        },
        multipleChoice: {
          topic: 'Tratado de Versalhes (1919)',
          question: 'Qual consequência do Tratado de Versalhes (1919) contribuiu diretamente para o ressentimento nacionalista e a ascensão do nazismo na Alemanha?',
          options: [
            'Concessão de amplas colônias africanas ao governo alemão',
            'Imposição de pesadas indenizações financeiras, perda territorial e severa redução militar como única culpada pela guerra',
            'Unificação política entre Alemanha e União Soviética em bloco econômico',
            'Criação do Plano Marshall para reconstruir Berlim em 1919'
          ],
          fifthOption: 'Anexação pacífica da Alsácia-Lorena pelo governo alemão após plebiscito',
          correctIndex: 1,
          explanation: 'A humilhação econômica e territorial de Versalhes desestabilizou a República de Weimar e alimentou o discurso extremista nazista.'
        },
        match: {
          topic: 'Dinâmica da Grande Guerra',
          instruction: 'Associe cada conceito ao período 1914–1919:',
          pairs: [
            { left: 'Guerra de Trincheiras', right: 'Estagnação sangrenta nas frentes ocidentais com uso de gás e metralhadoras' },
            { left: 'Entrada dos EUA (1917)', right: 'Decidiu o conflito a favor da Entente enquanto a Rússia saía da guerra' },
            { left: 'Tratado de Brest-Litovsk', right: 'Acordo pelo qual a Rússia revolucionária retirou-se do conflito' },
            { left: 'Liga das Nações', right: 'Organismo criado em 1919 visando a paz, mas sem força efetiva' }
          ],
          explanation: 'As mulheres assumiram postos industriais na Europa durante a guerra, impulsionando depois o movimento sufragista.'
        },
        discursive: {
          topic: 'Estopim vs Causas Profundas',
          question: 'Por que o atentado de Sarajevo (1914) é considerado apenas o "estopim" e não a única causa da Primeira Guerra Mundial?',
          referenceAnswer: 'Porque a Europa já estava dividida em alianças militares rivais armadas (Paz Armada) por disputas imperialistas, econômicas e nacionalistas; o atentado apenas acionou o mecanismo automático de declarações de guerra.',
          expectedKeywords: ['imperialistas', 'alianças', 'armadas', 'estopim'],
          explanation: 'Diferenciar causas estruturais de eventos imediatos é fundamental em provas de História.'
        }
      },
      {
        stageTitle: 'Revolução Russa de 1917 & Formação da URSS',
        description: 'Queda do czarismo, Bolcheviques, Lênin, NEP e stalinismo.',
        xpReward: 65,
        flashcard: {
          topic: 'Revolução de Fevereiro e Outubro (1917)',
          question: 'Como ocorreu a transição da Rússia czarista para o primeiro Estado socialista em 1917?',
          answer: 'Em fevereiro de 1917, greves e derrotas na 1ª Guerra derrubaram o czar Nicolau II (Governo Provisório menchevique/liberal). Em outubro de 1917, os bolcheviques liderados por Lênin tomaram o poder sob o lema "Paz, Terra e Pão" e "Todo poder aos sovietes".',
          explanation: 'Após guerra civil entre Exército Vermelho e Branco, fundou-se a URSS em 1922.',
          keyTakeaway: 'Fev/1917 (fim do czar) → Out/1917 (Bolcheviques: Paz, Terra e Pão)'
        },
        multipleChoice: {
          topic: 'Lema Bolchevique de 1917',
          question: 'O lema "Paz, Terra e Pão", defendido por Lênin e pelos bolcheviques em 1917, sintetizava quais reivindicações imediatas do povo russo?',
          options: [
            'Expansão colonial na Ásia, privatização industrial e entrada na OTAN',
            'Retirada imediata da 1ª Guerra Mundial, reforma agrária para os camponeses e combate à fome nas cidades',
            'Restauração do absolutismo czarista e fortalecimento da nobreza rural',
            'Substituição do rublo pelo dólar e abertura aos bancos ingleses'
          ],
          fifthOption: 'Aliança militar com a Alemanha para invadir a França em 1918',
          correctIndex: 1,
          explanation: 'O desgaste da guerra e a miséria agrária/urbana deram imenso apoio popular aos sovietes operários e camponeses.'
        },
        match: {
          topic: 'Fases da Revolução Soviética',
          instruction: 'Associe cada conceito ou política soviética à sua característica:',
          pairs: [
            { left: 'Sovietes', right: 'Conselhos populares de operários, camponeses e soldados' },
            { left: 'NEP (Nova Política Econômica)', right: 'Manteve controle estatal pesado permitindo pequenos negócios privados para recuperar a economia' },
            { left: 'Planos Quinquenais (Stalin)', right: 'Industrialização pesada acelerada e coletivização forçada do campo' },
            { left: 'Totalitarismo Stalinista', right: 'Partido único, censura rígida, cultos de personalidade e expurgos (Gulags)' }
          ],
          explanation: 'A industrialização planejada soviética isolou a URSS dos efeitos imediatos do crack capitalista de 1929.'
        },
        discursive: {
          topic: 'Lênin (NEP) vs Stalin (Planos Quinquenais)',
          question: 'Qual a diferença econômica entre a NEP adotada por Lênin em 1921 e os Planos Quinquenais implantados por Stalin a partir de 1928?',
          referenceAnswer: 'A NEP permitiu concessões temporárias à iniciativa privada em pequenas empresas e no comércio agrícola para reerguer o país após a guerra civil; já os Planos Quinquenais de Stalin estatizaram integralmente a economia e coletivizaram o campo de forma centralizada.',
          expectedKeywords: ['privada', 'estatizaram', 'coletivizaram', 'centralizada'],
          explanation: '"Um passo atrás para dar dois passos à frente" resumia o pragmatismo da NEP de Lênin.'
        }
      },
      {
        stageTitle: 'A Crise de 1929 & O New Deal',
        description: 'Superprodução, Crack da Bolsa de Nova York e keynesianismo.',
        xpReward: 80,
        flashcard: {
          topic: 'Causas da Grande Depressão',
          question: 'Por que a economia dos Estados Unidos entrou em colapso em outubro de 1929 mesmo após anos de crescimento?',
          answer: 'Crise de superprodução combinada a subconsumo e especulação financeira desregulada: a Europa reconstruída reduziu importações dos EUA e os salários não acompanharam a produção industrial, acumulando estoques enquanto ações subiam artificialmente até o crash de 24/10/1929.',
          explanation: 'O desemprego disparou globalmente e derrubou também as exportações de café brasileiro.',
          keyTakeaway: '1929: Superprodução + Subconsumo + Especulação → Keynesianismo/New Deal'
        },
        multipleChoice: {
          topic: 'Resposta Econômica: New Deal',
          question: 'Qual mudança teórica e prática orientou o "New Deal" implantado pelo presidente Franklin D. Roosevelt a partir de 1933 nos EUA?',
          options: [
            'Radicalização do liberalismo clássico com zero gasto público social',
            'Intervenção estatal inspirada em Keynes, com obras públicas para gerar empregos, controle bancário e seguridade social',
            'Abolição da propriedade privada e implantação do comunismo soviético',
            'Substituição integral das exportações por ouro sem papel-moeda'
          ],
          fifthOption: 'Fechamento de todos os bancos federais e entrega das ferrovias a cartéis europeus',
          correctIndex: 1,
          explanation: 'O New Deal rompeu com o laissez-faire irrestrito usando o investimento estatal para reativar o emprego e o consumo.'
        },
        match: {
          topic: 'Grande Depressão (1929–1939)',
          instruction: 'Associe cada conceito ao papel na Crise de 1929:',
          pairs: [
            { left: 'Quinta-feira Negra (1929)', right: 'Dia do colapso e venda desesperada de ações em Wall Street' },
            { left: 'Superprodução sem mercado', right: 'Estoques encalhados pela queda das importações europeias e baixos salários' },
            { left: 'Keynesianismo', right: 'Defende intervenção fiscal do Estado para estimular demanda e emprego' },
            { left: 'Impacto no Brasil', right: 'Queda abrupta do café acelerando o fim da República Velha em 1930' }
          ],
          explanation: 'Para sustentar preços, Vargas chegou a comprar e queimar milhões de sacas de café excedentes.'
        },
        discursive: {
          topic: 'Crise de 1929 e Ascensão Totalitária',
          question: 'Como a Grande Depressão iniciada nos EUA contribuiu para fortalecer regimes fascistas na Europa durante a década de 1930?',
          referenceAnswer: 'A retirada de capitais americanos provocou desemprego em massa, falências e desespero social em países como a Alemanha, levando populações e elites a aceitarem soluções autoritárias e nacionalistas prometidas pelo nazifascismo.',
          expectedKeywords: ['desemprego', 'capitais', 'autoritarismo', 'nazifascismo'],
          explanation: 'A desilusão com as democracias liberais abriu caminho aos extremos políticos nos anos 1930.'
        }
      }
    ]
  },

  // ===================== GEOGRAFIA =====================
  {
    id: 'cur_geo_biomas_clima',
    subject: 'Geografia',
    topicTitle: 'Biomas Brasileiros, Clima e Questões Ambientais',
    aliases: ['biomas brasileiros', 'biomas', 'cerrado', 'caatinga', 'amazonia', 'mata atlantica', 'pantanal', 'pampa', 'clima', 'el nino', 'ilha de calor', 'chuva acida', 'inversao termica', 'aquecimento global'],
    description: 'Domínios morfoclimáticos brasileiros, fenômenos climáticos urbanos e dinâmica de El Niño/La Niña.',
    lessons: [
      {
        stageTitle: 'Biomas Brasileiros (Domínios Morfoclimáticos)',
        description: 'Características de Amazônia, Cerrado, Caatinga, Mata Atlântica, Pantanal e Pampa.',
        xpReward: 50,
        flashcard: {
          topic: 'Cerrado vs Caatinga',
          question: 'Como diferenciar rapidamente o Cerrado da Caatinga em questões de Geografia e Ecologia?',
          answer: 'Cerrado ("savana brasileira"): clima tropical típico (verão chuvoso, inverno seco), solos ácidos, árvores de troncos retorcidos e casca grossa resistentes ao fogo natural ("caixa-d’água do Brasil"). Caatinga: único bioma EXCLUSIVAMENTE brasileiro, clima semiárido com plantas xerófitas (cactos, raízes profundas e perda de folhas).',
          explanation: 'O Cerrado concentra nascentes de grandes bacias (São Francisco, Tocantins-Araguaia e Paraná) e sofre forte avanço da soja.',
          keyTakeaway: 'Cerrado: troncos retorcidos / savana | Caatinga: exclusiva / semiárida'
        },
        multipleChoice: {
          topic: 'Vegetação da Amazônia',
          question: 'Apesar da floresta exuberante, a maior parte do solo amazônico é naturalmente pobre em nutrientes. O que sustenta a floresta?',
          options: [
            'Vulcanismo ativo contínuo na planície amazônica',
            'Ciclagem rápida da serapilheira (folhas e galhos decompostos na superfície por calor e umidade)',
            'Salinização diária trazida pelas marés do Pacífico',
            'Solo de terra roxa basáltica profunda em toda a região'
          ],
          fifthOption: 'Irrigação artificial alimentada por degelo glacial andino',
          correctIndex: 1,
          explanation: 'Desmatar a Amazônia interrompe a reciclagem de nutrientes da serapilheira, empobrecendo o solo rapidamente.'
        },
        match: {
          topic: 'Os 6 Biomas do Brasil',
          instruction: 'Associe cada bioma brasileiro à sua característica marcante:',
          pairs: [
            { left: 'Caatinga', right: 'Semiárido exclusivo do Brasil com plantas xerófitas' },
            { left: 'Mata Atlântica', right: 'Hotspot altamente devastado pela urbanização costeira' },
            { left: 'Pantanal', right: 'Maior planície alagável do mundo com pulso de cheias' },
            { left: 'Pampa', right: 'Campos sulinos planos sujeitos ao processo de arenização' }
          ],
          explanation: 'Na Mata Atlântica restam menos de 15% da cobertura original florestal.'
        },
        discursive: {
          topic: 'Rios Voadores da Amazônia',
          question: 'O que são os "rios voadores" originados na Amazônia e qual sua importância para o Sudeste e Centro-Oeste do Brasil?',
          referenceAnswer: 'São massas de ar carregadas de umidade gerada pela intensa evapotranspiração da Floresta Amazônica. Barradas pela Cordilheira dos Andes, seguem para o Centro-Oeste e Sudeste garantindo o regime de chuvas agrícolas e hidrelétricas.',
          expectedKeywords: ['umidade', 'evapotranspiração', 'andes', 'chuvas'],
          explanation: 'Desmatamento amazônico reduz a oferta hídrica em reservatórios do Sudeste.'
        }
      },
      {
        stageTitle: 'Clima Urbano & Problemas Atmosféricos',
        description: 'Ilhas de calor, inversão térmica, chuva ácida e aquecimento global.',
        xpReward: 65,
        flashcard: {
          topic: 'Ilha de Calor vs Inversão Térmica',
          question: 'Qual a diferença entre Ilha de Calor e Inversão Térmica nas grandes metrópoles?',
          answer: 'Ilha de Calor: centro urbano mais quente que a periferia devido a asfalto, concreto, verticalização e poucas áreas verdes. Inversão Térmica: fenômeno natural típico do inverno em que uma camada de ar frio fica presa sob ar quente, impedindo a dispersão de poluentes.',
          explanation: 'Árvores, parques e telhados verdes amenizam diretamente as ilhas de calor.',
          keyTakeaway: 'Ilha de Calor = centro + quente | Inversão Térmica = aprisiona poluentes no inverno'
        },
        multipleChoice: {
          topic: 'Chuva Ácida',
          question: 'Quais gases lançados principalmente pela queima de combustíveis fósseis reagem com a umidade atmosférica formando a chuva ácida?',
          options: [
            'Gás hélio e argônio nobre',
            'Óxidos de enxofre (SO₂) e óxidos de nitrogênio (NOx)',
            'Vapor d’água puro e gás oxigênio',
            'Clorofluorcarbonetos (CFCs) apenas'
          ],
          fifthOption: 'Gás argônio e vapor de nitrogênio puro',
          correctIndex: 1,
          explanation: 'SO₂ e NOx formam ácido sulfúrico e ácido nítrico, corroendo monumentos e acidificando solos e lagos.'
        },
        match: {
          topic: 'Fenômenos Climáticos',
          instruction: 'Associe cada fenômeno climático à sua causa ou efeito principal:',
          pairs: [
            { left: 'El Niño', right: 'Aquecimento das águas do Pacífico: seca no Norte/Nordeste e chuvas no Sul' },
            { left: 'La Niña', right: 'Resfriamento anormal do Pacífico: mais chuvas no Norte/Nordeste' },
            { left: 'Efeito Estufa agravado', right: 'Retenção excessiva de radiação infravermelha por CO₂ e CH₄' },
            { left: 'Protocolo de Montreal', right: 'Acordo global bem-sucedido que baniu CFCs protegendo a camada de ozônio' }
          ],
          explanation: 'Não confunda buraco na camada de ozônio (radiação UV / CFCs) com aquecimento global (gases estufa).'
        },
        discursive: {
          topic: 'Medidas contra Ilhas de Calor',
          question: 'Cite duas medidas urbanas concretas capazes de reduzir o efeito de ilha de calor nos centros das cidades.',
          referenceAnswer: 'Ampliar a arborização urbana e parques verdes (que aumentam sombreamento e evapotranspiração) e utilizar pisos permeáveis ou coberturas claras ("telhados brancos") que refletem mais radiação solar.',
          expectedKeywords: ['arborização', 'áreas verdes', 'permeáveis', 'refletem'],
          explanation: 'O albedo claro absorve muito menos calor do que o asfalto escuro.'
        }
      },
      {
        stageTitle: 'Relevo, Hidrografia & Recursos Hídricos',
        description: 'Bacias hidrográficas brasileiras, aquíferos e crise hídrica.',
        xpReward: 80,
        flashcard: {
          topic: 'Planaltos vs Planícies no Brasil',
          question: 'Por que o Brasil não possui dobramentos modernos (como os Andes) nem grandes terremotos?',
          answer: 'Porque o território brasileiro situa-se integralmente no centro estável da Placa Sul-Americana, possuindo relevo geologicamente antigo e desgastado formado por planaltos, depressões e planícies sedimentares.',
          explanation: 'Nos planaltos predomina a erosão; nas planícies predomina a sedimentação.',
          keyTakeaway: 'Brasil no centro da placa = relevo antigo e estável sem dobramentos modernos'
        },
        multipleChoice: {
          topic: 'Potencial Hidrelétrico',
          question: 'Por que a Bacia do Paraná concentra o maior aproveitamento hidrelétrico instalado do Brasil (como Itaipu)?',
          options: [
            'Por atravessar apenas planícies litorâneas de rios temporários',
            'Por correr sobre rios de planalto com grandes desníveis próximos aos centros industriais do Centro-Sul',
            'Por ser alimentada exclusivamente por degelo glacial dos Andes',
            'Por não sofrer interferência de períodos de estiagem'
          ],
          fifthOption: 'Por apresentar a menor área de bacia hidrográfica do país',
          correctIndex: 1,
          explanation: 'Rios de planalto com quedas d’água próximas à região de maior consumo urbano-industrial explicam o potencial.'
        },
        match: {
          topic: 'Hidrografia e Solo',
          instruction: 'Associe cada termo físico à sua definição geográfica:',
          pairs: [
            { left: 'Aquífero Guarani / Alter do Chão', right: 'Grandes reservatórios subterrâneos de água doce' },
            { left: 'Lixiviação', right: 'Lavagem dos nutrientes do solo causada por chuvas em terreno sem cobertura' },
            { left: 'Voçoroca', right: 'Erosão profunda que atinge o lençol freático formando crateras' },
            { left: 'Curvas de nível', right: 'Plantio acompanhando o relevo para conter erosão em encostas' }
          ],
          explanation: 'Plantar em curvas de nível reduz a velocidade da enxurrada e preserva a fertilidade.'
        },
        discursive: {
          topic: 'Rios de Planalto vs Planície',
          question: 'Qual a principal diferença de uso econômico entre um rio de planalto (como o Paraná) e um rio de planície (como grande parte do Amazonas)?',
          referenceAnswer: 'Rios de planalto possuem desníveis e cachoeiras ideais para geração de energia hidrelétrica; já rios de planície têm curso suave e plano, favorecendo naturalmente a navegação fluvial.',
          expectedKeywords: ['hidrelétrica', 'desníveis', 'planície', 'navegação'],
          explanation: 'Quando há eclusas, rios de planalto também permitem navegação superando barragens.'
        }
      }
    ]
  },
  {
    id: 'cur_geo_geopolitica_urbanizacao',
    subject: 'Geografia',
    topicTitle: 'Geopolítica, Globalização e Urbanização',
    aliases: ['geopolitica', 'globalizacao', 'urbanizacao', 'demografia', 'transicao demografica', 'blocos economicos', 'exodo rural', 'reforma agraria', 'matriz energetica'],
    description: 'Redes da globalização, blocos econômicos, transição demográfica brasileira e problemas urbanos.',
    lessons: [
      {
        stageTitle: 'Globalização, Blocos Econômicos & Fluxos',
        description: 'Divisão Internacional do Trabalho (DIT), blocos comerciais e xenofobia.',
        xpReward: 50,
        flashcard: {
          topic: 'Globalização Assimétrica',
          question: 'Como a Globalização organiza a Nova Divisão Internacional do Trabalho (DIT)?',
          answer: 'Países centrais concentram pesquisa, patentes, tecnologia e finanças de alto valor agregado; países emergentes recebem filiais industriais ("fábricas globais"); países periféricos seguem exportando commodities agrícolas e minerais.',
          explanation: 'A globalização integra capitais e informação em tempo real, mas acentua desigualdades regionais.',
          keyTakeaway: 'Centro = P&D e patentes | Periferia = commodities e mão de obra barata'
        },
        multipleChoice: {
          topic: 'Níveis de Integração Econômica',
          question: 'Qual é o bloco econômico de integração mais profunda do mundo atual, contando com livre circulação de pessoas, mercadorias, serviços e moeda única (Euro) em parte dos membros?',
          options: [
            'NAFTA / USMCA',
            'União Europeia',
            'APEC',
            'BRICS'
          ],
          fifthOption: 'OPEP',
          correctIndex: 1,
          explanation: 'A União Europeia atingiu o estágio de União Econômica e Monetária.'
        },
        match: {
          topic: 'Estágios dos Blocos Econômicos',
          instruction: 'Associe cada bloco ou estágio à sua característica:',
          pairs: [
            { left: 'Zona de Livre Comércio', right: 'Redução de tarifas internas entre os membros (ex: USMCA)' },
            { left: 'União Aduaneira (ex: Mercosul)', right: 'Tarifa Externa Comum (TEC) aplicada a países de fora' },
            { left: 'Mercado Comum', right: 'Livre circulação de bens, capitais e trabalhadores' },
            { left: 'Commodities', right: 'Matérias-primas padronizadas negociadas em bolsas globais' }
          ],
          explanation: 'O BRICS não é um bloco comercial aduaneiro formal, mas um grupo de articulação geopolítica e financeira.'
        },
        discursive: {
          topic: 'Fuga de Cérebros (Brain Drain)',
          question: 'O que é "fuga de cérebros" no mundo globalizado e qual impacto ela traz aos países em desenvolvimento?',
          referenceAnswer: 'É a emigração de profissionais altamente qualificados (cientistas, engenheiros, médicos) para países desenvolvidos em busca de melhores salários e infraestrutura, reduzindo a capacidade de inovação científica do país de origem.',
          expectedKeywords: ['qualificados', 'emigração', 'desenvolvidos', 'inovação'],
          explanation: 'Investir em ciência, bolsas e indústria tecnológica ajuda a reter talentos locais.'
        }
      },
      {
        stageTitle: 'Demografia & Transição Demográfica Brasileira',
        description: 'Queda da fecundidade, envelhecimento da pirâmide etária e bônus demográfico.',
        xpReward: 65,
        flashcard: {
          topic: 'Envelhecimento Populacional no Brasil',
          question: 'Como mudou a pirâmide etária brasileira nas últimas décadas e qual desafio ela cria?',
          answer: 'A base estreitou-se pela queda acentuada da taxa de natalidade/fecundidade (urbanização, escolaridade feminina e contraceptivos) e o topo alargou-se pelo aumento da expectativa de vida. Isso pressiona os sistemas previdenciário e de saúde.',
          explanation: 'Com menos jovens entrando no mercado de trabalho frente a mais idosos, encerra-se o bônus demográfico.',
          keyTakeaway: 'Base estreita (menos filhos) + Topo largo (maior longevidade)'
        },
        multipleChoice: {
          topic: 'Bônus Demográfico',
          question: 'O que caracteriza o chamado "bônus demográfico" (ou janela demográfica) de um país?',
          options: [
            'Predomínio absoluto de idosos aposentados acima de 70 anos',
            'Proporção elevada de população economicamente ativa (adultos) frente a dependentes (crianças e idosos)',
            'Crescimento vegetativo negativo com despovoamento rural imediato',
            'Entrada massiva de imigrantes europeus no século XIX'
          ],
          fifthOption: 'Redução abrupta da expectativa de vida abaixo de 50 anos',
          correctIndex: 1,
          explanation: 'Quando há muitos adultos produtivos e menos dependentes, o país tem oportunidade histórica de crescer se investir em educação e emprego.'
        },
        match: {
          topic: 'Indicadores Demográficos',
          instruction: 'Associe cada conceito populacional à sua definição:',
          pairs: [
            { left: 'Crescimento vegetativo (natural)', right: 'Diferença entre taxa de natalidade e taxa de mortalidade' },
            { left: 'Taxa de fecundidade', right: 'Média de filhos por mulher em idade fértil' },
            { left: 'Êxodo rural', right: 'Migração intensa do campo para as cidades (1950–1980)' },
            { left: 'Migração pendular', right: 'Deslocamento diário casa-trabalho entre cidades vizinhas' }
          ],
          explanation: 'A taxa de reposição populacional gira em torno de 2,1 filhos por mulher; o Brasil já está abaixo dela.'
        },
        discursive: {
          topic: 'Impacto na Previdência',
          question: 'Por que o estreitamento da base e o alargamento do topo da pirâmide etária desafiam a Previdência Social?',
          referenceAnswer: 'Porque diminui a proporção de jovens trabalhadores contribuindo para o sistema enquanto aumenta o número de aposentados recebendo benefícios por mais tempo devido à maior expectativa de vida.',
          expectedKeywords: ['menos contribuintes', 'mais aposentados', 'expectativa de vida', 'previdência'],
          explanation: 'Exige políticas de emprego formal, produtividade e sustentabilidade previdenciária.'
        }
      },
      {
        stageTitle: 'Urbanização Brasileira, Gentrificação & Conurbação',
        description: 'Macrocefalia urbana, periferização e hierarquia das cidades.',
        xpReward: 80,
        flashcard: {
          topic: 'Conurbação e Gentrificação',
          question: 'Qual a diferença entre Conurbação e Gentrificação no espaço urbano?',
          answer: 'Conurbação é a união física das manchas urbanas de dois ou mais municípios vizinhos pelo crescimento (formando regiões metropolitanas). Gentrificação é a revalorização imobiliária de um bairro popular, encarecendo custos e expulsando os antigos moradores.',
          explanation: 'A urbanização brasileira foi acelerada e desordenada, gerando déficit habitacional e segregação socioespacial.',
          keyTakeaway: 'Conurbação = cidades se unem | Gentrificação = encarecimento expulsa moradores'
        },
        multipleChoice: {
          topic: 'Segregação Socioespacial',
          question: 'Qual fenômeno explica a ocupação de áreas periféricas sem saneamento ou encostas de risco pela população de baixa renda nas metrópoles brasileiras?',
          options: [
            'Descentralização plena da renda nacional',
            'Especulação imobiliária encarecendo os bairros centrais com infraestrutura',
            'Política de reflorestamento obrigatório dos centros históricos',
            'Extinção da migração interna no século XX'
          ],
          fifthOption: 'Distribuição gratuita de lotes urbanizados próximos aos centros financeiros',
          correctIndex: 1,
          explanation: 'A especulação imobiliária concentra infraestrutura nas áreas caras e empurra famílias pobres para periferias e áreas de risco.'
        },
        match: {
          topic: 'Conceitos Urbanos',
          instruction: 'Associe cada termo urbano ao seu significado:',
          pairs: [
            { left: 'Metropolização / Conurbação', right: 'Fusão física entre cidades formando região metropolitana' },
            { left: 'Gentrificação', right: 'Enobrecimento de área antiga substituindo moradores originais' },
            { left: 'Macrocefalia urbana', right: 'Concentração desproporcional de população e serviços em poucas metrópoles' },
            { left: 'Cidade global', right: 'Metrópole com influência financeira e decisória em escala planetária' }
          ],
          explanation: 'São Paulo é classificada como cidade global alfa no Brasil.'
        },
        discursive: {
          topic: 'Causas da Urbanização Acelerada',
          question: 'Explique dois fatores que impulsionaram o rápido êxodo rural brasileiro entre as décadas de 1950 e 1980.',
          referenceAnswer: 'De um lado, a mecanização agrícola e a concentração fundiária no campo reduziram empregos rurais; de outro, a industrialização concentrada no Sudeste atraiu trabalhadores para as cidades.',
          expectedKeywords: ['mecanização', 'concentração fundiária', 'industrialização', 'empregos'],
          explanation: 'Em cerca de 40 anos, o Brasil passou de país majoritariamente rural para mais de 80% urbano.'
        }
      }
    ]
  },

  // ===================== LÍNGUA PORTUGUESA & LITERATURA & REDAÇÃO =====================
  {
    id: 'cur_port_crase_regencia',
    subject: 'Língua Portuguesa',
    topicTitle: 'Crase, Regência Verbal e Concordância',
    aliases: ['crase', 'regencia verbal', 'regencia nominal', 'concordancia verbal', 'concordancia nominal', 'assistir', 'implicar', 'visar', 'aspirar', 'lingua portuguesa'],
    description: 'Casos proibidos, obrigatórios e facultativos da crase, verbos de dupla regência e concordância culta.',
    lessons: [
      {
        stageTitle: 'Emprego da Crase (Obrigatório, Proibido e Facultativo)',
        description: 'Teste da troca por masculino, locuções femininas e regra "Até Maria Minha".',
        xpReward: 50,
        flashcard: {
          topic: 'Regras de Ouro da Crase',
          question: 'Qual o teste prático da crase e quais são os 3 casos facultativos?',
          answer: 'Crase é a fusão da preposição "a" + artigo feminino "a(s)". Teste: troque a palavra feminina por um masculino correlato — se virar "AO", usa-se crase ("Fui à escola" ↔ "Fui ao colégio"). Facultativa ("Até Maria Minha"): após "até", antes de nome próprio feminino ("a/à Maria") e antes de possessivo feminino singular ("a/à minha mãe").',
          explanation: 'JAMAIS ocorre crase antes de verbos, palavras masculinas, artigo "uma" ou expressões repetidas (dia a dia).',
          keyTakeaway: 'Virou AO no masculino? Tem crase! | Facultativa: Até Maria Minha'
        },
        multipleChoice: {
          topic: 'Uso Correto da Crase',
          question: 'Em qual alternativa o emprego do acento grave indicativo de crase está rigorosamente CORRETO?',
          options: [
            'O aluno começou à estudar para o ENEM cedo.',
            'Entregamos os certificados à todos os participantes.',
            'Refiro-me às regras discutidas na reunião de ontem.',
            'Ele faz caminhadas à pé todas as manhãs.'
          ],
          fifthOption: 'Esta é a prova à qual não me referi ainda ontem à ela.',
          correctIndex: 2,
          explanation: 'Quem se refere, refere-se A algo + "as regras" = às regras. Antes de verbo ("estudar"), pronome indefinido ("todos") ou palavra masculina ("pé") é proibido.'
        },
        match: {
          topic: 'Casos de Crase',
          instruction: 'Associe cada frase à regra que justifica o uso ou a proibição da crase:',
          pairs: [
            { left: 'Sairemos às pressas / à noite', right: 'Obrigatória em locuções adverbiais femininas' },
            { left: 'Cara a cara / Dia a dia', right: 'Proibida entre palavras repetidas' },
            { left: 'Disposto a colaborar', right: 'Proibida antes de verbo no infinitivo' },
            { left: 'Caminhou até a/à praça', right: 'Facultativa após a preposição "até"' }
          ],
          explanation: 'Com horas exatas determinadas ("às 14 horas"), a crase também é obrigatória.'
        },
        discursive: {
          topic: 'Crase com Nomes de Lugares',
          question: 'Explique usando a regra mnemônica por que escrevemos "Vou à Bahia" (com crase), mas "Vou a Curitiba" (sem crase).',
          referenceAnswer: 'Pelo macete "Se vou A e volto DA, crase há; se volto DE, crase pra quê?": quem volta, volta DA Bahia (exige artigo feminino → usa crase); quem volta, volta DE Curitiba (sem artigo → sem crase).',
          expectedKeywords: ['volto da', 'volto de', 'artigo', 'preposição'],
          explanation: 'Se especificar Curitiba ("Vou à bela Curitiba"), o artigo passa a existir e a crase se torna obrigatória.'
        }
      },
      {
        stageTitle: 'Regência Verbal de Alta Incidência',
        description: 'Assistir, Visar, Aspirar, Implicar, Esquecer-se e Preferir na norma padrão.',
        xpReward: 65,
        flashcard: {
          topic: 'Verbos Críticos de Regência',
          question: 'Como mudam a regência e o sentido dos verbos Assistir, Aspirar e Implicar?',
          answer: 'ASSISTIR (ver/presenciar) = VTI com "a" ("Assistiu AO filme"). ASPIRAR (almejar) = VTI com "a" ("Aspirava AO cargo"); (cheirar) = VTD ("Aspirou o ar"). IMPLICAR (acarretar) = VTD sem "em" ("O erro implica demissão").',
          explanation: '"Preferir" exige "a" e rejeita "do que" ou intensificadores ("Prefiro estudar a dormir").',
          keyTakeaway: 'Assistiu AO jogo | Implica resultado (sem "em")'
        },
        multipleChoice: {
          topic: 'Regência na Norma Culta',
          question: 'Assinale a frase que obedece integralmente à regência verbal padrão:',
          options: [
            'A mudança de horário implica em novos gastos operacionais.',
            'Nós assistimos o debate científico na televisão ontem.',
            'Prefiro ler livros impressos do que textos longos na tela.',
            'O estudante sempre aspirou ao curso de Engenharia Civil.'
          ],
          fifthOption: 'Chegamos no auditório principal antes da palestra começar.',
          correctIndex: 3,
          explanation: 'Aspirar no sentido de desejar/almejar é VTI com preposição "a" ("aspirou ao"). Os demais erram "implica em", "assistir o" (sem preposição) e "preferir do que".'
        },
        match: {
          topic: 'Pares de Regência',
          instruction: 'Associe cada verbo à sua construção correta na norma culta:',
          pairs: [
            { left: 'Esqueci-me ___ caderno', right: 'Exige "do" por estar acompanhado de pronome (-me)' },
            { left: 'Esqueci ___ caderno', right: 'Objeto direto sem preposição (não pronominal)' },
            { left: 'Obedeceu ___ regulamento', right: 'VTI com preposição "a" (ao regulamento)' },
            { left: 'O trabalho visa ___ bem comum', right: 'Sentido de objetivar exige "a" (ao bem comum)' }
          ],
          explanation: 'Obedecer e desobedecer são sempre transitivos indiretos com a preposição "a".'
        },
        discursive: {
          topic: 'Verbo Implicar e Verbo Visar',
          question: 'Corrija a frase: "Faltar às aulas implica em reprovação, pois o regimento visa o bom desempenho."',
          referenceAnswer: 'Forma correta: "Faltar às aulas implica reprovação, pois o regimento visa ao bom desempenho." ("Implicar" no sentido de acarretar não leva "em", e "visar" no sentido de ter como objetivo exige "a").',
          expectedKeywords: ['implica reprovação', 'sem em', 'visa ao', 'objetivo'],
          explanation: 'Dois erros clássicos de regência frequentemente cobrados juntos em vestibulares.'
        }
      },
      {
        stageTitle: 'Concordância Verbal & Figuras de Linguagem',
        description: 'Verbos impessoais (haver/fazer), sujeito posposto e figuras semânticas.',
        xpReward: 80,
        flashcard: {
          topic: 'Verbo Haver vs Existir',
          question: 'Qual a regra de concordância dos verbos "haver" (no sentido de existir) e "fazer" (indicando tempo decorrido)?',
          answer: 'São IMPESSOAIS (sem sujeito) e ficam SEMPRE na 3ª pessoa do SINGULAR: "Havia muitas questões", "Faz dois anos". Já o verbo "existir" é pessoal e concorda normalmente: "Existiam muitas questões".',
          explanation: 'Em locuções verbais, o verbo auxiliar herda a impessoalidade: "Deve haver soluções".',
          keyTakeaway: 'Haver (existir) e Fazer (tempo) = sempre no SINGULAR'
        },
        multipleChoice: {
          topic: 'Concordância Padrão',
          question: 'Qual alternativa apresenta concordância verbal correta segundo a gramática normativa?',
          options: [
            'Fazem cinco meses que iniciamos o projeto técnico.',
            'Houveram debates produtivos na feira de ciências.',
            'Alugam-se apartamentos mobiliados perto do campus.',
            'Deve existirem motivos claros para essa decisão.'
          ],
          fifthOption: 'Trata-se de questões urgentes que exigem atenção imediata.',
          correctIndex: 2,
          explanation: 'Em "Alugam-se apartamentos", "se" é partícula apassivadora ("Apartamentos são alugados"), logo o verbo concorda no plural.'
        },
        match: {
          topic: 'Figuras de Linguagem no ENEM',
          instruction: 'Associe cada figura de linguagem ao seu recurso expressivo:',
          pairs: [
            { left: 'Metáfora', right: 'Comparação implícita por transferência de sentido ("tempo é ouro")' },
            { left: 'Metonímia', right: 'Substituição por proximidade ("ler Machado de Assis", "tomar um copo")' },
            { left: 'Antítese', right: 'Aproximação de termos de sentidos opostos ("claro e escuro")' },
            { left: 'Eufemismo', right: 'Suavização de expressão desagradável ("partiu desta para melhor")' }
          ],
          explanation: 'Figuras de linguagem costumam ser cobradas na interpretação de poemas, crônicas e tirinhas.'
        },
        discursive: {
          topic: 'Voz Passiva Sintética vs Indeterminação',
          question: 'Por que escrevemos "Vendem-se casas" (plural), mas "Precisa-se de técnicos" (singular)?',
          referenceAnswer: 'Em "Vendem-se casas" (VTD + se), "casas" é sujeito paciente, levando o verbo ao plural. Em "Precisa-se de técnicos" (VTI com preposição "de"), "se" é índice de indeterminação do sujeito, mantendo o verbo obrigatoriamente no singular.',
          expectedKeywords: ['sujeito paciente', 'indeterminação', 'preposição', 'singular'],
          explanation: 'A presença da preposição antes do termo impede que ele funcione como sujeito paciente.'
        }
      }
    ]
  },
  {
    id: 'cur_lit_escolas_literarias',
    subject: 'Literatura',
    topicTitle: 'Escolas Literárias Brasileiras (Barroco ao Modernismo)',
    aliases: ['literatura', 'escolas literarias', 'barroco', 'arcadismo', 'romantismo', 'realismo', 'machado de assis', 'modernismo', 'semana de 1922', 'semana de arte moderna', 'carlos drummond', 'clarice lispector'],
    description: 'Do Barroco de Gregório de Matos ao Realismo machadiano e as três gerações modernistas.',
    lessons: [
      {
        stageTitle: 'Barroco, Arcadismo & Romantismo',
        description: 'Dualismo barroco, bucolismo árcade e gerações românticas brasileiras.',
        xpReward: 50,
        flashcard: {
          topic: 'Barroco vs Arcadismo',
          question: 'Como distinguir rapidamente o Barroco (Séc. XVII) do Arcadismo (Séc. XVIII)?',
          answer: 'Barroco: conflito espiritual/dualismo (fé × razão, pecado × salvação), linguagem rebuscada com antíteses e paradoxos (Gregório de Matos, Pe. Vieira). Arcadismo: busca de simplicidade, natureza bucólica (Fugere Urbem, Carpe Diem), equilíbrio racional (Cláudio Manuel da Costa, Tomás Antônio Gonzaga).',
          explanation: 'Os árcades mineiros participaram ativamente da Inconfidência Mineira.',
          keyTakeaway: 'Barroco = conflito e exagero | Arcadismo = simplicidade e natureza'
        },
        multipleChoice: {
          topic: 'Gerações do Romantismo no Brasil',
          question: 'Qual característica marca a 1ª Geração Romântica Brasileira representada por Gonçalves Dias e José de Alencar?',
          options: [
            'Pessimismo boêmio e morbidez noturna do mal-do-século',
            'Nacionalismo ufanista com idealização do indígena como herói nacional',
            'Denúncia social abolicionista em tom épico condoreiro',
            'Análise psicológica irônica da burguesia carioca'
          ],
          fifthOption: 'Valorização do cientificismo naturalista e do determinismo biológico',
          correctIndex: 1,
          explanation: 'A 1ª geração buscou construir identidade nacional após a Independência exaltando a natureza e o indígena.'
        },
        match: {
          topic: 'Três Gerações Românticas',
          instruction: 'Associe cada geração ou escola ao seu destaque:',
          pairs: [
            { left: '1ª Geração Romântica', right: 'Nacionalismo e indianismo (Gonçalves Dias, José de Alencar)' },
            { left: '2ª Geração ("Mal do Século")', right: 'Subjetivismo extremo e escapismo na morte (Álvares de Azevedo)' },
            { left: '3ª Geração (Condoreirismo)', right: 'Poesia social abolicionista (Castro Alves — "Navio Negreiro")' },
            { left: 'Gregório de Matos ("Boca do Inferno")', right: 'Sátira e lírica religiosa do Barroco baiano' }
          ],
          explanation: 'Castro Alves antecipou preocupações sociais que ganhariam força no Realismo.'
        },
        discursive: {
          topic: 'Carpe Diem e Fugere Urbem',
          question: 'O que significam os lemas latinos árcades "Fugere Urbem" e "Carpe Diem"?',
          referenceAnswer: '"Fugere Urbem" significa fugir da cidade tumultuada para viver em harmonia com a natureza simples do campo; "Carpe Diem" significa aproveitar o momento presente com equilíbrio diante da brevidade da vida.',
          expectedKeywords: ['fugir da cidade', 'natureza', 'aproveitar', 'presente'],
          explanation: 'Expressam o ideal neoclássico de vida serena sem os tormentos barrocos.'
        }
      },
      {
        stageTitle: 'Realismo, Machado de Assis & Naturalismo',
        description: 'Psicologia humana, narrador não confiável, determinismo e crítica social.',
        xpReward: 65,
        flashcard: {
          topic: 'Realismo Machadiano vs Naturalismo',
          question: 'Qual a diferença de foco entre o Realismo de Machado de Assis e o Naturalismo de Aluísio Azevedo?',
          answer: 'Realismo (Machado): análise psicológica profunda, ironia fina, crítica à hipocrisia da elite carioca e narrador parcial/ambíguo (ex: Dom Casmurro, Memórias Póstumas). Naturalismo (O Cortiço): foco no coletivo e determinismo biológico/social, comparando instintos humanos aos animais.',
          explanation: 'Em "Memórias Póstumas de Brás Cubas", um defunto-autor rompe o tempo linear para expor vaidades humanas.',
          keyTakeaway: 'Machado = psicologia e ironia | Naturalismo = determinismo e coletivo'
        },
        multipleChoice: {
          topic: 'Narrador em Dom Casmurro',
          question: 'Por que a crítica literária moderna destaca a ambiguidade da suposta traição de Capitu em "Dom Casmurro"?',
          options: [
            'Porque Bentinho apresenta documentos oficiais de cartório provando a culpa',
            'Porque toda a narrativa parte da memória unilateral e ciumenta de um narrador não confiável (Bentinho)',
            'Porque Capitu confessa o fato no último capítulo do romance',
            'Porque Machado adotou o estilo romântico idealizado sem conflitos'
          ],
          fifthOption: 'Porque o autor inseriu uma nota explicativa revelando o veredito final',
          correctIndex: 1,
          explanation: 'O leitor conhece apenas a perspectiva enviesada de Bentinho adulto e ressentido, gerando dúvida permanente.'
        },
        match: {
          topic: 'Autores da Segunda Metade do Séc. XIX',
          instruction: 'Associe cada obra ou conceito ao seu movimento literário:',
          pairs: [
            { left: 'Memórias Póstumas de Brás Cubas', right: 'Inaugura o Realismo brasileiro (1881) com ironia e metalinguagem' },
            { left: 'O Cortiço (Aluísio Azevedo)', right: 'Romance naturalista onde o meio condiciona o comportamento' },
            { left: 'Parnasianismo', right: 'Poesia descritiva ("arte pela arte") e rigor métrico em sonetos' },
            { left: 'Pré-Modernismo (Euclides / Lima Barreto)', right: 'Retrato crítico do sertão e dos subúrbios brasileiros' }
          ],
          explanation: 'Euclides da Cunha ("Os Sertões") e Lima Barreto denunciaram exclusões sociais ignoradas pela República.'
        },
        discursive: {
          topic: 'Determinismo em O Cortiço',
          question: 'Como o conceito científico de determinismo (meio, raça e momento histórico) influencia os personagens do romance naturalista "O Cortiço"?',
          referenceAnswer: 'Na obra, o próprio cortiço funciona como um organismo vivo que molda e degrada o comportamento dos moradores, retratados sob forte influência dos instintos e das condições precárias do meio.',
          expectedKeywords: ['meio', 'comportamento', 'instintos', 'organismo'],
          explanation: 'O Naturalismo aplicou ideias positivistas e darwinistas sociais diretamente à ficção.'
        }
      },
      {
        stageTitle: 'Modernismo Brasileiro (1922, 1930 e 1945)',
        description: 'Semana de 22, Oswald de Andrade, geração regionalista de 30 e Drummond.',
        xpReward: 80,
        flashcard: {
          topic: 'Três Fases do Modernismo',
          question: 'Quais são os focos principais das três gerações do Modernismo no Brasil?',
          answer: '1ª Fase (1922–30, Heroica): ruptura radical, verso livre, humor, fala brasileira e Antropofagia (Mário e Oswald de Andrade). 2ª Fase (1930–45): consolidação social, Romance de 30 regionalista (Graciliano Ramos, Rachel de Queiroz) e poesia filosófico-social (Drummond, Cecília Meireles). 3ª Fase (1945+): experimentação formal e psicológica (Clarice Lispector, Guimarães Rosa).',
          explanation: 'Antropofagia cultural significa "devorar" referências estrangeiras e digeri-las de modo autenticamente brasileiro.',
          keyTakeaway: '1922: Ruptura | 1930: Social/Regional | 1945: Intimismo/Linguagem'
        },
        multipleChoice: {
          topic: 'Romance de 30 (2ª Geração)',
          question: 'O romance "Vidas Secas", de Graciliano Ramos, exemplifica a prosa modernista de 1930 por abordar:',
          options: [
            'Aventuras cavalheirescas europeias em linguagem arcaica',
            'A seca nordestina, a exclusão social e a desumanização do retirante Fabiano em estilo seco e objetivo',
            'Sonetos parnasianos sobre deuses mitológicos gregos',
            'Romances urbanos de salão sem preocupação social'
          ],
          fifthOption: 'Autos religiosos moralizantes escritos em versos latinos',
          correctIndex: 1,
          explanation: 'O Romance de 30 trouxe forte denúncia das desigualdades regionais brasileiras e da exploração trabalhista.'
        },
        match: {
          topic: 'Autores Modernistas',
          instruction: 'Associe cada autor modernista à sua marca inconfundível:',
          pairs: [
            { left: 'Oswald de Andrade', right: 'Poema-piada, Manifesto Antropófago e crítica irreverente' },
            { left: 'Carlos Drummond de Andrade', right: 'Poesia social, existencial e cotidiana ("No meio do caminho")' },
            { left: 'Clarice Lispector', right: 'Fluxo de consciência e epifanias íntimas do cotidiano' },
            { left: 'Guimarães Rosa', right: 'Neologismos e reinvenção poética do sertão ("Grande Sertão: Veredas")' }
          ],
          explanation: 'A Semana de Arte Moderna de 1922 marcou a libertação estética frente ao academicismo parnasiano.'
        },
        discursive: {
          topic: 'Antropofagia Cultural',
          question: 'O que propunha o Manifesto Antropófago de Oswald de Andrade em relação à cultura europeia e indígena?',
          referenceAnswer: 'Propunha não copiar passivamente a arte europeia nem isolar o Brasil, mas sim "deglutir" criticamente as vanguardas externas misturando-as às raízes brasileiras para criar uma arte original e autônoma.',
          expectedKeywords: ['deglutir', 'europeia', 'brasileira', 'original'],
          explanation: '"Tupi or not tupi, that is the question" sintetiza com humor essa fusão cultural.'
        }
      }
    ]
  },
  {
    id: 'cur_redacao_enem',
    subject: 'Redação ENEM',
    topicTitle: 'Redação ENEM: Estrutura, Coesão e 5 Competências',
    aliases: ['redacao enem', 'redacao', 'competencia 5', 'proposta de intervencao', 'repertorio sociocultural', 'coesao', 'tese', 'dissertativo argumentativo'],
    description: 'Projeto de texto estratégico, conectivos interparágrafos, repertório legitimado e os 5 elementos da C5.',
    lessons: [
      {
        stageTitle: 'Competências 1, 2 e 3 (Tema, Repertório & Projeto)',
        description: 'Leitura atenta da frase-tema, construção da tese e repertório produtivo.',
        xpReward: 50,
        flashcard: {
          topic: 'Repertório Legitimado, Pertinente e Produtivo',
          question: 'O que diferencia um repertório sociocultural "produtivo" de um repertório apenas "decorado/solto" na Competência 2?',
          answer: 'Para alcançar 200 pontos na C2, o repertório precisa ser: 1) Legitimado (área do conhecimento: filósofo, lei, livro, dado histórico); 2) Pertinente ao tema; 3) Produtivo — conectado explicitamente à argumentação e à tese, e não apenas jogado no início do parágrafo.',
          explanation: 'A frase-tema deve ter TODOS os seus núcleos conceituais contemplados para evitar tangenciamento.',
          keyTakeaway: 'Repertório nota 1000 = Legitimado + Pertinente + Produtivo na tese'
        },
        multipleChoice: {
          topic: 'Matriz de Referência do ENEM',
          question: 'Qual competência avalia se o participante selecionou, relacionou, organizou e interpretou informações em defesa de um ponto de vista (projeto de texto)?',
          options: [
            'Competência 1',
            'Competência 2',
            'Competência 3',
            'Competência 5'
          ],
          fifthOption: 'Competência 4',
          correctIndex: 2,
          explanation: 'C1 = norma culta; C2 = tema/tipo/repertório; C3 = projeto de texto e argumentação; C4 = coesão; C5 = intervenção.'
        },
        match: {
          topic: 'As 5 Competências do ENEM',
          instruction: 'Associe cada competência do ENEM ao critério avaliado:',
          pairs: [
            { left: 'Competência 1', right: 'Domínio da norma padrão (ortografia, pontuação, crase)' },
            { left: 'Competência 2', right: 'Compreensão do tema, tipo dissertativo e repertório' },
            { left: 'Competência 3', right: 'Projeto de texto estratégico e desenvolvimento de argumentos' },
            { left: 'Competência 4', right: 'Coesão por conectivos e referenciação sem repetições' }
          ],
          explanation: 'Cada competência vale até 200 pontos, somando até 1.000 pontos no total.'
        },
        discursive: {
          topic: 'Risco de Tangenciar o Tema',
          question: 'Se o tema for "Desafios para a valorização de comunidades quilombolas no Brasil", por que falar apenas sobre racismo em geral gera nota baixa na Competência 2?',
          referenceAnswer: 'Porque configura tangenciamento do tema: deixa de abordar o recorte específico exigido pela frase-tema ("comunidades quilombolas" e seus "desafios de valorização").',
          expectedKeywords: ['tangenciamento', 'recorte específico', 'quilombolas', 'frase-tema'],
          explanation: 'Sublinhe cada palavra-chave do comando da proposta antes de iniciar o rascunho.'
        }
      },
      {
        stageTitle: 'Competência 4 (Coesão) & Parágrafo Argumentativo',
        description: 'Operadores argumentativos inter e intraparágrafos e estrutura D1/D2.',
        xpReward: 65,
        flashcard: {
          topic: 'Operadores Interparágrafos',
          question: 'Como garantir pontuação máxima na Competência 4 usando operadores argumentativos?',
          answer: 'Use conectivos expressivos no INÍCIO de pelo menos dois parágrafos (ex: "Em primeira análise..." em D1, "Ademais..." em D2 e "Portanto..." na Conclusão) e evite repetir palavras próximas utilizando pronomes e sinônimos ("essa problemática", "tal cenário").',
          explanation: 'Conectar ideias dentro de cada parágrafo (entre períodos) é igualmente obrigatório na C4.',
          keyTakeaway: 'C4 = conectivo interparágrafo (D2/Conclusão) + intraparágrafo sem repetições'
        },
        multipleChoice: {
          topic: 'Coesão Argumentativa',
          question: 'Qual sequência de conectivos articula corretamente Desenvolvimento 1, acréscimo de argumento em Desenvolvimento 2 e Conclusão?',
          options: [
            'Portanto / Contudo / Primeiramente',
            'Em primeiro plano / Outrossim (ou Ademais) / Portanto',
            'Logo / Entretanto / Dessa forma',
            'Todavia / Logo / Antes de tudo'
          ],
          fifthOption: 'Contudo / Todavia / Primeiramente',
          correctIndex: 1,
          explanation: '"Em primeiro plano" abre o primeiro argumento, "Ademais/Outrossim" soma o segundo e "Portanto" conclui.'
        },
        match: {
          topic: 'Estrutura do Desenvolvimento (D1/D2)',
          instruction: 'Associe cada parte do parágrafo de desenvolvimento à sua função:',
          pairs: [
            { left: 'Tópico frasal', right: 'Primeira frase anunciando a ideia central daquele parágrafo' },
            { left: 'Fundamentação com repertório', right: 'Uso de dado, lei ou pensador comprovando o argumento' },
            { left: 'Análise crítica / Consequência', right: 'Explicação autoral conectando causa ao impacto social' },
            { left: 'Operador conclusivo (Logo/Portanto)', right: 'Introduz a proposta de intervenção no último parágrafo' }
          ],
          explanation: 'Um desenvolvimento completo possui tópico frasal, repertório produtivo e fechamento crítico.'
        },
        discursive: {
          topic: 'Conectivo de Oposição vs Soma',
          question: 'Se em D1 você apresentou uma causa estatal do problema e em D2 quer apresentar uma segunda causa complementar ligada à escola, por que NÃO deve iniciar D2 com "Entretanto"?',
          referenceAnswer: 'Porque "Entretanto" indica oposição/contraste. Quando os dois parágrafos somam causas que reforçam a mesma tese, deve-se usar um conectivo de adição/soma como "Ademais" ou "Além disso".',
          expectedKeywords: ['oposição', 'adição', 'ademais', 'mesma direção'],
          explanation: 'Erro no sentido lógico do conectivo reduz diretamente a nota na Competência 4.'
        }
      },
      {
        stageTitle: 'Competência 5 (Os 5 Elementos da Intervenção)',
        description: 'Agente, Ação, Meio/Modo, Detalhamento e Efeito com respeito aos Direitos Humanos.',
        xpReward: 80,
        flashcard: {
          topic: 'Fórmula dos 200 Pontos na C5',
          question: 'Quais são os 5 elementos obrigatórios da Proposta de Intervenção na Redação ENEM?',
          answer: '1) Agente (quem faz — ex: Ministério da Educação); 2) Ação (o que faz — ex: deve ampliar); 3) Meio/Modo ("por meio de..."); 4) Detalhamento (explicação extra ou exemplo de qualquer elemento anterior); 5) Efeito/Finalidade ("a fim de..."), respeitando os Direitos Humanos.',
          explanation: 'Cada elemento completo vale 40 pontos (5 × 40 = 200 pontos). Evite agentes vagos como "a sociedade" sem especificar quem executa.',
          keyTakeaway: 'Agente + Ação + Meio + Detalhamento + Finalidade = 200 pts'
        },
        multipleChoice: {
          topic: 'Identificação dos Elementos da C5',
          question: 'Na frase "O Ministério da Educação deve capacitar docentes, por meio de oficinas presenciais e cursos virtuais, para combater o bullying", qual elemento ainda precisa de reforço para garantir 200 pontos?',
          options: [
            'Agente',
            'Meio/Modo',
            'Finalidade/Efeito',
            'Detalhamento explicativo (ex: explicando quem é o agente ou detalhando as oficinas)'
          ],
          fifthOption: 'Ação interventiva concreta',
          correctIndex: 3,
          explanation: 'Há Agente (MEC), Ação (capacitar), Meio (por meio de oficinas...) e Finalidade (para combater), faltando um detalhamento claro entre travessões ou aposto.'
        },
        match: {
          topic: 'Marcadores da Conclusão',
          instruction: 'Associe cada marcador linguístico ao elemento da Competência 5 que ele evidencia:',
          pairs: [
            { left: 'Ministério / Poder Público (Agente)', right: 'Responde quem executará a medida proposta' },
            { left: 'Por meio de / Mediante (Meio)', right: 'Responde como a ação será viabilizada na prática' },
            { left: 'A fim de / Com o fito de (Efeito)', right: 'Responde para que a intervenção está sendo proposta' },
            { left: '— órgão responsável por... — (Detalhamento)', right: 'Acrescenta informação explicativa ou exemplificação concreta' }
          ],
          explanation: 'Usar travessões ou oração explicativa para detalhar o agente ou o meio facilita muito a leitura do corretor.'
        },
        discursive: {
          topic: 'Redigindo Intervenção Nota 200',
          question: 'Escreva uma frase completa de proposta de intervenção contra a evasão escolar contendo Agente, Ação, Meio, Detalhamento e Finalidade.',
          referenceAnswer: 'Portanto, o Ministério da Educação — órgão responsável pelas políticas educacionais nacionais — deve ampliar programas de permanência escolar, por meio de bolsas estudantis e tutoria, a fim de reduzir a evasão no ensino médio.',
          expectedKeywords: ['ministério', 'deve', 'por meio de', 'a fim de'],
          explanation: 'Confira sempre se os 5 elementos estão explícitos no mesmo período principal da intervenção.'
        }
      }
    ]
  },

  // ===================== FILOSOFIA & SOCIOLOGIA =====================
  {
    id: 'cur_fil_etica_contratualismo',
    subject: 'Filosofia',
    topicTitle: 'Filosofia Antiga, Contratualismo e Ética Kantiana',
    aliases: ['filosofia', 'socrates', 'platao', 'aristoteles', 'mito da caverna', 'maieutica', 'contratualismo', 'hobbes', 'locke', 'rousseau', 'kant', 'imperativo categorico', 'banalidade do mal', 'hannah arendt'],
    description: 'Maiêutica socrática, Mundo das Ideias, Contratualistas (Hobbes/Locke/Rousseau), Kant e Hannah Arendt.',
    lessons: [
      {
        stageTitle: 'Filosofia Antiga: Sócrates, Platão e Aristóteles',
        description: 'Maiêutica, Alegoria da Caverna e Ética da Justa Medida.',
        xpReward: 50,
        flashcard: {
          topic: 'Sócrates vs Sofistas & Platão',
          question: 'Como opera o método de Sócrates (Ironia e Maiêutica) e o que simboliza o Mito da Caverna de Platão?',
          answer: 'Sócrates usa a IRONIA (perguntas que expõem falsas certezas: "só sei que nada sei") seguida da MAIÊUTICA ("parto das ideias", ajudando o interlocutor a alcançar a verdade racional). Em Platão, o Mito da Caverna contrasta as sombras ilusórias (mundo sensível) com o conhecimento verdadeiro pela razão (mundo inteligível).',
          explanation: 'Para Aristóteles, ao contrário de Platão, o conhecimento parte dos sentidos concretos e a virtude está no equilíbrio ("justa medida").',
          keyTakeaway: 'Sócrates: Ironia+Maiêutica | Platão: Caverna (Razão) | Aristóteles: Sentidos+Justa Medida'
        },
        multipleChoice: {
          topic: 'Alegoria da Caverna',
          question: 'Na "Alegoria da Caverna" de Platão, o prisioneiro que consegue sair da caverna e contemplar a luz do Sol simboliza:',
          options: [
            'O apego às opiniões comuns e aparências passageiras',
            'A ascensão filosófica da ignorância sensível ao conhecimento verdadeiro das ideias',
            'A submissão total ao poder tirânico dos sofistas',
            'A negação completa de toda racionalidade matemática'
          ],
          fifthOption: 'A aceitação acrítica dos costumes tradicionais da cidade',
          correctIndex: 1,
          explanation: 'A luz do Sol representa a Ideia do Bem e da verdade racional para além das ilusões dos sentidos.'
        },
        match: {
          topic: 'Trio Clássico Grego',
          instruction: 'Associe cada filósofo grego ao seu conceito central:',
          pairs: [
            { left: 'Sócrates', right: 'Diálogo crítico via ironia e maiêutica ("conhece-te a ti mesmo")' },
            { left: 'Platão', right: 'Dualismo entre mundo sensível (cópias) e inteligível (ideias)' },
            { left: 'Aristóteles', right: '"Animal político" e virtude ética como meio-termo equilibrado' },
            { left: 'Sofistas', right: 'Mestres da retórica e persuasão relativa na pólis' }
          ],
          explanation: 'A democracia ateniense valorizou o debate público na ágora, embora limitasse a cidadania a homens atenienses livres.'
        },
        discursive: {
          topic: 'Ética da Justa Medida em Aristóteles',
          question: 'Para Aristóteles, por que a coragem é considerada uma virtude situada entre dois vícios opostos?',
          referenceAnswer: 'Porque na ética aristotélica a virtude é a justa medida (meio-termo racional) entre o excesso e a falta: a coragem está no equilíbrio entre a covardia (falta de ousadia) e a temeridade/imprudência (excesso).',
          expectedKeywords: ['meio-termo', 'equilíbrio', 'excesso', 'falta'],
          explanation: 'Esse equilíbrio é conquistado pela prática habitual orientada pela prudência (phronesis).'
        }
      },
      {
        stageTitle: 'Contratualistas: Hobbes, Locke e Rousseau',
        description: 'Estado de natureza e origem legítima do Estado pelo contrato social.',
        xpReward: 65,
        flashcard: {
          topic: 'Os Três Contratualistas',
          question: 'Qual a visão do Estado de Natureza em Hobbes, Locke e Rousseau?',
          answer: 'Thomas Hobbes: "O homem é o lobo do homem" (guerra de todos contra todos) → defende Estado Absoluto (Leviatã) pela segurança. John Locke: existem direitos naturais (vida, liberdade, propriedade) → defende Estado Liberal limitado. Jean-Jacques Rousseau: o homem nasce bom, mas a propriedade desigual o corrompe → defende Democracia pela Vontade Geral.',
          explanation: 'Para todos eles, o Estado não vem de ordem divina natural, mas de um pacto humano racional.',
          keyTakeaway: 'Hobbes: Absoluto (segurança) | Locke: Liberal (propriedade) | Rousseau: Vontade Geral'
        },
        multipleChoice: {
          topic: 'Contrato Social em Hobbes',
          question: 'Qual frase resume a justificativa de Thomas Hobbes na obra "Leviatã" para que indivíduos abram mão de liberdades individuais em favor de um soberano forte?',
          options: [
            'A propriedade privada é a única fonte de toda corrupção social',
            'Sem um poder comum que imponha respeito, o estado de natureza seria de guerra permanente ("o homem é o lobo do homem")',
            'Os cidadãos devem governar diretamente em assembleias sem leis',
            'O monarca deve dividir igualmente seu poder com três ramos independentes'
          ],
          fifthOption: 'O Estado nasce apenas após o desenvolvimento industrial do século XIX',
          correctIndex: 1,
          explanation: 'Para Hobbes, a preservação da vida exige transferir força a um poder soberano que assegure a paz civil.'
        },
        match: {
          topic: 'Teorias Políticas Modernas',
          instruction: 'Associe cada pensador político moderno à sua obra ou tese:',
          pairs: [
            { left: 'Thomas Hobbes (Leviatã)', right: 'Estado forte absoluto garante paz contra o caos natural' },
            { left: 'John Locke', right: 'Governo existe para proteger vida, liberdade e propriedade' },
            { left: 'Jean-Jacques Rousseau', right: 'Soberania inalienável do povo pela vontade geral' },
            { left: 'Nicolau Maquiavel ("O Príncipe")', right: 'Separa ética cristã da eficácia realista na política (virtù e fortuna)' }
          ],
          explanation: 'Maquiavel inaugurou a ciência política moderna ao analisar a política "como ela realmente é".'
        },
        discursive: {
          topic: 'Direito de Resistência em Locke',
          question: 'Segundo John Locke, o que os cidadãos têm o direito legítimo de fazer caso um governante passe a violar os direitos naturais à vida e à propriedade?',
          referenceAnswer: 'Segundo Locke, o pacto social é condicional; se o governo se tornar tirânico e violar os direitos naturais que deveria proteger, o povo tem o direito legítimo de resistência e substituição desse governo.',
          expectedKeywords: ['resistência', 'tirânico', 'direitos naturais', 'substituir'],
          explanation: 'Essa tese fundamentou diretamente a Declaração de Independência dos Estados Unidos.'
        }
      },
      {
        stageTitle: 'Kant, Hannah Arendt & Ética Contemporânea',
        description: 'Imperativo Categórico de Kant, Indústria Cultural e Banalidade do Mal.',
        xpReward: 80,
        flashcard: {
          topic: 'Imperativo Categórico vs Banalidade do Mal',
          question: 'O que propõe o Imperativo Categórico de Kant e o que significa "Banalidade do Mal" em Hannah Arendt?',
          answer: 'Kant (Ética do Dever): "Age apenas segundo uma máxima que possas querer que se torne lei universal", tratando cada pessoa sempre como fim em si mesma, nunca apenas como meio. Hannah Arendt ("Banalidade do Mal"): grandes atrocidades (como o nazismo) são executadas por pessoas comuns e burocratas que deixam de pensar criticamente e apenas obedecem ordens.',
          explanation: 'Ambos enfatizam a responsabilidade moral autônoma de cada sujeito consciente.',
          keyTakeaway: 'Kant: Lei universal e dignidade | Arendt: mal por ausência de pensamento crítico'
        },
        multipleChoice: {
          topic: 'Ética Kantiana do Dever',
          question: 'Se um comerciante não engana seus clientes apenas por medo de perder vendas, como Kant classifica essa atitude?',
          options: [
            'Ação plenamente moral por dever puro',
            'Ação conforme ao dever por interesse egoísta, não por verdadeiro dever moral autônomo',
            'Exemplo de imperativo categórico universalizado',
            'Aplicação do utilitarismo clássico'
          ],
          fifthOption: 'Ato guiado pela heteronomia religiosa medieval',
          correctIndex: 1,
          explanation: 'Para Kant, uma ação só tem valor moral genuíno quando praticada POR dever e respeito à dignidade, nunca por mero cálculo utilitário.'
        },
        match: {
          topic: 'Filosofia Moderna e Contemporânea',
          instruction: 'Associe cada conceito filosófico à sua formulação:',
          pairs: [
            { left: 'Imperativo Categórico (Kant)', right: 'Dever moral universalizável que respeita a dignidade humana' },
            { left: 'Banalidade do Mal (Arendt)', right: 'Crimes atrozes cometidos por obediência burocrática irrefletida' },
            { left: 'Indústria Cultural (Adorno)', right: 'Mercantilização da cultura em massa que padroniza gostos' },
            { left: 'Utilitarismo (Bentham/Mill)', right: 'Ação justa maximiza o bem-estar para o maior número possível' }
          ],
          explanation: 'Adorno e Horkheimer da Escola de Frankfurt são frequentíssimos no ENEM.'
        },
        discursive: {
          topic: 'Uso das Pessoas como Fim vs Meio',
          question: 'O que significa a segunda formulação de Kant: "Trate a humanidade sempre como fim em si mesma e nunca apenas como meio"?',
          referenceAnswer: 'Significa que seres humanos possuem dignidade insubstituível e autonomia racional, não devendo ser instrumentalizados, manipulados ou explorados como meras ferramentas ou mercadorias para lucro ou interesse alheio.',
          expectedKeywords: ['dignidade', 'autonomia', 'ferramentas', 'não manipular'],
          explanation: 'É um dos alicerces filosóficos dos Direitos Humanos modernos.'
        }
      }
    ]
  },
  {
    id: 'cur_soc_classicos',
    subject: 'Sociologia',
    topicTitle: 'Sociologia Clássica (Durkheim, Weber, Marx) e Cultura',
    aliases: ['sociologia', 'durkheim', 'fato social', 'max weber', 'acao social', 'karl marx', 'mais valia', 'luta de classes', 'bauman', 'modernidade liquida', 'etnocentrismo', 'relativismo cultural'],
    description: 'Fato Social, Ação Social, Materialismo Histórico, Etnocentrismo e Modernidade Líquida.',
    lessons: [
      {
        stageTitle: 'Os Três Clássicos: Durkheim, Weber e Marx',
        description: 'Objeto de estudo de cada fundador da Sociologia.',
        xpReward: 50,
        flashcard: {
          topic: 'Durkheim, Weber e Marx em 1 Minuto',
          question: 'Qual é o objeto central da Sociologia para Émile Durkheim, Max Weber e Karl Marx?',
          answer: 'Durkheim: FATO SOCIAL (maneiras de agir/pensar exteriores, coercitivas e gerais sobre o indivíduo; anomia e coesão). Weber: AÇÃO SOCIAL (conduta humana dotada de sentido subjetivo orientado pelo outro; tipos ideais e burocracia). Marx: MODOS DE PRODUÇÃO e LUTA DE CLASSES (conflito histórico entre burguesia e proletariado; mais-valia e alienação).',
          explanation: 'Enquanto Durkheim parte da sociedade para explicar o indivíduo, Weber parte do sentido atribuído pelo indivíduo.',
          keyTakeaway: 'Durkheim: Fato Social | Weber: Ação Social | Marx: Luta de Classes'
        },
        multipleChoice: {
          topic: 'Fato Social em Durkheim',
          question: 'Para Émile Durkheim, quais são as três características obrigatórias que definem um Fato Social (como o idioma, o dinheiro ou as leis)?',
          options: [
            'Subjetividade, individualismo e espontaneidade biológica',
            'Coercitividade, exterioridade e generalidade',
            'Luta armada, mais-valia e alienação industrial',
            'Carisma religioso, tradição e cálculo racional'
          ],
          fifthOption: 'Vontade autônoma, isolamento psicológico e casualidade pura',
          correctIndex: 1,
          explanation: 'O Fato Social existe fora da consciência individual (exterioridade), impõe sanções (coercitividade) e repete-se na coletividade (generalidade).'
        },
        match: {
          topic: 'Conceitos dos Clássicos',
          instruction: 'Associe cada conceito sociológico ao autor correspondente:',
          pairs: [
            { left: 'Fato Social e Anomia', right: 'Émile Durkheim (coesão e ausência de normas claras)' },
            { left: 'Ação Social e Burocracia', right: 'Max Weber (sentido subjetivo e racionalização)' },
            { left: 'Mais-valia e Alienação', right: 'Karl Marx (trabalho excedente não pago ao operário)' },
            { left: 'Dominação Carismática', right: 'Autoridade baseada na devoção pessoal a um líder (Weber)' }
          ],
          explanation: 'A anomia ocorre quando transformações rápidas enfraquecem as regras morais compartilhadas.'
        },
        discursive: {
          topic: 'Alienação do Trabalho em Marx',
          question: 'O que Karl Marx chamava de "alienação do trabalhador" na produção industrial capitalista?',
          referenceAnswer: 'Ocorre quando o operário, devido à extrema divisão parcelada do trabalho e por não deter os meios de produção, perde a noção do produto completo que fabrica e não se reconhece no resultado nem no valor gerado pelo próprio trabalho.',
          expectedKeywords: ['meios de produção', 'não se reconhece', 'divisão', 'produto'],
          explanation: 'O trabalhador passa a ser tratado como extensão substituível da engrenagem produtiva.'
        }
      },
      {
        stageTitle: 'Cultura, Etnocentrismo & Relativismo Cultural',
        description: 'Diversidade cultural, intolerância, patrimônio imaterial e alteridade.',
        xpReward: 65,
        flashcard: {
          topic: 'Etnocentrismo vs Relativismo Cultural',
          question: 'Qual a diferença entre Etnocentrismo e Relativismo Cultural na Antropologia?',
          answer: 'Etnocentrismo é julgar ou hierarquizar outras culturas usando os valores do próprio grupo como modelo "superior/normal" (base de preconceitos e xenofobia). Relativismo Cultural propõe compreender cada manifestação dentro do seu próprio contexto histórico e simbólico, promovendo respeito à diversidade.',
          explanation: 'O respeito à diversidade cultural tem como limite ético os Direitos Humanos universais.',
          keyTakeaway: 'Etnocentrismo = julga pelo próprio umbigo | Relativismo = compreende no contexto'
        },
        multipleChoice: {
          topic: 'Patrimônio Cultural Imaterial',
          question: 'Qual manifestação brasileira é reconhecida como Patrimônio Cultural Imaterial por envolver saberes, ritos e práticas vivas transmitidas entre gerações?',
          options: [
            'Apenas prédios históricos de concreto do século XXI',
            'A Roda de Capoeira, o Samba de Roda e o Ofício das Baianas de Acarajé',
            'Exclusivamente jazidas de minério de ferro',
            'Plataformas petrolíferas em alto-mar'
          ],
          fifthOption: 'Reservas subterrâneas de carvão mineral',
          correctIndex: 1,
          explanation: 'Patrimônio imaterial engloba festas, danças, saberes tradicionais, culinária e expressões orais vivas.'
        },
        match: {
          topic: 'Antropologia e Sociedade',
          instruction: 'Associe cada conceito cultural à sua definição:',
          pairs: [
            { left: 'Etnocentrismo', right: 'Visão que coloca a própria cultura como centro superior às demais' },
            { left: 'Alteridade', right: 'Capacidade de reconhecer e respeitar o outro em sua diferença' },
            { left: 'Apropriação vs Troca cultural', right: 'Uso assimétrico de símbolos marginalizados apagando sua origem' },
            { left: 'Socialização primária', right: 'Aprendizado inicial de valores e linguagem na família e infância' }
          ],
          explanation: 'A escola, o trabalho e a mídia atuam como agentes contínuos de socialização secundária.'
        },
        discursive: {
          topic: 'Raízes do Preconceito Linguístico',
          question: 'Como o conceito de etnocentrismo ajuda a explicar o preconceito linguístico contra sotaques regionais e falares populares?',
          referenceAnswer: 'O preconceito linguístico parte da visão etnocêntrica de que apenas a variedade urbana escolarizada é "correta" e superior, desprezando outras variedades regionais ou populares igualmente lógicas em sua gramática interna.',
          expectedKeywords: ['variedade', 'superior', 'contexto', 'lógicas'],
          explanation: 'Na Sociolinguística, falar de adequação situacional substitui o rótulo preconceituoso de "falar errado".'
        }
      },
      {
        stageTitle: 'Cidadania, Movimentos Sociais & Modernidade Líquida',
        description: 'Direitos civis/políticos/sociais (T. H. Marshall) e Bauman.',
        xpReward: 80,
        flashcard: {
          topic: 'Dimensões da Cidadania (Marshall) & Bauman',
          question: 'Quais são as três dimensões da cidadania descritas por T. H. Marshall e o que é "Modernidade Líquida" para Bauman?',
          answer: 'Marshall: 1) Direitos Civis (liberdade, ir e vir, justiça); 2) Políticos (votar e ser votado); 3) Sociais (educação, saúde, trabalho e previdência). Zygmunt Bauman ("Modernidade Líquida"): sociedade contemporânea marcada por vínculos humanos frágeis, consumo descartável, flexibilidade trabalhista e incerteza permanente.',
          explanation: 'No Brasil, frequentemente direitos sociais antecederam plenos direitos políticos (ex: Era Vargas).',
          keyTakeaway: 'Cidadania: Civis + Políticos + Sociais | Bauman: vínculos líquidos'
        },
        multipleChoice: {
          topic: 'Modernidade Líquida (Bauman)',
          question: 'Ao cunhar a metáfora da "Modernidade Líquida", o sociólogo Zygmunt Bauman descreve principalmente:',
          options: [
            'A estabilidade vitalícia dos empregos industriais no século XIX',
            'A fluidez e fragilidade dos laços afetivos, identidades e carreiras na sociedade de consumo atual',
            'O isolamento completo dos meios digitais de comunicação',
            'A restauração das corporações de ofício medievais'
          ],
          fifthOption: 'A extinção completa das cidades e o retorno à economia agrária feudal',
          correctIndex: 1,
          explanation: 'Para Bauman, nada é feito para durar na modernidade líquida: relações e objetos tornam-se rapidamente descartáveis.'
        },
        match: {
          topic: 'Cidadania e Mundo Contemporâneo',
          instruction: 'Associe cada conceito contemporâneo ao seu significado:',
          pairs: [
            { left: 'Direitos Civis', right: 'Liberdade individual, expressão e igualdade perante a lei' },
            { left: 'Direitos Sociais', right: 'Acesso à saúde, educação, moradia e seguridade (Art. 6º CF)' },
            { left: 'Uberização do trabalho', right: 'Precarização sem vínculo formal sob discurso de autonomia digital' },
            { left: 'Movimentos sociais', right: 'Ação coletiva organizada reivindicando ampliação de direitos' }
          ],
          explanation: 'A história mostra que direitos raramente são concedidos espontaneamente sem pressão de movimentos sociais.'
        },
        discursive: {
          topic: 'Efeitos das Redes na Esfera Pública',
          question: 'Segundo a sociologia contemporânea, como as "bolhas algorítmicas" das redes sociais podem dificultar o diálogo democrático?',
          referenceAnswer: 'Ao priorizar engajamento e exibir apenas opiniões alinhadas às crenças prévias do usuário, os algoritmos reduzem o contato com ideias divergentes, reforçam a polarização e enfraquecem o debate público plural.',
          expectedKeywords: ['algoritmos', 'bolhas', 'polarização', 'plural'],
          explanation: 'Exige educação midiática crítica e checagem de fontes.'
        }
      }
    ]
  },

  // ===================== DIREITO CONSTITUCIONAL =====================
  {
    id: 'cur_dir_constitucional',
    subject: 'Direito Constitucional',
    topicTitle: 'Direito Constitucional: Art. 5º, Remédios e Cláusulas Pétreas',
    aliases: ['direito constitucional', 'artigo 5', 'remedios constitucionais', 'habeas corpus', 'mandado de seguranca', 'habeas data', 'acao popular', 'mandado de injuncao', 'clausulas petreas', 'separacao dos poderes', 'constituicao federal', 'cf/88'],
    description: 'Direitos fundamentais do Art. 5º, inviolabilidade domiciliar, remédios constitucionais e cláusulas pétreas.',
    lessons: [
      {
        stageTitle: 'Art. 5º da CF/88 & Inviolabilidades',
        description: 'Inviolabilidade domiciliar, sigilo de comunicações e garantias individuais.',
        xpReward: 50,
        flashcard: {
          topic: 'Inviolabilidade Domiciliar (Art. 5º, XI)',
          question: 'Em quais situações é permitido entrar na casa de alguém sem o consentimento do morador segundo a Constituição Federal?',
          answer: 'A QUALQUER HORA (dia ou noite): em caso de flagrante delito, desastre ou para prestar socorro. APENAS DURANTE O DIA: por determinação judicial (mandado).',
          explanation: 'Já a interceptação telefônica só pode ocorrer por ordem judicial em investigação criminal ou instrução processual penal.',
          keyTakeaway: 'Flagrante/Desastre/Socorro = 24h | Mandado judicial = só de DIA'
        },
        multipleChoice: {
          topic: 'Interceptação Telefônica',
          question: 'Conforme o Art. 5º, XII da CF/88, quem pode autorizar a quebra de sigilo das comunicações telefônicas e para qual finalidade?',
          options: [
            'O delegado de polícia em qualquer inquérito administrativo',
            'O juiz competente, apenas para investigação criminal ou instrução processual penal',
            'Comissões sindicais em disputas trabalhistas civis',
            'Qualquer autoridade tributária municipal'
          ],
          fifthOption: 'O Ministério Público diretamente em ações civis de consumo sem ordem judicial',
          correctIndex: 1,
          explanation: 'A reserva de jurisdição exige ordem judicial fundamentada e finalidade exclusivamente penal.'
        },
        match: {
          topic: 'Remédios Constitucionais',
          instruction: 'Associe cada remédio constitucional ao direito tutelado:',
          pairs: [
            { left: 'Habeas Corpus', right: 'Protege a liberdade de locomoção (gratuito e sem advogado)' },
            { left: 'Habeas Data', right: 'Acesso ou retificação de dados pessoais em bancos governamentais' },
            { left: 'Mandado de Segurança', right: 'Protege direito líquido e certo (prazo de 120 dias)' },
            { left: 'Ação Popular', right: 'Anula ato lesivo ao patrimônio público (ajuizada por CIDADÃO eleitor)' }
          ],
          explanation: 'Pessoas jurídicas (empresas) NÃO podem propor Ação Popular — somente o cidadão no gozo dos direitos políticos.'
        },
        discursive: {
          topic: 'Habeas Corpus vs Habeas Data',
          question: 'Explique de forma objetiva a diferença de finalidade entre o Habeas Corpus e o Habeas Data.',
          referenceAnswer: 'O Habeas Corpus protege a liberdade de locomoção contra prisão ou ameaça ilegal; já o Habeas Data assegura ao cidadão conhecer ou corrigir informações pessoais registradas em órgãos públicos ou entidades governamentais.',
          expectedKeywords: ['locomoção', 'informações pessoais', 'retificação', 'órgãos públicos'],
          explanation: 'Ambos são gratuitos por previsão expressa do Art. 5º, LXXVII da Constituição.'
        }
      },
      {
        stageTitle: 'Nacionalidade, Direitos Políticos & Mandado de Injunção',
        description: 'Brasileiros natos vs naturalizados e instrumentos contra omissão normativa.',
        xpReward: 65,
        flashcard: {
          topic: 'Cargos Privativos de Brasileiro Nato',
          question: 'Quais cargos da República são privativos de brasileiro NATO segundo o Art. 12, § 3º da CF/88 (regra MP3.COM)?',
          answer: 'Presidente e Vice-Presidente da República; Presidente da Câmara dos Deputados; Presidente do Senado Federal; Ministro do STF; Carreira Diplomática; Oficial das Forças Armadas e Ministro de Estado da Defesa.',
          explanation: 'A regra constitucional impede distinção entre natos e naturalizados fora dos casos previstos expressamente na Constituição.',
          keyTakeaway: 'MP3.COM: Ministros STF, Pres/Vice, Pres Câmara/Senado, Carreira Dipl., Oficial, Min. Defesa'
        },
        multipleChoice: {
          topic: 'Mandado de Injunção',
          question: 'Qual remédio constitucional deve ser impetrado sempre que a falta de norma regulamentadora torne inviável o exercício dos direitos e liberdades constitucionais?',
          options: [
            'Habeas Corpus',
            'Mandado de Injunção',
            'Ação Popular',
            'Habeas Data'
          ],
          fifthOption: 'Recurso Extraordinário Administrativo',
          correctIndex: 1,
          explanation: 'O Mandado de Injunção (Art. 5º, LXXI) supre omissão legislativa que inviabilize direito constitucional.'
        },
        match: {
          topic: 'Garantias Constitucionais',
          instruction: 'Associe cada conceito constitucional à sua regra:',
          pairs: [
            { left: 'Voto Obrigatório', right: 'Eleitores maiores de 18 e menores de 70 anos alfabetizados' },
            { left: 'Voto Facultativo', right: 'Jovens de 16 e 17 anos, maiores de 70 anos e analfabetos' },
            { left: 'Princípio da Legalidade Penal', right: 'Não há crime sem lei anterior que o defina, nem pena sem prévia cominação' },
            { left: 'Tribunal do Júri', right: 'Competente para julgar os crimes dolosos contra a vida' }
          ],
          explanation: 'Estrangeiros e conscritos durante o serviço militar obrigatório são inalistáveis.'
        },
        discursive: {
          topic: 'Direito de Reunião Pacífica',
          question: 'Segundo o Art. 5º, XVI da CF/88, o exercício do direito de reunião pacífica em locais abertos ao público depende de autorização prévia do governo?',
          referenceAnswer: 'Não depende de autorização prévia; exige-se apenas reunião pacífica, sem armas, que não frustre outra reunião anteriormente convocada para o mesmo local e com prévio aviso à autoridade competente.',
          expectedKeywords: ['não depende', 'autorização', 'prévio aviso', 'pacífica'],
          explanation: 'Aviso prévio visa organização do trânsito e segurança, não censura ou permissão.'
        }
      },
      {
        stageTitle: 'Separação dos Poderes & Cláusulas Pétreas (Art. 60)',
        description: 'Freios e contrapesos e núcleos intocáveis por Emenda Constitucional.',
        xpReward: 80,
        flashcard: {
          topic: 'As 4 Cláusulas Pétreas (Art. 60, § 4º)',
          question: 'Quais matérias não podem ser abolidas nem mesmo por Emenda à Constituição (Cláusulas Pétreas)?',
          answer: '1) A Forma Federativa de Estado; 2) O voto direto, secreto, universal e periódico; 3) A separação dos Poderes; e 4) Os direitos e garantias individuais (Cláusula FO-DI-SE-DI).',
          explanation: 'Cláusulas pétreas não proíbem ampliar direitos, apenas impedem emendas tendentes a aboli-los.',
          keyTakeaway: 'Cláusulas Pétreas: Federação + Voto + Separação dos Poderes + Direitos Individuais'
        },
        multipleChoice: {
          topic: 'Limites ao Poder Constituinte Derivado',
          question: 'Qual proposta seria declarada inconstitucional pelo STF por violar diretamente uma Cláusula Pétrea expressa do Art. 60, § 4º da CF/88?',
          options: [
            'Emenda Constitucional criando nova faixa tributária progressiva',
            'Emenda Constitucional abolindo o voto direto e secreto para Presidente da República',
            'Lei ordinária ajustando o valor do salário mínimo nacional',
            'Emenda Constitucional ampliando o prazo de licença-maternidade'
          ],
          fifthOption: 'Decreto regulamentar alterando horário de atendimento em repartições federais',
          correctIndex: 1,
          explanation: 'O voto direto, secreto, universal e periódico é cláusula pétrea intangível por Emenda Constitucional.'
        },
        match: {
          topic: 'Poderes e Controle',
          instruction: 'Associe cada conceito à sua função constitucional:',
          pairs: [
            { left: 'Forma de Governo', right: 'República (eletividade, temporalidade e responsabilidade dos governantes)' },
            { left: 'Sistema de Governo', right: 'Presidencialismo (Presidente acumula chefia de Estado e de Governo)' },
            { left: 'Forma de Estado', right: 'Federação (União, Estados, DF e Municípios autônomos sem direito de secessão)' },
            { left: 'Quórum de Emenda (EC)', right: 'Aprovação em 2 turnos na Câmara e no Senado por 3/5 dos membros' }
          ],
          explanation: 'A República é forma de governo, enquanto a Federação é a forma de organização político-territorial do Estado.'
        },
        discursive: {
          topic: 'Autonomia vs Soberania no Pacto Federativo',
          question: 'Qual a diferença entre a soberania da República Federativa do Brasil e a autonomia dos Estados e Municípios?',
          referenceAnswer: 'A soberania pertence apenas à República Federativa do Brasil na ordem internacional; Estados, Distrito Federal e Municípios possuem autonomia política, administrativa e financeira dentro dos limites constitucionais, sem direito de secessão.',
          expectedKeywords: ['soberania', 'autonomia', 'secessão', 'internacional'],
          explanation: 'A indissolubilidade do vínculo federativo aparece logo no Art. 1º da Constituição.'
        }
      }
    ]
  },

  // ===================== DIREITO ADMINISTRATIVO =====================
  {
    id: 'cur_dir_administrativo',
    subject: 'Direito Administrativo',
    topicTitle: 'Direito Administrativo: Princípios LIMPE, Atos e Poderes',
    aliases: ['direito administrativo', 'administracao publica', 'limpe', 'principios limpe', 'atos administrativos', 'anulacao e revogacao', 'poderes administrativos', 'poder de policia', 'licitacoes', 'improbidade administrativa'],
    description: 'Princípios constitucionais LIMPE, atributos e extinção dos atos administrativos e poderes da Administração.',
    lessons: [
      {
        stageTitle: 'Princípios da Administração Pública (LIMPE)',
        description: 'Legalidade, Impessoalidade, Moralidade, Publicidade e Eficiência (Art. 37).',
        xpReward: 50,
        flashcard: {
          topic: 'Princípios LIMPE (Art. 37)',
          question: 'O que significa a sigla LIMPE no Direito Administrativo e qual diferença marca a Legalidade pública?',
          answer: 'Legalidade, Impessoalidade, Moralidade, Publicidade e Eficiência. Na Legalidade pública, o gestor SÓ pode fazer o que a lei expressamente autoriza (enquanto o cidadão particular pode fazer tudo o que a lei não proíbe).',
          explanation: 'A Impessoalidade proíbe promoção pessoal de prefeitos ou governadores com dinheiro de propaganda pública.',
          keyTakeaway: 'LIMPE: Legalidade, Impessoalidade, Moralidade, Publicidade, Eficiência'
        },
        multipleChoice: {
          topic: 'Princípio da Impessoalidade',
          question: 'Um prefeito manda gravar seu próprio nome e slogan eleitoral nas placas e ambulâncias compradas com verba pública. Qual princípio constitucional foi diretamente violado?',
          options: [
            'Princípio da Continuidade do Serviço',
            'Princípio da Impessoalidade (vedação à promoção pessoal)',
            'Princípio da Anterioridade Tributária',
            'Princípio da Insignificância Penal'
          ],
          fifthOption: 'Princípio da Presunção de Inocência Processual',
          correctIndex: 1,
          explanation: 'Os atos e obras pertencem ao ente público, não à pessoa do governante (Art. 37, § 1º).'
        },
        match: {
          topic: 'Significado do LIMPE',
          instruction: 'Associe cada princípio do Art. 37 à sua aplicação prática:',
          pairs: [
            { left: 'Legalidade estrita', right: 'Agente público só atua conforme previsão em lei' },
            { left: 'Impessoalidade', right: 'Veda perseguição, favorecimento e autopromoção oficial' },
            { left: 'Publicidade', right: 'Transparência oficial como condição de eficácia e controle social' },
            { left: 'Eficiência (EC 19/98)', right: 'Busca de melhores resultados com menor desperdício público' }
          ],
          explanation: 'A Eficiência foi incluída expressamente no texto constitucional pela Emenda 19/1998.'
        },
        discursive: {
          topic: 'Legalidade Pública vs Privada',
          question: 'Qual a diferença entre o princípio da Legalidade aplicado ao cidadão comum e ao administrador público?',
          referenceAnswer: 'Para o cidadão particular vale a autonomia da vontade (pode fazer tudo o que a lei não proíbe); para o administrador público vale a legalidade estrita (só pode fazer o que a lei autoriza ou determina).',
          expectedKeywords: ['particular', 'não proíbe', 'administrador', 'autoriza'],
          explanation: 'Esse limite protege o patrimônio público contra arbitrariedades.'
        }
      },
      {
        stageTitle: 'Atos Administrativos: Anulação vs Revogação',
        description: 'Requisitos COM-FI-FOR-MO-BO, efeitos ex tunc/ex nunc e Súmula 473 do STF.',
        xpReward: 65,
        flashcard: {
          topic: 'Anulação vs Revogação',
          question: 'Qual a diferença essencial entre Anulação e Revogação de um ato administrativo?',
          answer: 'ANULAÇÃO incide sobre ato ILEGAL, tem efeito retroativo (EX TUNC) e pode ser declarada pela Administração ou pelo Judiciário. REVOGAÇÃO incide sobre ato VÁLIDO por conveniência e oportunidade (mérito), tem efeito apenas futuro (EX NUNC) e só pode ser feita pela própria Administração.',
          explanation: 'O Poder Judiciário JAMAIS revoga atos administrativos válidos de outro Poder — só anula atos ilegais.',
          keyTakeaway: 'Anulação = Ilegal (Ex Tunc, Adm/Jud) | Revogação = Mérito (Ex Nunc, só Adm)'
        },
        multipleChoice: {
          topic: 'Controle pelo Judiciário',
          question: 'Sobre a extinção dos atos administrativos, qual afirmativa está correta?',
          options: [
            'O Poder Judiciário pode revogar ato válido do Executivo se discordar da conveniência política',
            'A anulação produz efeitos prospectivos (ex nunc), preservando atos ilegais anteriores',
            'A revogação recai sobre ato legal que deixou de ser conveniente, produzindo efeito ex nunc (não retroage)',
            'A Administração Pública não pode anular seus próprios atos sem processo judicial prévio'
          ],
          fifthOption: 'Atos vinculados podem ser revogados livremente por conveniência política',
          correctIndex: 2,
          explanation: 'A Administração pode anular seus atos ilegais por autotutela (Súmula 473 STF) ou revogar atos válidos por mérito.'
        },
        match: {
          topic: 'Requisitos do Ato (COM-FI-FOR-MO-BO)',
          instruction: 'Associe cada elemento de validade do ato administrativo ao seu papel:',
          pairs: [
            { left: 'Competência', right: 'Poder legal atribuído ao agente para praticar o ato' },
            { left: 'Finalidade', right: 'Interesse público específico buscado pela norma' },
            { left: 'Motivo', right: 'Situação de fato e de direito que justifica o ato' },
            { left: 'Teoria dos Motivos Determinantes', right: 'Se o motivo declarado for falso, o ato torna-se nulo' }
          ],
          explanation: 'Competência, Finalidade e Forma são vinculados; Motivo e Objeto formam o mérito nos atos discricionários.'
        },
        discursive: {
          topic: 'Súmula 473 do STF (Autotutela)',
          question: 'Por que o Poder Judiciário pode anular um ato administrativo ilegal, mas não pode revogar um ato válido?',
          referenceAnswer: 'Porque em respeito à separação dos Poderes cabe ao Judiciário exercer controle de legalidade (anulando atos ilegais), mas o juízo de mérito (conveniência e oportunidade da revogação) pertence exclusivamente ao administrador público.',
          expectedKeywords: ['legalidade', 'mérito', 'separação dos poderes', 'conveniência'],
          explanation: 'Respeito ao mérito administrativo preserva a autonomia entre os Poderes.'
        }
      },
      {
        stageTitle: 'Poderes Administrativos & Responsabilidade Civil do Estado',
        description: 'Poder de Polícia, Hierárquico, Disciplinar e teoria do Risco Administrativo.',
        xpReward: 80,
        flashcard: {
          topic: 'Poder de Polícia vs Poder Disciplinar',
          question: 'Como diferenciar Poder de Polícia de Poder Disciplinar na Administração Pública?',
          answer: 'Poder de Polícia condiciona e restringe direitos individuais de PARTICULARES em benefício da coletividade (ex: vigilância sanitária, multa de trânsito). Poder Disciplinar aplica sanções apenas a SERVIDORES públicos e particulares com vínculo especial contratual (ex: licitantes).',
          explanation: 'O Poder de Polícia possui atributos de discricionariedade, autoexecutoriedade e coercibilidade.',
          keyTakeaway: 'Polícia = particulares em geral | Disciplinar = vínculo funcional/contratual'
        },
        multipleChoice: {
          topic: 'Responsabilidade Civil do Estado (Art. 37, § 6º)',
          question: 'Uma ambulância municipal em serviço ultrapassa o sinal vermelho e colide com um veículo particular. Qual teoria rege a obrigação de indenizar do Município?',
          options: [
            'Irresponsabilidade absoluta do Estado por atos de serviço público',
            'Responsabilidade Objetiva sob a Teoria do Risco Administrativo (dispensa prova de culpa do agente)',
            'Responsabilidade Subjetiva exclusiva exigindo que a vítima prove dolo do prefeito',
            'Teoria do Risco Integral sem qualquer excludente mesmo em culpa exclusiva da vítima'
          ],
          fifthOption: 'Imunidade jurisdicional absoluta de veículos oficiais em áreas urbanas',
          correctIndex: 1,
          explanation: 'Basta comprovar conduta estatal, dano e nexo causal; o ente público depois cobra do motorista em ação regressiva se houve dolo ou culpa.'
        },
        match: {
          topic: 'Poderes e Atributos',
          instruction: 'Associe cada poder ou atributo administrativo à sua definição:',
          pairs: [
            { left: 'Poder Hierárquico', right: 'Organiza, delega e avoca atribuições entre órgãos subordinados' },
            { left: 'Autoexecutoriedade', right: 'Administração executa medida urgente sem precisar de autorização judicial prévia' },
            { left: 'Desvio de Finalidade', right: 'Uso de poder público para perseguição ou interesse privado (abuso de poder)' },
            { left: 'Ação Regressiva', right: 'Estado cobra do servidor apenas se este agiu com dolo ou culpa' }
          ],
          explanation: 'Tanto o excesso de poder (vício de competência) quanto o desvio de poder (vício de finalidade) geram nulidade.'
        },
        discursive: {
          topic: 'Excludentes no Risco Administrativo',
          question: 'Na Responsabilidade Objetiva do Estado (Risco Administrativo), quando o poder público pode afastar o dever de indenizar?',
          referenceAnswer: 'Quando comprovar caso fortuito ou força maior, culpa exclusiva da vítima ou fato exclusivo de terceiro, rompendo o nexo causal entre a atuação estatal e o dano.',
          expectedKeywords: ['culpa exclusiva', 'vítima', 'força maior', 'nexo causal'],
          explanation: 'Se houver culpa concorrente (parte do Estado e parte da vítima), a indenização é reduzida proporcionalmente.'
        }
      }
    ]
  },

  // ===================== MÓDULOS ADICIONAIS ENEM =====================
  {
    id: 'cur_geo_relevo_hidrografia_energia',
    subject: 'Geografia',
    topicTitle: 'Relevo, Placas Tectônicas, Hidrografia e Matriz Energética',
    aliases: ['relevo', 'placas tectonicas', 'tectonismo', 'intemperismo', 'erosao', 'solo', 'bacias hidrograficas', 'hidrografia', 'matriz energetica', 'energia solar', 'energia eolica', 'fusos horarios', 'cartografia', 'escala cartografica'],
    description: 'Dinâmica interna e externa do relevo, bacias brasileiras, cartografia e transição energética.',
    lessons: [
      {
        stageTitle: 'Tectonismo, Relevo Brasileiro & Solos',
        description: 'Agentes endógenos e exógenos, classificação de Jurandyr Ross e erosão.',
        xpReward: 50,
        flashcard: {
          topic: 'Agentes Internos vs Externos do Relevo',
          question: 'Por que o território brasileiro apresenta relevo antigo, desgastado e sem grandes dobramentos modernos ou vulcões ativos?',
          answer: 'Porque o Brasil situa-se inteiramente no centro estável da Placa Sul-Americana, longe das bordas tectônicas ativas. Assim, prevalecem formas modeladas ao longo de milhões de anos por agentes exógenos (intemperismo e erosão), divididas por Jurandyr Ross em Planaltos, Planícies e Depressões.',
          explanation: 'Planaltos são áreas onde a erosão supera a sedimentação; planícies são áreas onde a sedimentação predomina.',
          keyTakeaway: 'Centro da Placa Sul-Americana → Planaltos, Planícies e Depressões desgastados'
        },
        multipleChoice: {
          topic: 'Conservação do Solo Agrícola',
          question: 'Em encostas agrícolas inclinadas sujeitas a chuvas intensas, qual técnica reduz significativamente o escoamento superficial e a erosão laminar do solo?',
          options: [
            'Queimada periódica total da cobertura vegetal nativa',
            'Plantio em curvas de nível e terraceamento acompanhando as cotas do terreno',
            'Aração vertical morro abaixo no mesmo sentido da enxurrada',
            'Impermeabilização asfáltica das áreas de nascente'
          ],
          fifthOption: 'Retirada completa da mata ciliar das margens fluviais',
          correctIndex: 1,
          explanation: 'Curvas de nível e terraceamento desaceleram a velocidade da água da chuva, favorecendo a infiltração e retendo nutrientes.'
        },
        match: {
          topic: 'Processos Geomorfológicos',
          instruction: 'Associe cada agente ou conceito à sua função no relevo:',
          pairs: [
            { left: 'Intemperismo químico', right: 'Decomposição das rochas pela ação da água (dominante no Brasil úmido)' },
            { left: 'Voçoroca', right: 'Estágio avançado de erosão com profundas fendas que atingem o lençol freático' },
            { left: 'Lixiviação', right: 'Lavagem de nutrientes superficiais do solo pelas águas das chuvas' },
            { left: 'Planície (Jurandyr Ross)', right: 'Superfície relativamente plana com predomínio de acumulação de sedimentos' }
          ],
          explanation: 'Preservar a mata ciliar evita o assoreamento dos rios causado pelo transporte de sedimentos.'
        },
        discursive: {
          topic: 'Risco em Encostas Urbanas',
          question: 'Como a remoção da vegetação em encostas de serra urbana contribui para deslizamentos de terra durante o verão chuvoso?',
          referenceAnswer: 'As raízes das árvores fixam o solo e a copa intercepta o impacto direto da chuva; sem vegetação, a água infiltra rapidamente saturando o solo encharcado, aumentando seu peso e provocando escorregamento gravitacional.',
          expectedKeywords: ['raízes', 'infiltra', 'vegetação', 'solo'],
          explanation: 'Fatores naturais somam-se à ocupação precária sem drenagem adequada.'
        }
      },
      {
        stageTitle: 'Cartografia, Escala & Fusos Horários',
        description: 'Escala grande vs pequena, projeções cartográficas e cálculo de horas no globo.',
        xpReward: 65,
        flashcard: {
          topic: 'Escala Grande vs Escala Pequena',
          question: 'Qual a diferença prática entre um mapa em escala 1:10.000 (grande) e outro em escala 1:10.000.000 (pequena)?',
          answer: 'Quanto MENOR o denominador, MAIOR é a escala e maior o nível de detalhamento (1:10.000 mostra ruas de um bairro). Quanto MAIOR o denominador, MENOR a escala e menor o detalhamento, cobrindo um país ou continente inteiro.',
          explanation: 'Na fórmula E = d / D, lembre-se de converter centímetros do mapa em quilômetros reais (dividindo por 100.000).',
          keyTakeaway: 'Denominador pequeno = Escala Grande (muito detalhe)'
        },
        multipleChoice: {
          topic: 'Cálculo de Distância Real pela Escala',
          question: 'Em um mapa de escala 1:500.000, duas cidades estão separadas por 4 cm em linha reta. Qual é a distância real entre elas?',
          options: [
            '2 km',
            '20 km',
            '200 km',
            '50 km'
          ],
          fifthOption: '40 km',
          correctIndex: 1,
          explanation: 'D = 4 × 500.000 cm = 2.000.000 cm. Cortando 5 zeros para transformar cm em km: 20 km.'
        },
        match: {
          topic: 'Projeções e Fusos',
          instruction: 'Associe cada conceito cartográfico à sua característica:',
          pairs: [
            { left: 'Projeção de Mercator', right: 'Projeção cilíndrica conforme: preserva ângulos, mas exagera áreas de altas latitudes' },
            { left: 'Projeção de Peters', right: 'Projeção equivalente: preserva proporção real das áreas, destacando países do Sul' },
            { left: 'Fuso Horário Teórico', right: 'Cada 15° de longitude equivalem a 1 hora (soma a Leste, subtrai a Oeste)' },
            { left: 'Projeção Azimutal (ONU)', right: 'Centrada em um polo, usada em análises geopolíticas de distância estratégica' }
          ],
          explanation: 'Toda projeção da esfera terrestre no plano gera algum tipo de distorção (forma, área ou distância).'
        },
        discursive: {
          topic: 'Cálculo de Fuso Horário',
          question: 'Se em Brasília (fuso 45° Oeste / UTC-3) são 14h00 de um dia útil, que horas serão em Londres (0° / UTC 0)?',
          referenceAnswer: 'De 45° Oeste para 0° há 3 fusos (45° ÷ 15° = 3 horas) deslocando-se para Leste; portanto somamos 3 horas: em Londres serão 17h00.',
          expectedKeywords: ['3 horas', 'leste', '17h'],
          explanation: 'Indo para Leste as horas aumentam; indo para Oeste as horas diminuem.'
        }
      },
      {
        stageTitle: 'Matriz Energética Brasileira & Transição Limpa',
        description: 'Hidrelétricas, biomassa, potencial eólico/solar no Nordeste e petróleo pré-sal.',
        xpReward: 80,
        flashcard: {
          topic: 'Matriz Elétrica vs Energética no Brasil',
          question: 'Por que a matriz elétrica brasileira é uma das mais renováveis do mundo e qual o papel atual do Nordeste?',
          answer: 'Cerca de 85% da eletricidade brasileira vem de fontes renováveis — liderada por hidrelétricas (Bacia do Paraná e Amazônia), seguida pelo forte avanço eólico e solar no Nordeste (ventos alísios constantes e alta insolação no semiárido) e biomassa da cana.',
          explanation: 'Já na matriz energética total (incluindo transportes), derivados de petróleo ainda possuem peso elevado.',
          keyTakeaway: 'Matriz Elétrica BR ≈ 85% renovável (Hidro + Eólica/Solar NE + Biomassa)'
        },
        multipleChoice: {
          topic: 'Energia Eólica e Solar no Nordeste',
          question: 'Que combinação de fatores naturais explica a liderança do Nordeste brasileiro na expansão da geração de energia eólica?',
          options: [
            'Elevada amplitude térmica glacial e rios encachoeirados permanentes no semiárido',
            'Presença regular de ventos alísios de alta velocidade constante ao longo do litoral e interior',
            'Grandes reservas de carvão mineral e urânio próximas às capitais costeiras',
            'Ocorrência frequente de ciclones extratropicais de inverno'
          ],
          fifthOption: 'Predomínio exclusivo de chuvas orográficas contínuas o ano inteiro',
          correctIndex: 1,
          explanation: 'Os ventos alísios regulares sem rajadas destrutivas garantem altíssimo fator de capacidade às turbinas eólicas nordestinas.'
        },
        match: {
          topic: 'Fontes de Energia',
          instruction: 'Associe cada fonte energética à sua característica ou impacto:',
          pairs: [
            { left: 'Hidrelétrica a fio d’água', right: 'Alaga área menor de floresta, mas varia conforme o regime sazonal do rio' },
            { left: 'Biomassa (Etanol / Bagaço)', right: 'Fonte renovável que reabsorve CO₂ durante o crescimento da lavoura' },
            { left: 'Energia Nuclear (Angra)', right: 'Não emite gases estufa na geração, mas gera rejeito radioativo perigoso' },
            { left: 'Solar Fotovoltaica', right: 'Fonte intermitente renovável convertendo radiação em corrente elétrica' }
          ],
          explanation: 'Diversificar com eólica e solar ajuda a poupar água dos reservatórios hidrelétricos nos meses secos.'
        },
        discursive: {
          topic: 'Complementaridade Hidro-Eólica',
          question: 'Por que a geração eólica no Nordeste complementa estrategicamente as usinas hidrelétricas brasileiras?',
          referenceAnswer: 'Porque o período de maior intensidade dos ventos no Nordeste coincide exatamente com a estação seca nas regiões Sudeste/Centro-Oeste, suprindo o sistema interligado nacional quando o nível dos reservatórios hidrelétricos cai.',
          expectedKeywords: ['seca', 'ventos', 'reservatórios', 'complementa'],
          explanation: 'A integração no SIN (Sistema Interligado Nacional) reduz o acionamento de termelétricas caras e poluentes.'
        }
      }
    ]
  },
  {
    id: 'cur_port_funcoes_sintaxe',
    subject: 'Língua Portuguesa',
    topicTitle: 'Funções da Linguagem, Figuras de Linguagem e Análise Sintática',
    aliases: ['funcoes da linguagem', 'figuras de linguagem', 'variacao linguistica', 'analise sintatica', 'oracoes subordinadas', 'oracoes coordenadas', 'pontuacao', 'uso da virgula', 'interpretacao de texto', 'coesao e coerencia'],
    description: 'Teoria da comunicação (Jakobson), figuras de estilo, variação linguística, sintaxe e uso da vírgula.',
    lessons: [
      {
        stageTitle: 'Funções da Linguagem & Variação Linguística',
        description: 'Os 6 elementos da comunicação de Jakobson e preconceito linguístico.',
        xpReward: 50,
        flashcard: {
          topic: 'As 6 Funções da Linguagem (Jakobson)',
          question: 'Qual é o foco comunicativo das funções Referencial, Conativa, Fática e Metalinguística?',
          answer: 'Referencial (foco no contexto/informação objetiva — notícias); Conativa/Apelativa (foco no receptor — propagandas/imperativo); Fática (testa o canal — "Alô?", "Né?"); Metalinguística (código explicando o próprio código — dicionário, poema sobre fazer poesia).',
          explanation: 'Completam o quadro a função Emotiva (foco no emissor, 1ª pessoa) e Poética (foco na estética da mensagem).',
          keyTakeaway: 'Referencial=Fato | Conativa=Receptor | Fática=Canal | Metalinguística=Código'
        },
        multipleChoice: {
          topic: 'Identificação da Função Predominante',
          question: 'Um dicionário define: "Substantivo é a classe gramatical variável que nomeia os seres". Qual função da linguagem predomina nessa frase?',
          options: [
            'Função Fática',
            'Função Metalinguística',
            'Função Emotiva',
            'Função Conativa'
          ],
          fifthOption: 'Função Poética',
          correctIndex: 1,
          explanation: 'Quando a língua é usada para explicar e definir elementos da própria língua, ocorre a função metalinguística.'
        },
        match: {
          topic: 'Elementos e Variações da Língua',
          instruction: 'Associe cada conceito linguístico à sua definição correta:',
          pairs: [
            { left: 'Função Apelativa (Conativa)', right: 'Usa vocativos e verbos no imperativo para persuadir o leitor' },
            { left: 'Variação Regional (Diatópica)', right: 'Diferenças vocabulares ou fonéticas entre regiões do país (ex: macaxeira/aipim)' },
            { left: 'Variação Situacional (Diafásica)', right: 'Adequação entre registro formal e informal conforme o contexto social' },
            { left: 'Preconceito Linguístico', right: 'Estigmatização de falares regionais ou populares afastados da norma padrão' }
          ],
          explanation: 'A sociolinguística ensina que não há língua "certa" ou "errada", mas sim adequação contextual ao gênero e interlocutor.'
        },
        discursive: {
          topic: 'Adequação ao Contexto vs Norma Padrão',
          question: 'Por que um texto em linguagem coloquial usado entre amigos no WhatsApp não deve ser classificado como "erro de português"?',
          referenceAnswer: 'Porque a língua apresenta variação situacional (adequação linguística): em contextos informais de intimidade, a variedade coloquial cumpre com eficiência a comunicação, enquanto a norma padrão é exigida em gêneros formais como redações e editais.',
          expectedKeywords: ['adequação', 'informal', 'norma padrão', 'comunicação'],
          explanation: 'Saber transitar entre registros demonstra plena competência comunicativa.'
        }
      },
      {
        stageTitle: 'Figuras de Linguagem & Sentido Figurado',
        description: 'Metáfora, metonímia, ironia, antítese, paradoxo e eufemismo no ENEM.',
        xpReward: 65,
        flashcard: {
          topic: 'Metáfora vs Metonímia e Antítese vs Paradoxo',
          question: 'Como diferenciar Metáfora de Metonímia e Antítese de Paradoxo?',
          answer: 'Metáfora aproxima sentidos por semelhança implícita ("meu coração é um vulcão"); Metonímia substitui por relação de contiguidade/parte pelo todo ("li Machado de Assis", "comi dois pratos"). Antítese opõe palavras contrárias lógicas ("claro/escuro"); Paradoxo funde ideias contraditórias ("ferida que dói e não se sente").',
          explanation: 'A ironia expressa exatamente o oposto do que as palavras literais sugerem, exigindo leitura contextual e crítica.',
          keyTakeaway: 'Metáfora=semelhança | Metonímia=contiguidade | Paradoxo=contradição lógica'
        },
        multipleChoice: {
          topic: 'Reconhecimento de Metonímia',
          question: 'Na frase "Os alunos do CETI adoram ler Clarice Lispector e ouvir Beethoven durante a revisão", ocorre qual figura de linguagem?',
          options: [
            'Hipérbole (exagero intencional)',
            'Metonímia (uso do nome do autor pela obra)',
            'Eufemismo (suavização de expressão dura)',
            'Onomatopeia (imitação de sons)'
          ],
          fifthOption: 'Prosopopeia (atribuição de ações humanas a seres inanimados)',
          correctIndex: 1,
          explanation: 'Substituir a obra pelo autor ("ler Clarice" no lugar de "ler os livros de Clarice") é um caso clássico de metonímia.'
        },
        match: {
          topic: 'Figuras Semânticas',
          instruction: 'Associe cada figura de linguagem ao seu exemplo:',
          pairs: [
            { left: 'Hipérbole', right: '"Esperei mil anos na fila do refeitório!"' },
            { left: 'Eufemismo', right: '"O projeto financeiro enfrentou um pequeno contratempo irreversível"' },
            { left: 'Prosopopeia (Personificação)', right: '"A cidade dormia tranquila sob o olhar cansado da lua"' },
            { left: 'Antítese', right: '"Entre a luz da ciência e a sombra da ignorância"' }
          ],
          explanation: 'Charges e poemas do ENEM exploram fortemente a ironia e a personificação.'
        },
        discursive: {
          topic: 'Efeito Argumentativo da Ironia',
          question: 'Qual é o efeito de sentido provocado pela ironia em charges políticas ou crônicas jornalísticas?',
          referenceAnswer: 'A ironia cria humor crítico ao dizer exatamente o contrário do que o autor realmente pensa, levando o leitor a perceber o absurdo ou a contradição da situação criticada pelo contraste com o contexto.',
          expectedKeywords: ['contrário', 'crítica', 'contexto', 'contradição'],
          explanation: 'Ler apenas a superfície literal faz o leitor cair na armadilha oposta à intenção do texto.'
        }
      },
      {
        stageTitle: 'Análise Sintática, Orações & Uso da Vírgula',
        description: 'Sujeito, termos acessórios, orações coordenadas/subordinadas e pontuação.',
        xpReward: 80,
        flashcard: {
          topic: 'Regra de Ouro da Vírgula',
          question: 'Onde é PROIBIDO usar vírgula na ordem direta da oração e onde seu uso é OBRIGATÓRIO?',
          answer: 'PROIBIDO separar por vírgula simples o Sujeito do Verbo e o Verbo de seu Complemento direto/indireto. OBRIGATÓRIO isolar vocativo, aposto explicativo, termos deslocados longos no início da frase (adjuntos adverbiais), conjunções adversativas/conclusivas deslocadas e orações explicativas.',
          explanation: 'Trocar vírgula antes do "que" muda totalmente o sentido: explicativa (com vírgula, todos) vs restritiva (sem vírgula, apenas parte).',
          keyTakeaway: 'Nunca separe Sujeito | Verbo | Complemento com uma vírgula!'
        },
        multipleChoice: {
          topic: 'Sentido da Vírgula em Orações Adjetivas',
          question: 'Compare: (I) "Os estudantes, que revisaram o conteúdo, acertaram o simulado." vs (II) "Os estudantes que revisaram o conteúdo acertaram o simulado." Qual é a diferença de sentido?',
          options: [
            'Ambas possuem exatamente o mesmo sentido sintático e semântico',
            'Em (I) entende-se que TODOS os estudantes revisaram (explicativa); em (II) apenas AQUELE grupo que revisou acertou (restritiva)',
            'Em (I) ninguém acertou o simulado por causa do aposto deslocado',
            'Em (II) a ausência de vírgulas torna o sujeito indeterminado'
          ],
          fifthOption: 'Em (I) "que" funciona como conjunção integrante de objeto direto',
          correctIndex: 1,
          explanation: 'A oração adjetiva explicativa (entre vírgulas) generaliza o antecedente; a restritiva (sem vírgulas) especifica apenas parte dele.'
        },
        match: {
          topic: 'Conectivos e Orações',
          instruction: 'Associe cada oração ou termo sintático ao seu valor:',
          pairs: [
            { left: 'Oração Adversativa ("mas, contudo")', right: 'Introduz oposição, ressalva ou quebra de expectativa' },
            { left: 'Oração Concessiva ("embora, apesar de")', right: 'Admite obstáculo contrário que não impede a ação principal' },
            { left: 'Vocativo', right: 'Termo independente usado para chamar/interpelar (sempre com vírgula)' },
            { left: 'Sujeito Indeterminado', right: 'Verbo na 3ª pessoa do plural sem referente ou VTI/VI + "se"' }
          ],
          explanation: 'Conhecer o valor lógico das conjunções ajuda tanto na interpretação quanto na Competência 4 da Redação.'
        },
        discursive: {
          topic: 'Proibição entre Sujeito e Verbo',
          question: 'Identifique e explique o erro de pontuação na frase: "Os alunos do terceiro ano do CETI de Teresina, concluíram o projeto hoje."',
          referenceAnswer: 'A vírgula após "Teresina" é incorreta porque separa diretamente o núcleo do sujeito composto/longo ("Os alunos do terceiro ano do CETI de Teresina") de seu verbo ("concluíram"), violando a estrutura sintática básica.',
          expectedKeywords: ['sujeito', 'verbo', 'separa', 'vírgula'],
          explanation: 'Mesmo quando o sujeito é extenso, não se coloca vírgula única entre ele e o verbo.'
        }
      }
    ]
  }
];
