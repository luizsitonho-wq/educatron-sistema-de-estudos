export interface CurriculumLessonTemplate {
  stageTitle: string;
  description: string;
  xpReward: number;
  flashcard: {
    topic: string;
    question: string;
    answer: string;
    explanation: string;
    keyTakeaway: string;
  };
  multipleChoice: {
    topic: string;
    question: string;
    options: [string, string, string, string];
    fifthOption?: string;
    correctIndex: number;
    explanation: string;
  };
  match: {
    topic: string;
    instruction: string;
    pairs: Array<{ left: string; right: string }>;
    explanation: string;
  };
  discursive: {
    topic: string;
    question: string;
    referenceAnswer: string;
    expectedKeywords: string[];
    explanation: string;
  };
}

export interface CurriculumTopicModule {
  id: string;
  subject: string;
  topicTitle: string;
  aliases: string[];
  description: string;
  lessons: [CurriculumLessonTemplate, CurriculumLessonTemplate, CurriculumLessonTemplate];
}

export const EXACT_SCIENCES_CURRICULUM_BANK: CurriculumTopicModule[] = [
  // ===================== MATEMÁTICA =====================
  {
    id: 'cur_mat_funcao_afim',
    subject: 'Matemática',
    topicTitle: 'Função Afim (1º Grau) e Taxa de Variação',
    aliases: ['funcao afim', 'funcao do 1 grau', 'funcao de primeiro grau', 'reta', 'coeficiente angular', 'coeficiente linear', 'taxa de variacao'],
    description: 'Coeficiente angular, coeficiente linear, zero da função e modelagem de situações do ENEM.',
    lessons: [
      {
        stageTitle: 'Estrutura da Função f(x) = ax + b',
        description: 'Papel geométrico dos coeficientes angular e linear no plano cartesiano.',
        xpReward: 50,
        flashcard: {
          topic: 'Coeficientes da Reta',
          question: 'Na função afim f(x) = ax + b (com a ≠ 0), o que indicam os coeficientes "a" e "b"?',
          answer: '"a" é o coeficiente angular (taxa de variação constante e inclinação da reta); "b" é o coeficiente linear (ordenada onde a reta cruza o eixo Y).',
          explanation: 'Se a > 0 a função é crescente; se a < 0 é decrescente. Fazendo x = 0, obtém-se f(0) = b.',
          keyTakeaway: 'a = inclinação (taxa) | b = corte no eixo Y'
        },
        multipleChoice: {
          topic: 'Modelagem Linear',
          question: 'Um técnico cobra R$ 40,00 pela visita fixa e R$ 25,00 por hora de serviço. Qual função expressa o custo C(h) após h horas?',
          options: [
            'C(h) = 40h + 25',
            'C(h) = 25h + 40',
            'C(h) = 65h',
            'C(h) = 25h - 40'
          ],
          fifthOption: 'C(h) = 40h - 25',
          correctIndex: 1,
          explanation: 'O valor fixo independe do tempo (b = 40), enquanto o valor por hora varia linearmente com h (a = 25): C(h) = 25h + 40.'
        },
        match: {
          topic: 'Elementos da Função Afim',
          instruction: 'Associe cada conceito da função do 1º grau à sua característica:',
          pairs: [
            { left: 'Coeficiente angular (a > 0)', right: 'Reta crescente com variação positiva constante' },
            { left: 'Coeficiente linear (b)', right: 'Ponto f(0) onde o gráfico intercepta o eixo Y' },
            { left: 'Zero ou raiz da função', right: 'Valor x = -b/a que torna f(x) = 0' },
            { left: 'Função linear', right: 'Caso particular em que b = 0 e passa pela origem (0,0)' }
          ],
          explanation: 'Identificar esses quatro elementos permite ler qualquer gráfico linear em questões de prova.'
        },
        discursive: {
          topic: 'Raiz da Função Afim',
          question: 'Como calcular o zero (raiz) de uma função f(x) = ax + b e o que ele representa no gráfico?',
          referenceAnswer: 'Igualamos f(x) a zero (ax + b = 0), encontrando x = -b/a. Geometricamente, é o ponto onde a reta cruza o eixo horizontal X.',
          expectedKeywords: ['f(x) = 0', '-b/a', 'eixo x', 'reta'],
          explanation: 'Toda raiz real corresponde à interseção da curva com o eixo das abscissas.'
        }
      },
      {
        stageTitle: 'Cálculo da Taxa de Variação',
        description: 'Determinação da lei de formação a partir de dois pontos no gráfico.',
        xpReward: 65,
        flashcard: {
          topic: 'Fórmula do Coeficiente Angular',
          question: 'Como determinar o coeficiente angular "a" dados dois pontos (x₁, y₁) e (x₂, y₂) da reta?',
          answer: 'Calcula-se a razão a = (y₂ - y₁) / (x₂ - x₁), que mede o quanto y varia para cada unidade aumentada em x.',
          explanation: 'Em funções afins, essa razão é constante em qualquer intervalo escolhido sobre a reta.',
          keyTakeaway: 'a = Δy / Δx entre quaisquer dois pontos'
        },
        multipleChoice: {
          topic: 'Lei a partir de Dois Pontos',
          question: 'Uma reta passa pelos pontos (1, 5) e (3, 11). Qual é a lei de formação dessa função?',
          options: [
            'f(x) = 2x + 3',
            'f(x) = 3x + 2',
            'f(x) = 6x - 1',
            'f(x) = 3x + 5'
          ],
          fifthOption: 'f(x) = 2x + 5',
          correctIndex: 1,
          explanation: 'a = (11 - 5)/(3 - 1) = 6/2 = 3. Substituindo (1, 5): 5 = 3(1) + b ⇒ b = 2. Logo, f(x) = 3x + 2.'
        },
        match: {
          topic: 'Comportamento Gráfico',
          instruction: 'Associe cada expressão ao comportamento da reta:',
          pairs: [
            { left: 'f(x) = 4x - 8', right: 'Crescente com raiz igual a x = 2' },
            { left: 'f(x) = -2x + 6', right: 'Decrescente cortando o eixo Y em y = 6' },
            { left: 'f(x) = 5', right: 'Função constante paralela ao eixo X' },
            { left: 'f(x) = -3x', right: 'Decrescente passando pela origem (0,0)' }
          ],
          explanation: 'O sinal de "a" define crescimento/decrescimento e o termo independente fixa a altura em x = 0.'
        },
        discursive: {
          topic: 'Estudo do Sinal',
          question: 'Para uma função decrescente f(x) = -2x + 10, para quais valores de x a função assume valores positivos (f(x) > 0)?',
          referenceAnswer: 'A raiz ocorre em -2x + 10 = 0, logo x = 5. Como a reta é decrescente (a < 0), f(x) será positiva para todo x menor que 5 (x < 5).',
          expectedKeywords: ['raiz', '5', 'decrescente', 'x < 5'],
          explanation: 'Em função decrescente, valores maiores que a raiz geram imagens negativas.'
        }
      },
      {
        stageTitle: 'Comparação de Planos & Ponto de Equilíbrio',
        description: 'Interseção de duas funções lineares em problemas contextualizados.',
        xpReward: 80,
        flashcard: {
          topic: 'Interseção de Retas',
          question: 'Como encontrar quando dois planos de telefonia ou aluguel passam a ter exatamente o mesmo custo?',
          answer: 'Igualam-se as duas expressões f(x) = g(x) para determinar a quantidade x de equilíbrio (ponto de interseção das retas).',
          explanation: 'Antes desse ponto vence o plano com menor taxa fixa; após ele vence o de menor coeficiente angular.',
          keyTakeaway: 'Equilíbrio: f(x) = g(x)'
        },
        multipleChoice: {
          topic: 'Decisão entre Planos',
          question: 'Plano A cobra R$ 30 fixos + R$ 2 por GB extra; Plano B cobra R$ 50 fixos + R$ 1 por GB extra. A partir de quantos GB extras o Plano B fica igual ou mais barato?',
          options: [
            '10 GB',
            '15 GB',
            '20 GB',
            '25 GB'
          ],
          fifthOption: '30 GB',
          correctIndex: 2,
          explanation: '30 + 2x = 50 + x ⇒ x = 20 GB. Acima de 20 GB, o Plano B custa menos por ter taxa variável menor.'
        },
        match: {
          topic: 'Análise de Custos',
          instruction: 'Relacione cada termo econômico à função afim de custo e receita:',
          pairs: [
            { left: 'Custo fixo mensal', right: 'Representado pelo coeficiente linear b' },
            { left: 'Custo por unidade produzida', right: 'Representado pelo coeficiente angular a' },
            { left: 'Ponto de nivelamento', right: 'Quantidade em que Receita iguala Custo Total' },
            { left: 'Lucro positivo', right: 'Ocorre quando a função Receita supera o Custo' }
          ],
          explanation: 'A leitura financeira do 1º grau é presença constante nas provas de Matemática do ENEM.'
        },
        discursive: {
          topic: 'Interpretação de Gráfico Linear',
          question: 'Se duas retas paralelas distintas representam duas funções f(x) e g(x) no plano cartesiano, o que podemos afirmar sobre seus coeficientes angulares?',
          referenceAnswer: 'Elas possuem exatamente o mesmo coeficiente angular (a₁ = a₂) e coeficientes lineares diferentes (b₁ ≠ b₂), mantendo a mesma taxa de variação.',
          expectedKeywords: ['mesmo coeficiente angular', 'inclinação', 'paralelas', 'b diferentes'],
          explanation: 'Retas paralelas nunca se cruzam porque crescem ou decrescem exatamente na mesma razão.'
        }
      }
    ]
  },
  {
    id: 'cur_mat_funcao_quadratica',
    subject: 'Matemática',
    topicTitle: 'Função Quadrática (2º Grau), Raízes e Vértice',
    aliases: ['funcao quadratica', 'funcao do 2 grau', 'funcao de segundo grau', 'equacao do 2 grau', 'bhaskara', 'vertice da parabola', 'parabola', 'discriminante', 'delta'],
    description: 'Concavidade da parábola, discriminante Δ, fórmula de Bhaskara e cálculo de máximo/mínimo.',
    lessons: [
      {
        stageTitle: 'Concavidade & Discriminante (Δ)',
        description: 'Sinal do coeficiente "a" e quantidade de raízes reais via Delta.',
        xpReward: 50,
        flashcard: {
          topic: 'Concavidade e Discriminante',
          question: 'Em f(x) = ax² + bx + c, o que determinam o sinal de "a" e o valor de Δ = b² - 4ac?',
          answer: 'a > 0 dá concavidade para cima (ponto mínimo); a < 0 dá concavidade para baixo (ponto máximo). Δ > 0 gera 2 raízes reais distintas; Δ = 0 gera 1 raiz real (tangencia o eixo X); Δ < 0 não possui raízes reais.',
          explanation: 'O termo independente "c" continua indicando o ponto onde a parábola corta o eixo Y.',
          keyTakeaway: 'a > 0: mínimo | a < 0: máximo | Δ define nº de raízes'
        },
        multipleChoice: {
          topic: 'Número de Raízes Reais',
          question: 'Para a função f(x) = x² - 6x + 9, qual é o comportamento da parábola em relação ao eixo X?',
          options: [
            'Não toca o eixo X em nenhum ponto',
            'Corta o eixo X em dois pontos distintos',
            'Tangencia o eixo X em um único ponto (x = 3)',
            'Tem concavidade voltada para baixo'
          ],
          fifthOption: 'Corta o eixo Y apenas na origem (0, 0)',
          correctIndex: 2,
          explanation: 'Δ = (-6)² - 4·1·9 = 36 - 36 = 0. Quando Δ = 0, a parábola apenas tangencia o eixo X no vértice x = 3.'
        },
        match: {
          topic: 'Anatomia da Parábola',
          instruction: 'Associe cada elemento de f(x) = ax² + bx + c ao seu significado:',
          pairs: [
            { left: 'Coeficiente a < 0', right: 'Parábola voltada para baixo com valor máximo' },
            { left: 'Termo independente c', right: 'Ponto (0, c) de interseção com o eixo Y' },
            { left: 'Discriminante Δ > 0', right: 'Existência de duas raízes reais diferentes' },
            { left: 'Soma das raízes (x₁ + x₂)', right: 'Equivale à razão -b/a pelas relações de Girard' }
          ],
          explanation: 'As relações de soma (-b/a) e produto (c/a) aceleram a resolução sem calcular toda a fórmula de Bhaskara.'
        },
        discursive: {
          topic: 'Significado de Δ < 0',
          question: 'Se uma função quadrática tem a > 0 e Δ < 0, o que se pode afirmar sobre o sinal de f(x) para qualquer número real x?',
          referenceAnswer: 'Como não há raízes reais e a concavidade é voltada para cima, toda a parábola fica acima do eixo X, tornando f(x) estritamente positiva para qualquer x real.',
          expectedKeywords: ['acima', 'positiva', 'não toca', 'raízes reais'],
          explanation: 'Sem raízes reais, a função não muda de sinal e preserva sempre o sinal do coeficiente "a".'
        }
      },
      {
        stageTitle: 'Vértice da Parábola (Máximos e Mínimos)',
        description: 'Uso de Xv e Yv para problemas de área máxima e lucro máximo.',
        xpReward: 65,
        flashcard: {
          topic: 'Coordenadas do Vértice',
          question: 'Quais são as fórmulas de Xv e Yv do vértice da parábola e o que cada uma responde?',
          answer: 'Xv = -b / (2a) indica ONDE (para qual x) ocorre o máximo ou mínimo; Yv = -Δ / (4a) (ou f(Xv)) indica QUAL É o valor máximo ou mínimo alcançado.',
          explanation: 'Lembrar dessa distinção evita responder Xv quando a questão pede o lucro ou altura máxima (Yv).',
          keyTakeaway: 'Xv = onde ocorre | Yv = valor máximo/mínimo'
        },
        multipleChoice: {
          topic: 'Altura Máxima de Lançamento',
          question: 'A altura h(t) em metros de um projétil é dada por h(t) = -5t² + 20t. Qual é a altura máxima atingida?',
          options: [
            '2 metros',
            '10 metros',
            '20 metros',
            '40 metros'
          ],
          fifthOption: '25 metros',
          correctIndex: 2,
          explanation: 'O instante máximo é tv = -20 / (2 · -5) = 2 s. Substituindo na função: h(2) = -5(4) + 20(2) = -20 + 40 = 20 m.'
        },
        match: {
          topic: 'Otimização Quadrática',
          instruction: 'Relacione a pergunta do problema ao parâmetro correto do vértice:',
          pairs: [
            { left: 'Em que instante atinge o topo?', right: 'Calcular a abscissa Xv = -b/(2a)' },
            { left: 'Qual o lucro máximo obtido?', right: 'Calcular a ordenada Yv = f(Xv)' },
            { left: 'Eixo de simetria da curva', right: 'Reta vertical x = Xv que divide a parábola ao meio' },
            { left: 'Média aritmética das raízes', right: 'Também coincide exatamente com o valor de Xv' }
          ],
          explanation: 'Por simetria, o vértice fica sempre exatamente na metade do caminho entre as duas raízes.'
        },
        discursive: {
          topic: 'Receita Máxima em Vendas',
          question: 'Explique passo a passo como encontrar o preço ideal de venda que maximiza a receita R(x) = -2x² + 80x.',
          referenceAnswer: 'Como o coeficiente a = -2 é negativo, a curva tem máximo no vértice. Calculamos Xv = -b / (2a) = -80 / (-4) = 20, que é o valor ideal para atingir a receita máxima.',
          expectedKeywords: ['vértice', '-b/(2a)', '20', 'máximo'],
          explanation: 'Identifique primeiro o sinal de "a" e depois calcule Xv.'
        }
      },
      {
        stageTitle: 'Forma Fatorada & Aplicações ENEM',
        description: 'Reconstrução da parábola a partir das raízes e interpretação física.',
        xpReward: 80,
        flashcard: {
          topic: 'Forma Fatorada',
          question: 'Como escrever a função quadrática conhecendo suas duas raízes reais x₁ e x₂ e outro ponto da curva?',
          answer: 'Usa-se a forma fatorada f(x) = a · (x - x₁) · (x - x₂), substituindo o ponto extra para achar o coeficiente "a".',
          explanation: 'Muito útil quando gráficos de provas mostram claramente onde a parábola cruza o eixo X.',
          keyTakeaway: 'f(x) = a(x - x₁)(x - x₂)'
        },
        multipleChoice: {
          topic: 'Construção pela Forma Fatorada',
          question: 'Uma parábola tem raízes 1 e 5 e passa pelo ponto (0, 10). Qual é o valor de seu coeficiente "a"?',
          options: [
            'a = 1',
            'a = 2',
            'a = -2',
            'a = 5'
          ],
          fifthOption: 'a = -1',
          correctIndex: 1,
          explanation: 'f(0) = a(0 - 1)(0 - 5) = 5a. Como f(0) = 10, tem-se 5a = 10 ⇒ a = 2.'
        },
        match: {
          topic: 'Formas da Função do 2º Grau',
          instruction: 'Associe cada representação à informação que ela revela imediatamente:',
          pairs: [
            { left: 'Forma geral ax² + bx + c', right: 'Mostra de imediato o corte no eixo Y (0, c)' },
            { left: 'Forma fatorada a(x - x₁)(x - x₂)', right: 'Mostra diretamente as duas raízes reais' },
            { left: 'Forma canônica a(x - Xv)² + Yv', right: 'Evidencia imediatamente as coordenadas do vértice' },
            { left: 'Produto das raízes P = c/a', right: 'Útil para descobrir a segunda raiz conhecendo uma' }
          ],
          explanation: 'Saber alternar entre as três representações economiza minutos preciosos no ENEM.'
        },
        discursive: {
          topic: 'Área Retangular Máxima',
          question: 'Um fazendeiro tem 40 metros de cerca para cercar um terreno retangular de lados x e (20 - x). Mostre como a função quadrática define a maior área possível.',
          referenceAnswer: 'A área é A(x) = x(20 - x) = -x² + 20x. O vértice ocorre em Xv = -20 / (-2) = 10 m (formando um quadrado 10x10), resultando na área máxima de 100 m².',
          expectedKeywords: ['-x² + 20x', '10', 'quadrado', '100'],
          explanation: 'Para perímetro fixo, o retângulo de maior área é sempre um quadrado.'
        }
      }
    ]
  },
  {
    id: 'cur_mat_porcentagem_juros',
    subject: 'Matemática',
    topicTitle: 'Porcentagem, Variações Sucessivas e Juros Compostos',
    aliases: ['porcentagem', 'juros simples', 'juros compostos', 'matematica financeira', 'desconto sucessivo', 'aumento percentual', 'montante'],
    description: 'Fator multiplicativo, aumentos e descontos em cadeia e diferença entre regime simples e composto.',
    lessons: [
      {
        stageTitle: 'Fator de Multiplicação Percentual',
        description: 'Aumentos, descontos e cálculo reverso do valor original.',
        xpReward: 50,
        flashcard: {
          topic: 'Fator Multiplicativo',
          question: 'Como aplicar aumentos e descontos percentuais usando apenas uma multiplicação?',
          answer: 'Para aumento de i%, multiplique por (1 + i/100). Para desconto de i%, multiplique por (1 - i/100). Ex: +18% = × 1,18; -35% = × 0,65.',
          explanation: 'Para descobrir o preço original após um ajuste já aplicado, basta dividir o preço final pelo fator.',
          keyTakeaway: 'Aumento: ×(1+i) | Desconto: ×(1-i)'
        },
        multipleChoice: {
          topic: 'Variação Percentual Sucessiva',
          question: 'Um produto de R$ 200,00 sofreu aumento de 20% e depois desconto de 20%. Qual é o valor final?',
          options: [
            'R$ 200,00',
            'R$ 192,00',
            'R$ 196,00',
            'R$ 208,00'
          ],
          fifthOption: 'R$ 180,00',
          correctIndex: 1,
          explanation: '200 × 1,20 × 0,80 = 200 × 0,96 = R$ 192,00 (queda líquida de 4%).'
        },
        match: {
          topic: 'Conversão para Fatores',
          instruction: 'Associe cada variação percentual ao seu fator multiplicativo equivalente:',
          pairs: [
            { left: 'Aumento de 25%', right: 'Multiplicar o valor por 1,25' },
            { left: 'Desconto de 15%', right: 'Multiplicar o valor por 0,85' },
            { left: 'Dobrar de valor (+100%)', right: 'Multiplicar o valor por 2,00' },
            { left: 'Dois descontos de 10%', right: 'Multiplicar por 0,90 × 0,90 = 0,81 (-19%)' }
          ],
          explanation: 'Fatores permitem compor várias taxas sem confusão de base.'
        },
        discursive: {
          topic: 'Retorno ao Valor Original',
          question: 'Se o preço de um livro caiu 20%, de quantos por cento ele deve subir para voltar ao valor inicial?',
          referenceAnswer: 'Deve subir 25%. Se custava 100 e caiu para 80, o aumento de 20 sobre 80 representa 20/80 = 0,25 = 25%.',
          expectedKeywords: ['25%', '80', 'base', '20/80'],
          explanation: 'A taxa de volta incide sobre o novo preço reduzido, exigindo percentual maior.'
        }
      },
      {
        stageTitle: 'Juros Simples vs Juros Compostos',
        description: 'Crescimento linear (PA) versus crescimento exponencial (PG).',
        xpReward: 65,
        flashcard: {
          topic: 'Fórmulas de Juros',
          question: 'Qual a diferença matemática entre Juros Simples e Juros Compostos?',
          answer: 'Nos Juros Simples (J = C · i · t), a taxa incide sempre sobre o capital inicial (crescimento linear). Nos Compostos (M = C · (1 + i)^t), incide sobre o montante acumulado (crescimento exponencial).',
          explanation: 'Taxa "i" e tempo "t" devem estar sempre na mesma unidade (ambos ao mês ou ambos ao ano).',
          keyTakeaway: 'Simples: J = C·i·t | Compostos: M = C(1+i)^t'
        },
        multipleChoice: {
          topic: 'Montante em Juros Compostos',
          question: 'Um capital de R$ 1.000,00 aplicado a juros compostos de 10% ao mês durante 2 meses gera qual montante?',
          options: [
            'R$ 1.200,00',
            'R$ 1.210,00',
            'R$ 1.120,00',
            'R$ 1.331,00'
          ],
          fifthOption: 'R$ 1.100,00',
          correctIndex: 1,
          explanation: 'M = 1000 × (1 + 0,10)² = 1000 × 1,21 = R$ 1.210,00.'
        },
        match: {
          topic: 'Comparação Financeira',
          instruction: 'Associe cada grandeza financeira à sua definição:',
          pairs: [
            { left: 'Capital (C)', right: 'Valor inicial investido ou emprestado' },
            { left: 'Montante (M)', right: 'Soma do capital inicial com os juros acumulados (C + J)' },
            { left: 'Regime Simples', right: 'Juros constantes a cada período (função do 1º grau)' },
            { left: 'Regime Composto', right: 'Juros sobre juros com crescimento exponencial' }
          ],
          explanation: 'Bancos, cartões e investimentos operam majoritariamente em juros compostos.'
        },
        discursive: {
          topic: 'Taxa e Tempo Compatíveis',
          question: 'Por que devemos converter uma taxa anual para mensal antes de calcular um financiamento parcelado em meses?',
          referenceAnswer: 'Porque as fórmulas de juros exigem que a taxa "i" e o prazo "t" estejam expressos na mesma unidade temporal para que cada ciclo de capitalização corresponda corretamente ao período da taxa.',
          expectedKeywords: ['mesma unidade', 'taxa', 'tempo', 'período'],
          explanation: 'Misturar taxa ao ano com t em meses gera erro grave de grandeza.'
        }
      },
      {
        stageTitle: 'Parcelamento e Desconto à Vista',
        description: 'Análise de juros embutidos em compras parceladas.',
        xpReward: 80,
        flashcard: {
          topic: 'Juros Embutidos no Parcelamento',
          question: 'Como verificar a taxa de juros cobrada numa compra que custa P à vista ou é paga em uma entrada + parcela futura?',
          answer: 'Desconte a entrada do preço à vista para achar o saldo realmente financiado. Compare esse saldo devedor com o valor da parcela futura paga a prazo.',
          explanation: 'A parcela de entrada paga no ato da compra não gera juros!',
          keyTakeaway: 'Financiado = À Vista - Entrada'
        },
        multipleChoice: {
          topic: 'Cálculo de Taxa Real',
          question: 'Um celular custa R$ 1.000,00 à vista. A loja oferece entrada de R$ 500,00 e mais uma parcela de R$ 600,00 após 1 mês. Qual é a taxa mensal de juros sobre o valor financiado?',
          options: [
            '10% ao mês',
            '15% ao mês',
            '20% ao mês',
            '25% ao mês'
          ],
          fifthOption: '12% ao mês',
          correctIndex: 2,
          explanation: 'Saldo financiado = 1000 - 500 = R$ 500. Pagou R$ 600 (+R$ 100 de juros). 100 / 500 = 0,20 = 20% a.m.'
        },
        match: {
          topic: 'Finanças Cotidianas',
          instruction: 'Associe cada conceito ao seu significado prático em compras:',
          pairs: [
            { left: 'Valor presente', right: 'Quanto a dívida vale hoje se quitada à vista' },
            { left: 'Taxa real de juros', right: 'Rendimento descontando os efeitos da inflação' },
            { left: 'Entrada no ato', right: 'Parcela que não sofre incidência de juros' },
            { left: 'Acréscimo sobre base menor', right: 'Exige porcentagem maior que a queda equivalente' }
          ],
          explanation: 'Esse raciocínio aparece recorrentemente nas questões financeiras do ENEM.'
        },
        discursive: {
          topic: 'Decisão de Investimento',
          question: 'Se você tem o dinheiro para pagar à vista com 10% de desconto ou aplicar esse dinheiro rendendo 1% ao mês por um mês, qual opção é financeiramente melhor?',
          referenceAnswer: 'Pagar à vista com 10% de desconto é muito mais vantajoso, pois o desconto de 10% em um mês supera amplamente o rendimento financeiro de 1% no mesmo período.',
          expectedKeywords: ['à vista', '10%', 'supera', '1%'],
          explanation: 'Compare sempre o percentual do desconto à vista com o rendimento alternativo do capital.'
        }
      }
    ]
  },
  {
    id: 'cur_mat_combinatoria_probabilidade',
    subject: 'Matemática',
    topicTitle: 'Análise Combinatória e Probabilidade',
    aliases: ['analise combinatoria', 'combinatoria', 'probabilidade', 'permutacao', 'arranjo', 'combinacao', 'fatorial', 'contagem'],
    description: 'Princípio multiplicativo, distinção entre arranjo e combinação, anagramas e probabilidade condicional.',
    lessons: [
      {
        stageTitle: 'Princípio Multiplicativo & Arranjo vs Combinação',
        description: 'Critério definitivo para saber quando a ordem importa ou não.',
        xpReward: 50,
        flashcard: {
          topic: 'Arranjo vs Combinação',
          question: 'Qual é o teste rápido para decidir entre Arranjo e Combinação na Análise Combinatória?',
          answer: 'Inverta mentalmente a ordem de dois elementos escolhidos: se o resultado mudar (ex: senha, pódio, presidente/vice), a ordem IMPORTA → Arranjo. Se permanecer o mesmo grupo (ex: comissão, equipe), a ordem NÃO importa → Combinação.',
          explanation: 'Na Combinação C(n,p) = n! / [p!(n-p)!], a divisão por p! elimina as repetições de ordem.',
          keyTakeaway: 'Ordem importa = Arranjo | Não importa = Combinação'
        },
        multipleChoice: {
          topic: 'Formação de Comissões',
          question: 'De quantas maneiras podemos formar uma comissão de 3 alunos escolhidos entre 6 candidatos disponíveis?',
          options: [
            '120 maneiras',
            '20 maneiras',
            '18 maneiras',
            '60 maneiras'
          ],
          fifthOption: '15 maneiras',
          correctIndex: 1,
          explanation: 'Em uma comissão sem cargos distintos, a ordem não importa: C(6,3) = (6 × 5 × 4) / (3 × 2 × 1) = 20.'
        },
        match: {
          topic: 'Técnicas de Contagem',
          instruction: 'Associe cada situação à técnica combinatória adequada:',
          pairs: [
            { left: 'Pódio de 1º, 2º e 3º lugar', right: 'Arranjo simples (a ordem altera o resultado)' },
            { left: 'Escolha de 3 sabores de sorvete', right: 'Combinação simples (ordem não altera o copo)' },
            { left: 'Anagramas da palavra BANANA', right: 'Permutação com elementos repetidos (6! / 3!2!)' },
            { left: 'Senhas com 4 dígitos distintos', right: 'Princípio Multiplicativo (10 × 9 × 8 × 7)' }
          ],
          explanation: 'Classificar corretamente o problema antes de aplicar fórmulas evita 90% dos erros em combinatória.'
        },
        discursive: {
          topic: 'Fatorial na Divisão da Combinação',
          question: 'Por que dividimos o número de arranjos por p! para encontrar a fórmula da Combinação C(n, p)?',
          referenceAnswer: 'Porque cada grupo de p elementos distintos pode ser reordenado de p! maneiras diferentes. Dividir por p! remove essas reordenações equivalentes para contar cada subconjunto apenas uma vez.',
          expectedKeywords: ['ordem', 'p!', 'repetidas', 'uma vez'],
          explanation: 'Cada subconjunto de tamanho p gera exatamente p! arranjos distintos.'
        }
      },
      {
        stageTitle: 'Permutações & Anagramas',
        description: 'Anagramas com letras repetidas e blocos juntos.',
        xpReward: 65,
        flashcard: {
          topic: 'Permutação com Repetição',
          question: 'Como calcular o número de anagramas de uma palavra com letras repetidas?',
          answer: 'Divide-se o fatorial do total de letras pelos fatoriais das quantidades de cada letra repetida: P = n! / (a! · b! · ...).',
          explanation: 'Se duas letras precisarem ficar sempre juntas, trate-as inicialmente como um único bloco e multiplique pelas permutações internas.',
          keyTakeaway: 'n! dividido pelo fatorial das repetições'
        },
        multipleChoice: {
          topic: 'Anagramas Clássicos',
          question: 'Quantos anagramas distintos podem ser formados com todas as letras da palavra CASA?',
          options: [
            '24 anagramas',
            '12 anagramas',
            '6 anagramas',
            '16 anagramas'
          ],
          fifthOption: '8 anagramas',
          correctIndex: 1,
          explanation: 'São 4 letras com a letra A repetida 2 vezes: P = 4! / 2! = 24 / 2 = 12.'
        },
        match: {
          topic: 'Casos de Permutação',
          instruction: 'Associe cada restrição à estratégia de resolução:',
          pairs: [
            { left: 'Duas vogais sempre juntas', right: 'Agrupar em 1 bloco e multiplicar por 2!' },
            { left: 'Começa obrigatoriamente por consoante', right: 'Preencher primeiro a posição com restrição' },
            { left: 'Permutação simples de n objetos', right: 'Total igual a n! (n fatorial)' },
            { left: '0! (zero fatorial)', right: 'Vale exatamente 1 por definição matemática' }
          ],
          explanation: 'Sempre resolva primeiro as casas com restrição no princípio multiplicativo.'
        },
        discursive: {
          topic: 'Prioridade das Restrições',
          question: 'Ao montar números pares de 3 algarismos distintos usando {1, 2, 3, 4, 5}, por qual posição devemos começar a contagem?',
          referenceAnswer: 'Devemos começar pelo último algarismo (unidades), pois é ele quem carrega a restrição de paridade (só aceita 2 ou 4, ou seja, 2 possibilidades).',
          expectedKeywords: ['último', 'unidades', 'par', 'restrição'],
          explanation: 'Começar pelas restrições impede contar escolhas inválidas ou ambíguas.'
        }
      },
      {
        stageTitle: 'Probabilidade Simples & Condicional',
        description: 'Espaço amostral, evento complementar e probabilidade dado que ocorreu outro evento.',
        xpReward: 80,
        flashcard: {
          topic: 'Probabilidade Condicional',
          question: 'Como reconhecer e calcular uma Probabilidade Condicional P(A|B)?',
          answer: 'Expressões como "sabendo que", "dado que" ou "escolhendo apenas entre os..." restringem o denominador ao novo subconjunto B: P(A|B) = n(A ∩ B) / n(B).',
          explanation: 'O segredo está em reduzir imediatamente o espaço amostral total para o grupo já garantido pelo enunciado.',
          keyTakeaway: 'Condicional restringe o denominador para n(B)'
        },
        multipleChoice: {
          topic: 'Evento Complementar',
          question: 'Ao lançar um dado honesto de 6 faces, qual é a probabilidade de NÃO sair o número 6?',
          options: [
            '1/6',
            '1/2',
            '5/6',
            '2/3'
          ],
          fifthOption: '1/3',
          correctIndex: 2,
          explanation: 'P(não 6) = 1 - P(6) = 1 - 1/6 = 5/6.'
        },
        match: {
          topic: 'Leis da Probabilidade',
          instruction: 'Associe cada conceito probabilístico à sua fórmula:',
          pairs: [
            { left: 'Probabilidade simples P(A)', right: 'Casos favoráveis divididos pelo espaço amostral' },
            { left: 'Evento complementar P(Ā)', right: '1 - P(A) (útil para "pelo menos um")' },
            { left: 'Eventos independentes (E)', right: 'Multiplicação das chances: P(A) × P(B)' },
            { left: 'União P(A ∪ B)', right: 'P(A) + P(B) - P(A ∩ B)' }
          ],
          explanation: 'Sempre que ler "pelo menos um", calcule 1 menos a chance de nenhum acontecer.'
        },
        discursive: {
          topic: 'Uso do Complementar',
          question: 'Ao lançar uma moeda 3 vezes, explique por que calcular a chance de sair "pelo menos uma cara" fica mais fácil usando o evento complementar.',
          referenceAnswer: 'Porque o oposto de "pelo menos uma cara" é "nenhuma cara" (três coroas, chance 1/8). Subtraindo de 1, obtém-se diretamente 1 - 1/8 = 7/8 sem listar todos os 7 casos.',
          expectedKeywords: ['nenhuma cara', 'coroas', '1 - 1/8', '7/8'],
          explanation: 'O complementar transforma múltiplas combinações em apenas um caso extremo.'
        }
      }
    ]
  },
  {
    id: 'cur_mat_geometria',
    subject: 'Matemática',
    topicTitle: 'Geometria Plana, Espacial e Trigonometria',
    aliases: ['geometria', 'geometria espacial', 'geometria plana', 'trigonometria', 'area e volume', 'prismas', 'cilindro', 'cone', 'esfera', 'pitagoras', 'seno cosseno'],
    description: 'Áreas notáveis, Teorema de Pitágoras, conversão litros/m³ e volumes de sólidos.',
    lessons: [
      {
        stageTitle: 'Geometria Plana & Teorema de Pitágoras',
        description: 'Áreas de figuras planas, triângulos retângulos e semelhança.',
        xpReward: 50,
        flashcard: {
          topic: 'Teorema de Pitágoras & Triângulos Notáveis',
          question: 'O que afirma o Teorema de Pitágoras e quais são os dois ternos pitagóricos mais comuns em provas?',
          answer: 'Em todo triângulo retângulo, a² = b² + c² (hipotenusa ao quadrado igual à soma dos quadrados dos catetos). Ternos clássicos: (3, 4, 5) e (5, 12, 13) e seus múltiplos.',
          explanation: 'Reconhecer múltiplos de (3, 4, 5) como (6, 8, 10) ou (30, 40, 50) evita contas demoradas.',
          keyTakeaway: 'a² = b² + c² | Ternos: 3-4-5 e 5-12-13'
        },
        multipleChoice: {
          topic: 'Área do Trapézio',
          question: 'Um terreno em formato de trapézio tem bases de 12 m e 8 m e altura de 5 m. Qual é a sua área?',
          options: [
            '40 m²',
            '50 m²',
            '60 m²',
            '100 m²'
          ],
          fifthOption: '20 m²',
          correctIndex: 1,
          explanation: 'A = [(B + b) · h] / 2 = [(12 + 8) · 5] / 2 = (20 · 5) / 2 = 50 m².'
        },
        match: {
          topic: 'Áreas Fundamentais',
          instruction: 'Associe cada figura plana à sua fórmula de área:',
          pairs: [
            { left: 'Triângulo qualquer', right: '(base × altura) / 2' },
            { left: 'Círculo de raio r', right: 'π · r²' },
            { left: 'Losango (diagonais D e d)', right: '(D · d) / 2' },
            { left: 'Triângulo equilátero de lado L', right: '(L² · √3) / 4' }
          ],
          explanation: 'Essas quatro expressões resolvem quase todas as questões de geometria plana.'
        },
        discursive: {
          topic: 'Razão entre Áreas Semelhantes',
          question: 'Se dobrarmos todas as dimensões lineares (comprimento e largura) de uma planta retangular, o que acontece com a sua área?',
          referenceAnswer: 'A área fica multiplicada por 4 (quadrado da razão de semelhança k = 2, logo k² = 4), pois tanto o comprimento quanto a largura dobram simultaneamente.',
          expectedKeywords: ['quadruplica', '4', 'quadrado', 'dobram'],
          explanation: 'Em figuras semelhantes, comprimentos variam por k, áreas por k² e volumes por k³.'
        }
      },
      {
        stageTitle: 'Conversão de Unidades & Sólidos Prismáticos',
        description: 'Volume de prismas, cilindros e relação entre m³, dm³ e litros.',
        xpReward: 65,
        flashcard: {
          topic: 'Relação Volume × Capacidade',
          question: 'Qual é a equivalência exata entre m³, dm³, cm³ e litros?',
          answer: '1 m³ = 1.000 litros; 1 dm³ = 1 litro; 1 cm³ = 1 mililitro (mL).',
          explanation: 'Para converter metros cúbicos em litros, multiplique por 1.000; de litros para m³, divida por 1.000.',
          keyTakeaway: '1 m³ = 1.000 L | 1 dm³ = 1 L | 1 cm³ = 1 mL'
        },
        multipleChoice: {
          topic: 'Volume do Cilindro',
          question: 'Usando π = 3, qual o volume de uma caixa-d’água cilíndrica de raio 2 m e altura 3 m?',
          options: [
            '18 m³',
            '36 m³',
            '12 m³',
            '24 m³'
          ],
          fifthOption: '54 m³',
          correctIndex: 1,
          explanation: 'V = π · r² · h = 3 · 2² · 3 = 3 · 4 · 3 = 36 m³ (equivalente a 36.000 litros).'
        },
        match: {
          topic: 'Fórmulas de Volume',
          instruction: 'Associe cada sólido geométrico à sua fórmula de volume:',
          pairs: [
            { left: 'Prisma reto ou Paralelepípedo', right: 'Área da base × altura (Ab · h)' },
            { left: 'Cilindro circular', right: 'π · r² · h' },
            { left: 'Cone ou Pirâmide', right: '(Área da base × altura) / 3' },
            { left: 'Esfera de raio R', right: '(4/3) · π · R³' }
          ],
          explanation: 'Sólidos "com ponta" (pirâmide e cone) sempre têm o fator 1/3.'
        },
        discursive: {
          topic: 'Cone vs Cilindro',
          question: 'Um cone e um cilindro possuem a mesma base e a mesma altura. Quantos cones cheios de água são necessários para encher o cilindro?',
          referenceAnswer: 'São necessários exatamente 3 cones, pois o volume do cone corresponde a um terço (1/3) do volume do cilindro de mesma base e altura.',
          expectedKeywords: ['3', 'um terço', '1/3', 'mesma base'],
          explanation: 'Essa proporção 3:1 entre cilindro e cone é cobrada com frequência em problemas práticos.'
        }
      },
      {
        stageTitle: 'Trigonometria no Triângulo Retângulo',
        description: 'Razões SOH-CAH-TOA e ângulos notáveis de 30°, 45° e 60°.',
        xpReward: 80,
        flashcard: {
          topic: 'Razões Trigonométricas (SOH-CAH-TOA)',
          question: 'Como definir Seno, Cosseno e Tangente de um ângulo agudo em um triângulo retângulo?',
          answer: 'Seno = Cateto Oposto / Hipotenusa; Cosseno = Cateto Adjacente / Hipotenusa; Tangente = Cateto Oposto / Cateto Adjacente.',
          explanation: 'Ângulos notáveis: sen 30° = cos 60° = 1/2; sen 45° = cos 45° = √2/2; sen 60° = cos 30° = √3/2.',
          keyTakeaway: 'SOH-CAH-TOA + Tabela 30°/45°/60°'
        },
        multipleChoice: {
          topic: 'Aplicação de Tangente',
          question: 'Uma rampa forma 45° com o chão plano. Se sua projeção horizontal mede 6 metros, qual é a altura alcançada no topo?',
          options: [
            '3 metros',
            '6 metros',
            '6√2 metros',
            '12 metros'
          ],
          fifthOption: '3√2 metros',
          correctIndex: 1,
          explanation: 'tg(45°) = 1 = altura / projeção horizontal. Logo, altura = 6 × 1 = 6 metros.'
        },
        match: {
          topic: 'Valores Notáveis',
          instruction: 'Associe cada razão trigonométrica ao seu valor exato:',
          pairs: [
            { left: 'sen(30°)', right: '1/2 (igual a cos 60°)' },
            { left: 'tg(45°)', right: '1 (catetos iguais no triângulo retângulo)' },
            { left: 'cos(45°)', right: '√2 / 2' },
            { left: 'tg(60°)', right: '√3' }
          ],
          explanation: 'Lembrar que sen(x) = cos(90° - x) ajuda a conferir a tabela rapidamente.'
        },
        discursive: {
          topic: 'Relação Fundamental',
          question: 'Qual é a Relação Fundamental da Trigonometria e para que ela serve?',
          referenceAnswer: 'É sen²(α) + cos²(α) = 1. Ela permite encontrar o cosseno de um ângulo conhecendo apenas o seu seno (ou vice-versa).',
          expectedKeywords: ['sen²', 'cos²', '1', 'encontrar'],
          explanation: 'Essa identidade decorre diretamente do Teorema de Pitágoras no círculo unitário.'
        }
      }
    ]
  },
  {
    id: 'cur_mat_progressoes_log',
    subject: 'Matemática',
    topicTitle: 'Progressões (PA e PG), Exponenciais e Logaritmos',
    aliases: ['progressao aritmetica', 'progressao geometrica', 'pa e pg', 'logaritmo', 'funcao logaritmica', 'funcao exponencial', 'exponencial'],
    description: 'Termo geral e soma de PA/PG, equações exponenciais e propriedades operatórias dos logaritmos.',
    lessons: [
      {
        stageTitle: 'Progressão Aritmética (PA) vs Geométrica (PG)',
        description: 'Diferença entre razão somada (r) e razão multiplicada (q).',
        xpReward: 50,
        flashcard: {
          topic: 'PA vs PG',
          question: 'Como diferenciar rapidamente uma PA de uma PG pelas suas leis de formação?',
          answer: 'Na PA, cada termo soma uma razão constante r: an = a₁ + (n - 1)r. Na PG, cada termo multiplica por uma razão constante q: an = a₁ · q^(n - 1).',
          explanation: 'A soma de n termos da PA é S = (a₁ + an)·n / 2.',
          keyTakeaway: 'PA soma r | PG multiplica por q'
        },
        multipleChoice: {
          topic: 'Termo Geral de PA',
          question: 'Em uma PA com primeiro termo a₁ = 4 e razão r = 3, qual é o 10º termo (a₁₀)?',
          options: [
            '30',
            '31',
            '34',
            '27'
          ],
          fifthOption: '37',
          correctIndex: 1,
          explanation: 'a₁₀ = 4 + (10 - 1) · 3 = 4 + 27 = 31.'
        },
        match: {
          topic: 'Sequências Numéricas',
          instruction: 'Associe cada expressão ao conceito correspondente:',
          pairs: [
            { left: 'Razão r de uma PA', right: 'Diferença constante entre termos consecutivos (a₂ - a₁)' },
            { left: 'Razão q de uma PG', right: 'Quociente constante entre termos consecutivos (a₂ / a₁)' },
            { left: 'Soma da PA finita', right: '[(a₁ + an) · n] / 2' },
            { left: 'PG infinita convergente (|q| < 1)', right: 'Soma dada por S∞ = a₁ / (1 - q)' }
          ],
          explanation: 'Quando |q| < 1, os termos diminuem até zero e a soma infinita converge.'
        },
        discursive: {
          topic: 'Soma de Gauss',
          question: 'Explique a ideia por trás da fórmula da soma da PA S = (a₁ + an)·n / 2.',
          referenceAnswer: 'Ao somar termos equidistantes dos extremos (primeiro + último, segundo + penúltimo), todos os pares resultam na mesma soma (a₁ + an). Como há n/2 pares, multiplica-se pela quantidade de pares.',
          expectedKeywords: ['extremos', 'mesma soma', 'pares', 'n/2'],
          explanation: 'Método atribuído ao matemático Gauss para somar de 1 a 100 em segundos.'
        }
      },
      {
        stageTitle: 'Função Exponencial & Decaimento',
        description: 'Meia-vida radioativa, crescimento bacteriano e base maior ou menor que 1.',
        xpReward: 65,
        flashcard: {
          topic: 'Crescimento e Decaimento Exponencial',
          question: 'Na função f(x) = a^x (a > 0, a ≠ 1), quando o gráfico é crescente e quando é decrescente?',
          answer: 'Se a > 1, a função é crescente (ex: crescimento populacional ou juros). Se 0 < a < 1, é decrescente (ex: meia-vida radioativa). A curva sempre passa por (0, 1) e nunca toca o eixo X.',
          explanation: 'Em problemas de meia-vida, a quantidade cai pela metade (× 1/2) a cada intervalo fixo de tempo.',
          keyTakeaway: 'a > 1 cresce | 0 < a < 1 decresce'
        },
        multipleChoice: {
          topic: 'Meia-Vida Exponencial',
          question: 'Uma amostra de 80 g tem meia-vida de 2 horas. Quantos gramas restarão após 6 horas?',
          options: [
            '40 g',
            '20 g',
            '10 g',
            '5 g'
          ],
          fifthOption: '15 g',
          correctIndex: 2,
          explanation: '6 h / 2 h = 3 meias-vidas. Logo: 80 × (1/2)³ = 80 / 8 = 10 g.'
        },
        match: {
          topic: 'Propriedades Exponenciais',
          instruction: 'Associe cada expressão ao seu significado matemático:',
          pairs: [
            { left: 'f(0) = a⁰', right: 'Vale sempre 1 para qualquer base positiva' },
            { left: 'Base 0 < a < 1', right: 'Decaimento exponencial assintótico ao eixo X' },
            { left: 'a^m · a^n', right: 'Conserva a base e soma os expoentes (a^(m+n))' },
            { left: 'Meia-vida (t₁/₂)', right: 'Tempo necessário para metade da amostra decair' }
          ],
          explanation: 'Reduzir potências à mesma base resolve equações exponenciais diretamente.'
        },
        discursive: {
          topic: 'Imagem Positiva',
          question: 'Por que uma função exponencial simples f(x) = 2^x nunca assume o valor zero ou valores negativos?',
          referenceAnswer: 'Porque uma base positiva elevada a qualquer expoente real sempre produz um resultado estritamente positivo, aproximando-se de zero quando x tende ao infinito negativo sem jamais atingi-lo.',
          expectedKeywords: ['base positiva', 'positivo', 'nunca zero', 'expoente'],
          explanation: 'Expoentes negativos apenas invertem a base (ex: 2⁻³ = 1/8 > 0).'
        }
      },
      {
        stageTitle: 'Logaritmos & Escalas (pH e Richter)',
        description: 'Definição log_a(b) = x ⇔ a^x = b e propriedades operatórias.',
        xpReward: 80,
        flashcard: {
          topic: 'Definição e Propriedades do Logaritmo',
          question: 'Qual é a definição fundamental do logaritmo e suas 3 propriedades operatórias principais?',
          answer: 'log_b(a) = x ⇔ b^x = a (com a > 0, b > 0 e b ≠ 1). Propriedades: log(x·y) = log x + log y; log(x/y) = log x - log y; log(x^k) = k · log x ("regra do tombo").',
          explanation: 'Usado no ENEM em escalas de pH, decibéis sonoros e escala Richter de terremotos.',
          keyTakeaway: 'Produto→Soma | Quociente→Subtração | Expoente→Tombo'
        },
        multipleChoice: {
          topic: 'Cálculo com Logaritmos',
          question: 'Sabendo que log₁₀(2) ≈ 0,30 e log₁₀(3) ≈ 0,48, qual é o valor aproximado de log₁₀(6)?',
          options: [
            '0,14',
            '0,18',
            '0,78',
            '1,60'
          ],
          fifthOption: '0,90',
          correctIndex: 2,
          explanation: 'log(6) = log(2 × 3) = log(2) + log(3) ≈ 0,30 + 0,48 = 0,78.'
        },
        match: {
          topic: 'Regras dos Logaritmos',
          instruction: 'Associe cada propriedade logarítmica ao seu resultado:',
          pairs: [
            { left: 'log_b(1)', right: 'Vale sempre 0 (pois b⁰ = 1)' },
            { left: 'log_b(b)', right: 'Vale sempre 1 (pois b¹ = b)' },
            { left: 'log(A / B)', right: 'Equivale a log(A) - log(B)' },
            { left: 'log(A^n)', right: 'Equivale a n · log(A)' }
          ],
          explanation: 'O logaritmo transforma multiplicações em somas e potências em produtos.'
        },
        discursive: {
          topic: 'Escala Logarítmica Richter',
          question: 'Na escala Richter, se um terremoto tem magnitude 7 e outro tem magnitude 5, quantas vezes maior é a amplitude das ondas do terremoto de magnitude 7?',
          referenceAnswer: 'Como cada unidade na escala base 10 multiplica a amplitude por 10, uma diferença de 2 pontos (7 - 5 = 2) representa amplitude 10² = 100 vezes maior.',
          expectedKeywords: ['100 vezes', 'base 10', 'diferença de 2', '10²'],
          explanation: 'Pequenas diferenças numa escala logarítmica representam saltos enormes em grandeza real.'
        }
      }
    ]
  },

  // ===================== FÍSICA =====================
  {
    id: 'cur_fis_cinematica_dinamica',
    subject: 'Física',
    topicTitle: 'Cinemática e Leis de Newton (Dinâmica)',
    aliases: ['cinematica', 'leis de newton', 'dinamica', 'velocidade media', 'mruv', 'mru', 'aceleracao', 'inercia', 'forca resultante', 'acao e reacao', 'atrito'],
    description: 'Movimento uniforme e variado, gráficos v×t e as três Leis de Newton com força de atrito.',
    lessons: [
      {
        stageTitle: 'Cinemática: MRU, MRUV e Gráficos',
        description: 'Velocidade média, aceleração e área sob o gráfico v × t.',
        xpReward: 50,
        flashcard: {
          topic: 'Conversão km/h ↔ m/s & Gráfico v × t',
          question: 'Como converter km/h para m/s e o que representa a área sob um gráfico Velocidade × Tempo?',
          answer: 'Para passar de km/h para m/s, divida por 3,6 (e multiplique por 3,6 no sentido inverso). A área sob a curva do gráfico v × t equivale numericamente ao deslocamento ΔS.',
          explanation: 'No MRUV (aceleração constante), vale v = v₀ + a·t e Torricelli v² = v₀² + 2·a·ΔS.',
          keyTakeaway: '÷ 3,6 → m/s | Área de (v × t) = ΔS'
        },
        multipleChoice: {
          topic: 'Velocidade Média',
          question: 'Um carro percorre 180 km em 2 horas. Qual é a sua velocidade média em m/s?',
          options: [
            '90 m/s',
            '25 m/s',
            '50 m/s',
            '15 m/s'
          ],
          fifthOption: '30 m/s',
          correctIndex: 1,
          explanation: 'v = 180 / 2 = 90 km/h. Dividindo por 3,6: 90 / 3,6 = 25 m/s.'
        },
        match: {
          topic: 'Equações da Cinemática',
          instruction: 'Associe cada conceito cinemático à sua descrição:',
          pairs: [
            { left: 'Movimento Uniforme (MRU)', right: 'Velocidade constante e aceleração igual a zero' },
            { left: 'Equação de Torricelli', right: 'Relaciona v² e ΔS sem depender do tempo t' },
            { left: 'Área do gráfico v × t', right: 'Calcula o deslocamento total ΔS percorrido' },
            { left: 'Aceleração escalar média', right: 'Razão Δv / Δt medida em m/s²' }
          ],
          explanation: 'Quando o problema não informa nem pede o tempo, Torricelli costuma ser a via direta.'
        },
        discursive: {
          topic: 'Frenagem e Distância',
          question: 'Pela equação de Torricelli (v² = v₀² + 2aΔS), se um carro dobra sua velocidade inicial mantendo a mesma desaceleração dos freios, o que ocorre com a distância de frenagem?',
          referenceAnswer: 'A distância de frenagem fica multiplicada por 4 (quadruplica), pois ΔS é proporcional ao quadrado da velocidade inicial (v₀²).',
          expectedKeywords: ['quadruplica', '4 vezes', 'quadrado', 'proporcional'],
          explanation: 'É por isso que pequenas elevações de velocidade aumentam muito o risco de colisões.'
        }
      },
      {
        stageTitle: 'As Três Leis de Newton',
        description: 'Inércia, Princípio Fundamental (FR = m·a) e Ação e Reação.',
        xpReward: 65,
        flashcard: {
          topic: 'Leis de Newton & Par Ação-Reação',
          question: 'Por que as forças de Ação e Reação (3ª Lei de Newton) nunca se anulam?',
          answer: 'Porque possuem mesma intensidade e direção e sentidos opostos, mas atuam obrigatoriamente em CORPOS DIFERENTES. Só se anulam forças aplicadas ao mesmo corpo.',
          explanation: 'A 1ª Lei (Inércia) explica por que passageiros vão para frente quando o ônibus freia bruscamente.',
          keyTakeaway: 'Ação e Reação: mesma intensidade, corpos distintos'
        },
        multipleChoice: {
          topic: '2ª Lei de Newton',
          question: 'Um bloco de 5 kg está em repouso sobre uma superfície lisa sem atrito e recebe força horizontal resultante de 20 N. Qual aceleração ele adquire?',
          options: [
            '0,25 m/s²',
            '4 m/s²',
            '15 m/s²',
            '100 m/s²'
          ],
          fifthOption: '25 m/s²',
          correctIndex: 1,
          explanation: 'Pela 2ª Lei: FR = m · a ⇒ 20 = 5 · a ⇒ a = 4 m/s².'
        },
        match: {
          topic: 'Princípios da Dinâmica',
          instruction: 'Associe cada lei ou força à sua definição:',
          pairs: [
            { left: '1ª Lei (Inércia)', right: 'Tendência de manter repouso ou MRU se FR = 0' },
            { left: '2ª Lei (FR = m · a)', right: 'Aceleração é proporcional à força resultante' },
            { left: '3ª Lei (Ação e Reação)', right: 'Forças mútuas de igual módulo em corpos distintos' },
            { left: 'Força Peso (P = m · g)', right: 'Atração gravitacional proporcional à massa local' }
          ],
          explanation: 'Massa é invariável no universo; já o Peso depende da gravidade local.'
        },
        discursive: {
          topic: 'Inércia e Cinto de Segurança',
          question: 'Explique, com base nas Leis de Newton, qual é a função física do cinto de segurança e do encosto de cabeça em automóveis.',
          referenceAnswer: 'Em freadas ou colisões frontais, o carro para bruscamente, mas por inércia (1ª Lei) o corpo tende a continuar em movimento para frente; o cinto aplica a força que o retém. Já em batidas traseiras, o encosto impede a cabeça de ficar para trás por inércia.',
          expectedKeywords: ['inércia', '1ª lei', 'continuar em movimento', 'força'],
          explanation: 'Inércia é a resistência natural de qualquer corpo à mudança no estado de movimento.'
        }
      },
      {
        stageTitle: 'Energia Mecânica & Força de Atrito',
        description: 'Energia cinética, potencial gravitacional e conservação de energia.',
        xpReward: 80,
        flashcard: {
          topic: 'Conservação da Energia Mecânica',
          question: 'Quando a Energia Mecânica (EM = Ec + Ep) se conserva e quais são suas fórmulas?',
          answer: 'Conserva-se na ausência de forças dissipativas como atrito e resistência do ar. Energia Cinética Ec = (m·v²)/2 e Energia Potencial Gravitacional Ep = m·g·h.',
          explanation: 'Quando há atrito, parte da energia mecânica transforma-se em calor (energia térmica).',
          keyTakeaway: 'EM = m·v²/2 + m·g·h'
        },
        multipleChoice: {
          topic: 'Queda Livre sem Atrito',
          question: 'Uma pedra de 2 kg cai do repouso de uma altura de 5 m (g = 10 m/s²). Qual sua energia cinética ao atingir o solo?',
          options: [
            '10 J',
            '50 J',
            '100 J',
            '200 J'
          ],
          fifthOption: '20 J',
          correctIndex: 2,
          explanation: 'Toda Ep inicial vira Ec no solo: Ep = m·g·h = 2 · 10 · 5 = 100 J.'
        },
        match: {
          topic: 'Energia e Trabalho',
          instruction: 'Associe cada grandeza energética à sua expressão:',
          pairs: [
            { left: 'Energia Cinética', right: 'm · v² / 2 (ligada ao movimento)' },
            { left: 'Energia Potencial Gravitacional', right: 'm · g · h (ligada à altura)' },
            { left: 'Força de Atrito Cinético', right: 'μ · N (opõe-se ao deslizamento relativo)' },
            { left: 'Teorema Trabalho-Energia', right: 'Trabalho da resultante = variação de Ec' }
          ],
          explanation: 'Conservação de energia resolve quedas e rampas muito mais rápido que a cinemática.'
        },
        discursive: {
          topic: 'Atrito Estático vs Cinético',
          question: 'Por que é mais difícil começar a empurrar um armário pesado parado do que mantê-lo deslizando depois que entrou em movimento?',
          referenceAnswer: 'Porque o coeficiente de atrito estático máximo (antes de deslizar) é geralmente maior do que o coeficiente de atrito cinético (durante o deslizamento), exigindo maior força inicial para romper a imobilidade.',
          expectedKeywords: ['atrito estático', 'maior', 'cinético', 'movimento'],
          explanation: 'Após iniciar o movimento, o atrito cinético permanece menor e aproximadamente constante.'
        }
      }
    ]
  },
  {
    id: 'cur_fis_termodinamica',
    subject: 'Física',
    topicTitle: 'Calorimetria, Termodinâmica e Ciclo de Carnot',
    aliases: ['termodinamica', 'calorimetria', 'ciclo de carnot', 'carnot', 'calor sensivel', 'calor latente', '1 lei da termodinamica', 'entropia', 'gases ideais'],
    description: 'Calor sensível e latente, propagação de calor, 1ª e 2ª Leis da Termodinâmica e máquinas térmicas.',
    lessons: [
      {
        stageTitle: 'Calorimetria & Propagação de Calor',
        description: 'Calor sensível (Q = m·c·ΔT), latente (Q = m·L) e convecção.',
        xpReward: 50,
        flashcard: {
          topic: 'Calor Sensível vs Latente',
          question: 'Qual a diferença prática entre Calor Sensível e Calor Latente?',
          answer: 'Calor sensível (Q = m·c·ΔT) altera a temperatura do corpo sem mudar o estado físico; calor latente (Q = m·L) muda o estado físico mantendo a temperatura constante.',
          explanation: 'Substâncias com baixo calor específico c esquentam e esfriam muito rápido (ex: metais vs água).',
          keyTakeaway: 'Sensível = muda T | Latente = muda fase (T cte)'
        },
        multipleChoice: {
          topic: 'Calor Específico',
          question: 'Qual quantidade de calor é necessária para aquecer 200 g de água (c = 1 cal/g°C) de 20 °C até 70 °C?',
          options: [
            '5.000 cal',
            '10.000 cal',
            '14.000 cal',
            '4.000 cal'
          ],
          fifthOption: '12.000 cal',
          correctIndex: 1,
          explanation: 'Q = m · c · ΔT = 200 · 1 · (70 - 20) = 200 · 50 = 10.000 cal.'
        },
        match: {
          topic: 'Processos de Troca Térmica',
          instruction: 'Relacione cada processo térmico à sua definição:',
          pairs: [
            { left: 'Condução térmica', right: 'Transferência molécula a molécula típica de sólidos' },
            { left: 'Convecção térmica', right: 'Circulação de fluidos por diferença de densidade' },
            { left: 'Irradiação térmica', right: 'Ondas eletromagnéticas que se propagam no vácuo' },
            { left: 'Garrafa térmica espelhada', right: 'Reduz perdas por irradiação refletindo o calor' }
          ],
          explanation: 'O vácuo entre as paredes da garrafa térmica bloqueia condução e convecção simultaneamente.'
        },
        discursive: {
          topic: 'Correntes de Convecção',
          question: 'Por que o congelador fica sempre na parte superior da geladeira tradicional e aparelhos de ar-condicionado ficam no alto da parede?',
          referenceAnswer: 'Por causa da convecção: o ar frio é mais denso e desce naturalmente, resfriando todo o ambiente de cima para baixo enquanto o ar quente sobe para ser resfriado.',
          expectedKeywords: ['convecção', 'mais denso', 'desce', 'sobe'],
          explanation: 'Ar frio desce e ar quente sobe devido à variação de densidade com a temperatura.'
        }
      },
      {
        stageTitle: '1ª Lei da Termodinâmica & Gases Ideais',
        description: 'Transformações isotérmica, isobárica, isocórica e adiabática.',
        xpReward: 65,
        flashcard: {
          topic: '1ª Lei da Termodinâmica',
          question: 'O que estabelece a Primeira Lei da Termodinâmica (ΔU = Q - W)?',
          answer: 'Conservação da energia em sistemas térmicos: o calor Q recebido menos o trabalho W realizado resulta na variação de energia interna ΔU (ligada à temperatura do gás).',
          explanation: 'Em expansão (ΔV > 0), o gás realiza trabalho (W > 0). Na compressão (ΔV < 0), W < 0.',
          keyTakeaway: 'ΔU = Q - W | ΔU depende da Temperatura'
        },
        multipleChoice: {
          topic: 'Transformação Isotérmica',
          question: 'Em uma expansão isotérmica de gás ideal (T constante, ΔU = 0), o gás recebe 600 J de calor. Qual é o trabalho realizado?',
          options: [
            '0 J',
            '300 J',
            '600 J',
            '-600 J'
          ],
          fifthOption: '1.200 J',
          correctIndex: 2,
          explanation: 'Com ΔU = 0, pela 1ª Lei (ΔU = Q - W), tem-se W = Q = 600 J.'
        },
        match: {
          topic: 'Transformações Gasosas',
          instruction: 'Associe cada transformação gasosa à sua condição:',
          pairs: [
            { left: 'Isotérmica (T constante)', right: 'Energia interna constante (ΔU = 0 e Q = W)' },
            { left: 'Isocórica / Isovolumétrica', right: 'Volume constante com trabalho nulo (W = 0)' },
            { left: 'Adiabática (Q = 0)', right: 'Sem troca de calor; expansão rápida resfria o gás' },
            { left: 'Isobárica (P constante)', right: 'Trabalho calculado diretamente por W = P · ΔV' }
          ],
          explanation: 'Um spray aerossol esfria ao sair do frasco por sofrer expansão adiabática rápida.'
        },
        discursive: {
          topic: 'Expansão Adiabática no Cotidiano',
          question: 'Explique por que o gás expelido rapidamente por um extintor de CO₂ ou desodorante spray sai muito frio.',
          referenceAnswer: 'O gás sofre uma expansão adiabática rápida sem tempo para absorver calor do ambiente (Q = 0). Para expandir, realiza trabalho consumindo sua própria energia interna (ΔU = -W < 0), fazendo a temperatura cair.',
          expectedKeywords: ['adiabática', 'sem troca de calor', 'energia interna', 'temperatura'],
          explanation: 'Q = 0 com W > 0 implica obrigatoriamente queda de temperatura.'
        }
      },
      {
        stageTitle: '2ª Lei & Rendimento de Carnot',
        description: 'Limites teóricos das máquinas térmicas, entropia e escala Kelvin.',
        xpReward: 80,
        flashcard: {
          topic: 'Ciclo de Carnot',
          question: 'Qual a fórmula do rendimento máximo teórico (Ciclo de Carnot) e qual erro deve ser evitado?',
          answer: 'η_max = 1 - (T_fria / T_quente), sempre com as temperaturas obrigatoriamente convertidas para a escala absoluta KELVIN (K = °C + 273).',
          explanation: 'Pela 2ª Lei (Kelvin-Planck), nenhuma máquina cíclica converte 100% do calor em trabalho útil.',
          keyTakeaway: 'η = 1 - Tf/Tq (sempre em Kelvin!)'
        },
        multipleChoice: {
          topic: 'Cálculo de Rendimento de Carnot',
          question: 'Uma máquina ideal de Carnot opera entre 127 °C (400 K) e 27 °C (300 K). Qual é o seu rendimento máximo?',
          options: [
            '78%',
            '25%',
            '50%',
            '75%'
          ],
          fifthOption: '40%',
          correctIndex: 1,
          explanation: 'η = 1 - (300 / 400) = 1 - 0,75 = 0,25 = 25%.'
        },
        match: {
          topic: '2ª Lei da Termodinâmica',
          instruction: 'Associe cada enunciado ou grandeza ao seu conceito:',
          pairs: [
            { left: 'Kelvin-Planck', right: 'Impossível máquina térmica com 100% de rendimento em ciclos' },
            { left: 'Entropia (ΔS)', right: 'Mede a irreversibilidade e dispersão de energia' },
            { left: 'Fonte fria', right: 'Recebe o calor rejeitado obrigatório Q_frio' },
            { left: 'Conversão para Kelvin', right: 'Somar 273 à temperatura em graus Celsius' }
          ],
          explanation: 'Sempre converta Celsius para Kelvin antes de dividir temperaturas.'
        },
        discursive: {
          topic: 'Por que usar Kelvin em Carnot?',
          question: 'Por que calcular o rendimento de Carnot usando graus Celsius diretamente gera resultados absurdos ou incorretos?',
          referenceAnswer: 'Porque a fórmula usa uma razão entre temperaturas absolutas proporcionais à energia cinética média molecular. A escala Celsius tem zero arbitrário e valores negativos, exigindo uso da escala absoluta Kelvin.',
          expectedKeywords: ['escala absoluta', 'kelvin', 'proporcional', 'zero'],
          explanation: 'Em K = 0 (zero absoluto), cessa a agitação térmica macroscópica.'
        }
      }
    ]
  },
  {
    id: 'cur_fis_eletrodinamica',
    subject: 'Física',
    topicTitle: 'Eletrodinâmica, Lei de Ohm e Consumo Elétrico',
    aliases: ['eletrodinamica', 'eletricidade', 'lei de ohm', 'circuitos eletricos', 'potencia eletrica', 'kwh', 'resistores', 'serie e paralelo', 'chuveiro eletrico'],
    description: 'Corrente elétrica, resistores em série e paralelo, potência (W) e consumo residencial em kWh.',
    lessons: [
      {
        stageTitle: '1ª Lei de Ohm & Potência Elétrica',
        description: 'Tensão (U), corrente (i), resistência (R) e energia elétrica.',
        xpReward: 50,
        flashcard: {
          topic: 'Lei de Ohm e Potência',
          question: 'Qual a relação da 1ª Lei de Ohm e as três equações da Potência Elétrica?',
          answer: '1ª Lei de Ohm: U = R · i. Potência Elétrica: P = U · i = R · i² = U² / R (medida em Watts).',
          explanation: 'Use P = U²/R quando a tensão da tomada (127 V ou 220 V) é fixa e deseja comparar resistores.',
          keyTakeaway: 'U = R·i | P = U·i = U²/R'
        },
        multipleChoice: {
          topic: 'Consumo em kWh',
          question: 'Um chuveiro de 4.000 W (4 kW) é usado por 15 minutos (0,25 h) por dia durante 30 dias. Qual o consumo mensal?',
          options: [
            '15 kWh',
            '30 kWh',
            '60 kWh',
            '120 kWh'
          ],
          fifthOption: '45 kWh',
          correctIndex: 1,
          explanation: 'E = P(kW) × Δt(h) = 4 × (0,25 × 30) = 4 × 7,5 = 30 kWh.'
        },
        match: {
          topic: 'Grandezas Elétricas',
          instruction: 'Associe cada grandeza elétrica à sua unidade no SI ou função:',
          pairs: [
            { left: 'Corrente elétrica (i)', right: 'Fluxo ordenado de cargas medido em Ampères (A)' },
            { left: 'Diferença de potencial (U)', right: 'Tensão elétrica medida em Volts (V)' },
            { left: 'Resistência elétrica (R)', right: 'Oposição à passagem de corrente em Ohms (Ω)' },
            { left: 'Efeito Joule', right: 'Transformação de energia elétrica em calor (P = R·i²)' }
          ],
          explanation: 'Chuveiros e ferros de passar exploram intencionalmente o Efeito Joule.'
        },
        discursive: {
          topic: 'Chuveiro no Modo Inverno',
          question: 'Usando P = U²/R, explique por que diminuir a resistência do chuveiro (encurtando o fio no modo Inverno) faz a água sair mais quente.',
          referenceAnswer: 'Como a tensão U da rede residencial é constante, na fórmula P = U²/R a resistência R é inversamente proporcional à potência P. Diminuir R aumenta a potência elétrica e aquece mais a água.',
          expectedKeywords: ['tensão constante', 'inversamente', 'aumenta a potência', 'u²/r'],
          explanation: 'Menor resistência sob mesma tensão deixa passar maior corrente, dissipando mais calor.'
        }
      },
      {
        stageTitle: 'Associação em Série vs Paralelo',
        description: 'Comportamento da corrente e da tensão nos circuitos.',
        xpReward: 65,
        flashcard: {
          topic: 'Série vs Paralelo',
          question: 'O que permanece igual em resistores ligados em Série e em resistores ligados em Paralelo?',
          answer: 'Em SÉRIE: a mesma corrente i passa por todos (Req = R₁ + R₂ + ...). Em PARALELO: todos recebem a mesma tensão U (1/Req = 1/R₁ + 1/R₂ + ...).',
          explanation: 'Dois resistores iguais R em paralelo resultam em Req = R/2.',
          keyTakeaway: 'Série = mesma corrente i | Paralelo = mesma tensão U'
        },
        multipleChoice: {
          topic: 'Resistência Equivalente',
          question: 'Dois resistores idênticos de 10 Ω são ligados em paralelo. Qual é a resistência equivalente desse conjunto?',
          options: [
            '20 Ω',
            '10 Ω',
            '5 Ω',
            '2 Ω'
          ],
          fifthOption: '15 Ω',
          correctIndex: 2,
          explanation: 'Para n resistores iguais em paralelo: Req = R / n = 10 / 2 = 5 Ω.'
        },
        match: {
          topic: 'Instrumentos e Ligações',
          instruction: 'Associe cada componente ou tipo de circuito ao seu comportamento:',
          pairs: [
            { left: 'Amperímetro', right: 'Ligado em série para medir a corrente elétrica' },
            { left: 'Voltímetro', right: 'Ligado em paralelo para medir a ddp entre pontos' },
            { left: 'Disjuntor ou Fusível', right: 'Ligado em série para interromper sobrecargas' },
            { left: 'Tomadas residenciais', right: 'Ligadas em paralelo garantindo 127V/220V independentes' }
          ],
          explanation: 'Ligar um amperímetro ideal em paralelo causaria curto-circuito por ter resistência quase nula.'
        },
        discursive: {
          topic: 'Instalação Doméstica',
          question: 'Por que as lâmpadas de uma residência são ligadas em paralelo e não em série?',
          referenceAnswer: 'Na ligação em paralelo, cada lâmpada recebe toda a tensão nominal da rede e opera de modo independente: se uma queimar ou for apagada, as outras continuam funcionando.',
          expectedKeywords: ['mesma tensão', 'independente', 'queimar', 'continuam'],
          explanation: 'Em série, uma única lâmpada queimada abriria todo o circuito.'
        }
      },
      {
        stageTitle: '2ª Lei de Ohm & Geradores / Segurança',
        description: 'Resistividade dos fios, curto-circuito e dimensionamento de cabos.',
        xpReward: 80,
        flashcard: {
          topic: '2ª Lei de Ohm (Fios Condutores)',
          question: 'De quais fatores físicos depende a resistência de um fio condutor segundo a 2ª Lei de Ohm?',
          answer: 'R = ρ · L / A: aumenta com a resistividade ρ do material e com o comprimento L do fio, e diminui quanto maior for a área da seção transversal A (espessura).',
          explanation: 'Fios grossos oferecem menor resistência e esquentam menos quando conduzem correntes altas.',
          keyTakeaway: 'R = ρ·L/A → fio grosso tem menor R'
        },
        multipleChoice: {
          topic: 'Escolha de Cabos Elétricos',
          question: 'Por que chuveiros elétricos potentes exigem fios de cobre de bitola mais grossa (maior área A) do que os usados em lâmpadas de LED?',
          options: [
            'Para aumentar a resistência do circuito e economizar energia',
            'Porque menor área reduziria a voltagem da concessionária',
            'Para reduzir a resistência elétrica do fio e evitar superaquecimento por Efeito Joule',
            'Porque o cobre fino não conduz corrente alternada'
          ],
          fifthOption: 'Para elevar a frequência da rede elétrica residencial acima de 60 Hz',
          correctIndex: 2,
          explanation: 'Maior área A diminui R = ρL/A, reduzindo a perda térmica P = R·i² e o risco de incêndio.'
        },
        match: {
          topic: 'Segurança Elétrica',
          instruction: 'Associe cada conceito à sua aplicação prática:',
          pairs: [
            { left: 'Curto-circuito', right: 'Caminho de resistência quase nula gerando corrente altíssima' },
            { left: 'Fio terra', right: 'Escoa cargas de fuga para proteger contra choques' },
            { left: '2ª Lei de Ohm (R = ρL/A)', right: 'Relaciona resistência à geometria e material do fio' },
            { left: 'Subestação transformadora', right: 'Eleva a tensão para transmitir energia com menor perda' }
          ],
          explanation: 'Transmitir energia em altíssima tensão reduz a corrente i e minimiza perdas R·i² nos cabos.'
        },
        discursive: {
          topic: 'Linhas de Transmissão em Alta Tensão',
          question: 'Por que as linhas de transmissão de energia entre usinas e cidades operam em tensões altíssimas (centenas de milhares de volts)?',
          referenceAnswer: 'Como P = U · i, elevar muito a tensão U permite transmitir a mesma potência com uma corrente elétrica i bem menor. Isso reduz drasticamente as perdas por Efeito Joule (P_dissipada = R · i²) nos cabos.',
          expectedKeywords: ['corrente menor', 'efeito joule', 'perdas', 'u · i'],
          explanation: 'Reduzir a corrente pela metade diminui a perda térmica para um quarto (i²).'
        }
      }
    ]
  },
  {
    id: 'cur_fis_optica_ondas',
    subject: 'Física',
    topicTitle: 'Óptica Geométrica, Lentes e Ondulatória',
    aliases: ['optica', 'ondulatoria', 'ondas', 'acustica', 'espelhos', 'lentes', 'refracao', 'reflexao', 'efeito doppler', 'miopia', 'hipermetropia', 'frequencia'],
    description: 'Equação fundamental v = λ·f, fenômenos ondulatórios, defeitos da visão e refração luminosa.',
    lessons: [
      {
        stageTitle: 'Equação Fundamental & Fenômenos Ondulatórios',
        description: 'Velocidade, frequência, comprimento de onda e difração/ressonância.',
        xpReward: 50,
        flashcard: {
          topic: 'Equação Fundamental da Ondulatória',
          question: 'Qual é a equação fundamental das ondas e o que nunca muda quando uma onda passa de um meio para outro?',
          answer: 'v = λ · f (velocidade = comprimento de onda × frequência). Ao mudar de meio (refração), a velocidade v e o comprimento λ mudam proporcionalmente, mas a FREQUÊNCIA f permanece constante (depende só da fonte).',
          explanation: 'O som é onda mecânica longitudinal (não se propaga no vácuo); a luz é eletromagnética transversal.',
          keyTakeaway: 'v = λ·f | Na refração, a frequência NÃO muda'
        },
        multipleChoice: {
          topic: 'Cálculo de Comprimento de Onda',
          question: 'Uma onda sonora se propaga no ar a 340 m/s com frequência de 170 Hz. Qual é o seu comprimento de onda λ?',
          options: [
            '0,5 m',
            '2,0 m',
            '4,0 m',
            '170 m'
          ],
          fifthOption: '1,0 m',
          correctIndex: 1,
          explanation: 'v = λ · f ⇒ 340 = λ · 170 ⇒ λ = 340 / 170 = 2,0 metros.'
        },
        match: {
          topic: 'Fenômenos Ondulatórios',
          instruction: 'Associe cada fenômeno ondulatório ao exemplo cotidiano:',
          pairs: [
            { left: 'Difração', right: 'Contornar obstáculos (ouvir alguém atrás de um muro)' },
            { left: 'Ressonância', right: 'Taça vibrar ao receber som na sua frequência natural' },
            { left: 'Polarização', right: 'Filtrar planos de vibração (óculos 3D; exclusiva de transversais)' },
            { left: 'Efeito Doppler', right: 'Sirene parecer mais aguda ao se aproximar do ouvinte' }
          ],
          explanation: 'Som é longitudinal e, portanto, NÃO pode ser polarizado!'
        },
        discursive: {
          topic: 'Som no Vácuo',
          question: 'Por que explosões no espaço sideral não podem ser ouvidas por astronautas fora da nave?',
          referenceAnswer: 'Porque o som é uma onda mecânica que necessita obrigatoriamente de um meio material (sólido, líquido ou gasoso) para se propagar, não viajando no vácuo.',
          expectedKeywords: ['onda mecânica', 'meio material', 'vácuo', 'não se propaga'],
          explanation: 'Apenas ondas eletromagnéticas (luz, rádio, micro-ondas) propagam-se no vácuo.'
        }
      },
      {
        stageTitle: 'Refração da Luz & Lentes Esféricas',
        description: 'Índice de refração, reflexão total e lentes convergentes vs divergentes.',
        xpReward: 65,
        flashcard: {
          topic: 'Refração & Reflexão Interna Total',
          question: 'Como funcionam as fibras ópticas e em que condição ocorre a Reflexão Interna Total?',
          answer: 'Fibras ópticas guiam pulsos de luz por reflexões internas totais sucessivas. Ela só ocorre quando a luz tenta passar do meio MAIS refringente para o MENOS refringente acima do ângulo limite.',
          explanation: 'Quanto maior o índice de refração n = c/v de um meio, menor a velocidade da luz nele.',
          keyTakeaway: 'Reflexão Total: meio + refringente → - refringente'
        },
        multipleChoice: {
          topic: 'Correção da Miopia',
          question: 'Na miopia, a imagem se forma antes da retina devido ao alongamento do globo ocular. Qual lente corrige esse defeito?',
          options: [
            'Lente convergente, aproximando o foco',
            'Lente divergente, afastando o foco até a retina',
            'Lente cilíndrica plana',
            'Espelho côncavo auxiliar'
          ],
          fifthOption: 'Prisma triangular polarizado',
          correctIndex: 1,
          explanation: 'A lente divergente espalha ligeiramente os raios antes do cristalino, deslocando a imagem para trás sobre a retina.'
        },
        match: {
          topic: 'Óptica da Visão',
          instruction: 'Associe cada defeito visual à sua característica e correção:',
          pairs: [
            { left: 'Miopia', right: 'Imagem antes da retina; corrigida com lente divergente' },
            { left: 'Hipermetropia', right: 'Imagem atrás da retina; corrigida com lente convergente' },
            { left: 'Astigmatismo', right: 'Irregularidade na córnea; corrigida com lente cilíndrica' },
            { left: 'Presbiopia', right: 'Perda de acomodação do cristalino com a idade' }
          ],
          explanation: 'Espelhos planos sempre formam imagens virtuais, direitas e do mesmo tamanho do objeto.'
        },
        discursive: {
          topic: 'Piscina Rasa (Dioptro Plano)',
          question: 'Por que o fundo de uma piscina cheia de água limpa parece estar mais raso para quem observa de fora?',
          referenceAnswer: 'Por causa da refração da luz: os raios luminosos vindos do fundo aceleram ao passar da água para o ar e se afastam da normal, fazendo o cérebro projetar uma imagem virtual mais próxima da superfície.',
          expectedKeywords: ['refração', 'água para o ar', 'normal', 'mais raso'],
          explanation: 'Desvio luminoso altera a profundidade aparente de objetos submersos.'
        }
      },
      {
        stageTitle: 'Acústica: Altura, Intensidade e Timbre',
        description: 'Qualidades fisiológicas do som e escala em decibéis.',
        xpReward: 80,
        flashcard: {
          topic: 'Qualidades Fisiológicas do Som',
          question: 'Como diferenciar Altura, Intensidade (volume) e Timbre de uma onda sonora?',
          answer: 'Altura depende da FREQUÊNCIA (som alto = agudo; som baixo = grave). Intensidade depende da AMPLITUDE (som forte vs fraco). Timbre depende da FORMA da onda (permite distinguir um violão de um piano na mesma nota).',
          explanation: 'Não confunda "som alto" na Física (agudo, alta frequência) com som forte (grande volume/amplitude).',
          keyTakeaway: 'Altura=Frequência | Volume=Amplitude | Timbre=Forma'
        },
        multipleChoice: {
          topic: 'Frequência e Som Agudo',
          question: 'Dois instrumentos tocam a mesma nota musical (mesma frequência), com o mesmo volume. Qual propriedade permite ao ouvido diferenciar qual é o violino e qual é a flauta?',
          options: [
            'Velocidade de propagação',
            'Timbre',
            'Comprimento de onda',
            'Altura sonora'
          ],
          fifthOption: 'Frequência fundamental',
          correctIndex: 1,
          explanation: 'O timbre resulta dos harmônicos específicos de cada instrumento, alterando a forma resultante da onda.'
        },
        match: {
          topic: 'Parâmetros Sonoros',
          instruction: 'Associe cada qualidade sonora ao parâmetro físico responsável:',
          pairs: [
            { left: 'Som agudo vs grave (Altura)', right: 'Determinado pela frequência f em Hertz' },
            { left: 'Som forte vs fraco (Intensidade)', right: 'Determinado pela amplitude e energia da onda' },
            { left: 'Identidade do instrumento (Timbre)', right: 'Conjunto de harmônicos e formato da onda' },
            { left: 'Eco distinto', right: 'Reflexão percebida com atraso mínimo de 0,1 s (≥ 17 m)' }
          ],
          explanation: 'A 340 m/s, 0,1 s de ida e volta exige uma barreira a pelo menos 17 metros do emissor.'
        },
        discursive: {
          topic: 'Eco vs Reverberação',
          question: 'Qual a diferença entre Eco e Reverberação em um auditório?',
          referenceAnswer: 'No eco, o som refletido chega com intervalo igual ou superior a 0,1 segundo após o som direto, sendo ouvido separadamente. Na reverberação, o intervalo é menor que 0,1 s, causando um prolongamento contínuo do som.',
          expectedKeywords: ['0,1', 'separadamente', 'prolongamento', 'reflexão'],
          explanation: 'Auditórios usam painéis absorvedores para evitar eco sem perder a clareza acústica.'
        }
      }
    ]
  },

  // ===================== QUÍMICA =====================
  {
    id: 'cur_qui_eletroquimica',
    subject: 'Química',
    topicTitle: 'Eletroquímica: Pilhas, Redox e Eletrólise',
    aliases: ['eletroquimica', 'pilha', 'pilha de daniell', 'eletrólise', 'eletrolise', 'oxirreducao', 'redox', 'anodo', 'catodo', 'potencial de reducao', 'ddp'],
    description: 'Reações de óxido-redução, funcionamento da pilha de Daniell, cálculo de ddp e eletrólise.',
    lessons: [
      {
        stageTitle: 'Oxirredução & Mnemônico Ânodo/Cátodo',
        description: 'Identificação de NOX, agente oxidante/redutor e polos da pilha.',
        xpReward: 50,
        flashcard: {
          topic: 'Oxidação vs Redução (Pilha)',
          question: 'Como identificar onde ocorre oxidação e redução na pilha usando a regra das letras iniciais?',
          answer: 'Vogal com Vogal: Ânodo = Oxidação (perde elétrons, aumenta o NOX, placa sofre desgaste; polo NEGATIVO na pilha). Consoante com Consoante: Cátodo = Redução (ganha elétrons, reduz o NOX, ganha massa; polo POSITIVO na pilha).',
          explanation: 'Na pilha, os elétrons sempre fluem pelo fio externo do Ânodo (negativo) para o Cátodo (positivo).',
          keyTakeaway: 'Ânodo = Oxidação (-) | Cátodo = Redução (+)'
        },
        multipleChoice: {
          topic: 'Pilha de Daniell (Zn / Cu)',
          question: 'Na pilha de Daniell (Zn | Zn²⁺ || Cu²⁺ | Cu), o zinco oxida e o cobre reduz. O que acontece com as massas dos eletrodos durante o funcionamento?',
          options: [
            'A barra de zinco aumenta de massa e a de cobre corrói',
            'Ambas as barras sofrem corrosão contínua',
            'A barra de zinco sofre desgaste (perde massa) e há deposição de cobre metálico no cátodo',
            'Os elétrons viajam pela ponte salina do cobre para o zinco'
          ],
          fifthOption: 'Somente a concentração de água destilada aumenta nos dois béqueres',
          correctIndex: 2,
          explanation: 'O ânodo (Zn) oxida formando Zn²⁺ em solução (perde massa), enquanto Cu²⁺ reduz depositando Cu⁰ sólido no cátodo.'
        },
        match: {
          topic: 'Componentes da Pilha',
          instruction: 'Associe cada elemento da pilha galvânica ao seu papel:',
          pairs: [
            { left: 'Ânodo (na pilha)', right: 'Polo negativo onde ocorre oxidação e perda de elétrons' },
            { left: 'Cátodo (na pilha)', right: 'Polo positivo onde ocorre redução e ganho de massa' },
            { left: 'Ponte salina', right: 'Mantém a neutralidade elétrica permitindo migração de íons' },
            { left: 'Agente oxidante', right: 'Espécie química que provoca oxidação e sofre redução' }
          ],
          explanation: 'Elétrons passam pelo fio metálico externo; apenas íons passam pela ponte salina.'
        },
        discursive: {
          topic: 'Função da Ponte Salina',
          question: 'O que aconteceria com a pilha de Daniell se retirássemos a ponte salina do circuito?',
          referenceAnswer: 'A pilha pararia rapidamente de gerar corrente elétrica, pois haveria acúmulo de cargas elétricas opostas nas duas cubas (polarização), impedindo a continuidade do fluxo de elétrons.',
          expectedKeywords: ['pararia', 'neutralidade', 'acúmulo', 'íons'],
          explanation: 'Sem o fechamento iônico do circuito interno pela ponte salina, a reação cessa.'
        }
      },
      {
        stageTitle: 'Potencial Padrão & Cálculo da ddp (ΔE°)',
        description: 'Previsão de espontaneidade e escolha do cátodo pela tabela de potenciais.',
        xpReward: 65,
        flashcard: {
          topic: 'Cálculo da ddp (ΔE°)',
          question: 'Dados dois potenciais padrão de redução, como saber qual espécie reduz e qual é a ddp da pilha?',
          answer: 'A espécie com MAIOR potencial padrão de redução (E°red) sofre redução (Cátodo); a de menor E°red sofre oxidação (Ânodo). Calcula-se ΔE° = E°red(maior) - E°red(menor) > 0.',
          explanation: 'Nunca multiplique os valores de potencial padrão pelos coeficientes estequiométricos da reação!',
          keyTakeaway: 'ΔE° = E°red(maior) - E°red(menor)'
        },
        multipleChoice: {
          topic: 'Cálculo de Voltagem da Pilha',
          question: 'Dados E°red(Ag⁺/Ag) = +0,80 V e E°red(Zn²⁺/Zn) = -0,76 V, qual a ddp gerada por uma pilha de prata e zinco?',
          options: [
            '+0,04 V',
            '+1,56 V',
            '-1,56 V',
            '+0,80 V'
          ],
          fifthOption: '+2,36 V',
          correctIndex: 1,
          explanation: 'ΔE° = +0,80 - (-0,76) = +1,56 V (processo espontâneo pois ΔE° > 0).'
        },
        match: {
          topic: 'Espontaneidade Redox',
          instruction: 'Associe cada critério ao seu significado eletroquímico:',
          pairs: [
            { left: 'ΔE° > 0', right: 'Reação espontânea característica de pilhas e baterias' },
            { left: 'ΔE° < 0', right: 'Processo não espontâneo que exige fonte elétrica' },
            { left: 'Maior E°red', right: 'Tendência mais forte de ganhar elétrons (reduzir)' },
            { left: 'Metal de sacrifício', right: 'Metal com menor E°red que oxida protegendo o aço' }
          ],
          explanation: 'Navios e tubulações usam blocos de magnésio ou zinco para oxidar no lugar do ferro.'
        },
        discursive: {
          topic: 'Metal de Sacrifício',
          question: 'Por que blocos de magnésio ou zinco fixados em cascos de navios de aço impedem a ferrugem do ferro?',
          referenceAnswer: 'Porque o magnésio e o zinco possuem potenciais de redução menores que o do ferro, oxidando preferencialmente no lugar do aço do casco (proteção catódica).',
          expectedKeywords: ['menor potencial', 'oxidam', 'ferro', 'sacrifício'],
          explanation: 'O ferro funciona como cátodo protegido enquanto o metal de sacrifício se desgasta.'
        }
      },
      {
        stageTitle: 'Eletrólise Ígnea e Aquosa',
        description: 'Processos não espontâneos forçados por gerador e inversão dos sinais dos polos.',
        xpReward: 80,
        flashcard: {
          topic: 'Pilha vs Eletrólise',
          question: 'O que muda e o que permanece igual entre uma Pilha e uma Eletrólise?',
          answer: 'Permanece igual: Ânodo = Oxidação e Cátodo = Redução. O que muda: na eletrólise o processo é NÃO espontâneo (forçado por gerador), e os sinais se invertem — o Ânodo passa a ser o polo POSITIVO (+) e o Cátodo o polo NEGATIVO (-).',
          explanation: 'A eletrólise converte energia elétrica em química (ex: recarga de celular, produção de alumínio e NaOH).',
          keyTakeaway: 'Eletrólise: Ânodo (+) Oxida | Cátodo (-) Reduz'
        },
        multipleChoice: {
          topic: 'Eletrólise Ígnea do NaCl',
          question: 'Na eletrólise ígnea do cloreto de sódio fundido (NaCl), quais produtos são obtidos respectivamente no cátodo (-) e no ânodo (+)?',
          options: [
            'Gás hidrogênio (H₂) e gás oxigênio (O₂)',
            'Sódio metálico (Na) no cátodo e gás cloro (Cl₂) no ânodo',
            'Hidróxido de sódio e água oxigenada',
            'Cloro metálico no cátodo e sódio gasoso no ânodo'
          ],
          fifthOption: 'Peróxido de hidrogênio no cátodo e sal anidro no ânodo',
          correctIndex: 1,
          explanation: 'O cátion Na⁺ migra ao cátodo (-) e reduz a Na⁰; o ânion Cl⁻ migra ao ânodo (+) e oxida a Cl₂.'
        },
        match: {
          topic: 'Prioridade na Eletrólise Aquosa',
          instruction: 'Relacione os íons à sua prioridade de descarga em meio aquoso:',
          pairs: [
            { left: 'Cátion H⁺ da água', right: 'Descarrega antes de metais alcalinos, alcalino-terrosos e Al³⁺' },
            { left: 'Ânion OH⁻ da água', right: 'Descarrega antes de ânions oxigenados (SO₄²⁻, NO₃⁻) e F⁻' },
            { left: 'Cátions nobres (Cu²⁺, Ag⁺)', right: 'Têm prioridade de redução sobre o H⁺' },
            { left: 'Ânions não-oxigenados (Cl⁻, Br⁻)', right: 'Oxidam no ânodo com prioridade sobre o OH⁻' }
          ],
          explanation: 'Na eletrólise da salmoura (NaCl aquoso), formam-se H₂, Cl₂ e sobra NaOH (soda cáustica).'
        },
        discursive: {
          topic: 'Galvanoplastia (Cromação)',
          question: 'Se queremos revestir uma colher metálica com uma camada de prata por eletrólise, a colher deve ser conectada ao polo positivo ou negativo da bateria?',
          referenceAnswer: 'Deve ser conectada ao polo negativo (cátodo), pois os íons positivos de prata (Ag⁺) presentes na solução migrarão até a colher e sofrerão redução, depositando-se como prata metálica sobre ela.',
          expectedKeywords: ['negativo', 'cátodo', 'redução', 'ag⁺'],
          explanation: 'Todo revestimento eletrolítico (cromação, prateação) coloca a peça no cátodo.'
        }
      }
    ]
  },
  {
    id: 'cur_qui_ligacoes_estequiometria',
    subject: 'Química',
    topicTitle: 'Ligações Químicas, Polaridade e Estequiometria',
    aliases: ['ligacoes quimicas', 'estequiometria', 'ligacao ionica', 'ligacao covalente', 'polaridade', 'mol', 'avogadro', 'calculo estequiometrico'],
    description: 'Iônica, covalente e metálica, forças intermoleculares e proporções em massa e mol.',
    lessons: [
      {
        stageTitle: 'Ligações Iônica, Covalente e Metálica',
        description: 'Transferência vs compartilhamento de elétrons e propriedades dos materiais.',
        xpReward: 50,
        flashcard: {
          topic: 'Tipos de Ligação Química',
          question: 'Como diferenciar ligações iônicas, covalentes e metálicas e sua condutividade elétrica?',
          answer: 'Iônica (Metal + Ametal): transferência de elétrons formando íons; conduz corrente apenas fundida ou dissolvida. Covalente (Ametal + Ametal/H): compartilhamento de elétrons. Metálica (Metais): mar de elétrons livres; conduz no estado sólido.',
          explanation: 'Compostos iônicos possuem altos pontos de fusão e formam retículos cristalinos quebradiços.',
          keyTakeaway: 'Iônica transfere | Covalente compartilha | Metálica tem elétrons livres'
        },
        multipleChoice: {
          topic: 'Identificação de Ligação',
          question: 'Qual composto é formado por ligação predominantemente iônica?',
          options: [
            'CO₂ (gás carbônico)',
            'H₂O (água)',
            'KBr (brometo de potássio)',
            'CH₄ (metano)'
          ],
          fifthOption: 'NH₃ (amônia)',
          correctIndex: 2,
          explanation: 'O potássio (K) é metal alcalino e o bromo (Br) é halogênio (ametal), formando composto iônico.'
        },
        match: {
          topic: 'Forças Intermoleculares',
          instruction: 'Associe cada interação intermolecular às moléculas onde ela predomina:',
          pairs: [
            { left: 'Ligação de Hidrogênio', right: 'H ligado diretamente a F, O ou N (ex: água e etanol)' },
            { left: 'Dipolo-Dipolo', right: 'Entre moléculas polares sem H ligado a F, O ou N (ex: HCl)' },
            { left: 'Dipolo Induzido (London)', right: 'Única interação entre moléculas apolares (ex: CO₂ e óleo)' },
            { left: 'Regra "semelhante dissolve semelhante"', right: 'Substâncias polares dissolvem polares; apolares dissolvem apolares' }
          ],
          explanation: 'Ligações de hidrogênio explicam o elevado ponto de ebulição da água (100 °C) frente à sua baixa massa molar.'
        },
        discursive: {
          topic: 'Condutividade do Sal',
          question: 'Por que o cloreto de sódio (NaCl) sólido não conduz eletricidade, mas conduz quando dissolvido em água?',
          referenceAnswer: 'No sólido, os íons Na⁺ e Cl⁻ estão presos no retículo cristalino sem liberdade de movimento. Ao dissolver em água, os íons dissociam-se e ficam móveis para transportar corrente elétrica.',
          expectedKeywords: ['íons', 'presos', 'livres', 'dissolvido'],
          explanation: 'Condução elétrica requer cargas livres (elétrons livres em metais ou íons livres em líquidos).'
        }
      },
      {
        stageTitle: 'Mol, Massa Molar e Cálculos Estequiométricos',
        description: 'Constante de Avogadro, balanceamento e proporção molar.',
        xpReward: 65,
        flashcard: {
          topic: 'Mol e Massa Molar',
          question: 'O que representa 1 mol e quais são os 3 passos obrigatórios da estequiometria?',
          answer: '1 mol equivale a 6,02 × 10²³ entidades e sua massa em gramas é a Massa Molar (g/mol). Passos: 1) Balancear a equação; 2) Estabelecer a proporção molar/em massa; 3) Aplicar regra de três.',
          explanation: 'Nas CNTP (0 °C e 1 atm), 1 mol de qualquer gás ideal ocupa 22,4 litros.',
          keyTakeaway: '1 mol = 6,02×10²³ = Massa Molar em gramas'
        },
        multipleChoice: {
          topic: 'Proporção em Mols',
          question: 'Na reação balanceada N₂ + 3 H₂ → 2 NH₃, quantos mols de amônia (NH₃) são produzidos a partir de 6 mols de H₂ com nitrogênio em excesso?',
          options: [
            '2 mols',
            '4 mols',
            '6 mols',
            '12 mols'
          ],
          fifthOption: '9 mols',
          correctIndex: 1,
          explanation: 'A razão H₂ : NH₃ é 3 : 2. Logo, 6 mols de H₂ produzem (6 × 2) / 3 = 4 mols de NH₃.'
        },
        match: {
          topic: 'Estequiometria Aplicada',
          instruction: 'Associe cada conceito estequiométrico à sua função:',
          pairs: [
            { left: 'Reagente limitante', right: 'Acaba primeiro na reação e define a massa de produto' },
            { left: 'Reagente em excesso', right: 'Sobra sem reagir ao final do processo' },
            { left: 'Pureza da amostra (%)', right: 'Fração real de reagente ativo dentro de um minério impuro' },
            { left: 'Rendimento da reação (%)', right: 'Razão entre o produto obtido na prática e o teórico' }
          ],
          explanation: 'Pureza aplica-se antes nos reagentes; rendimento aplica-se ao produto final obtido.'
        },
        discursive: {
          topic: 'Reagente Limitante',
          question: 'Na reação 2 H₂ + O₂ → 2 H₂O, se misturarmos 4 mols de H₂ com 3 mols de O₂, qual é o reagente limitante e quantos mols de água se formam?',
          referenceAnswer: '4 mols de H₂ consomem apenas 2 mols de O₂, sobrando 1 mol de O₂ em excesso. Portanto, H₂ é o reagente limitante e formam-se 4 mols de água.',
          expectedKeywords: ['h₂', 'limitante', 'excesso', '4 mols'],
          explanation: 'Sempre compare as quantidades disponíveis com a proporção da equação balanceada.'
        }
      },
      {
        stageTitle: 'Pureza & Rendimento em Problemas Industriais',
        description: 'Estequiometria com cálculo em massa (gramas e toneladas).',
        xpReward: 80,
        flashcard: {
          topic: 'Rendimento e Pureza',
          question: 'Como lidar com pureza menor que 100% e rendimento menor que 100% no cálculo de massa?',
          answer: 'Desconte a impureza do reagente antes da regra de três (massa útil = massa bruta × %pureza) e multiplique o produto teórico esperado pela porcentagem de rendimento.',
          explanation: 'Impurezas inertes não participam da reação química nem formam o produto desejado.',
          keyTakeaway: 'Pureza no reagente | Rendimento no produto'
        },
        multipleChoice: {
          topic: 'Cálculo com Massa Molar',
          question: 'Na combustão completa do carbono (C + O₂ → CO₂; C=12, O=16), quantos gramas de CO₂ são formados a partir de 24 g de carbono puro?',
          options: [
            '44 g',
            '64 g',
            '88 g',
            '96 g'
          ],
          fifthOption: '32 g',
          correctIndex: 2,
          explanation: '12 g de C formam 44 g de CO₂. Para 24 g (o dobro), formam-se 88 g de CO₂.'
        },
        match: {
          topic: 'Massas Molares Clássicas',
          instruction: 'Associe cada substância à sua massa molar aproximada (H=1, C=12, O=16):',
          pairs: [
            { left: 'Água (H₂O)', right: '18 g/mol' },
            { left: 'Gás carbônico (CO₂)', right: '44 g/mol' },
            { left: 'Gás oxigênio (O₂)', right: '32 g/mol' },
            { left: 'Metano (CH₄)', right: '16 g/mol' }
          ],
          explanation: 'Conferir a massa molar somando exatamente todos os átomos da fórmula evita desvios.'
        },
        discursive: {
          topic: 'Lei de Lavoisier',
          question: 'Como a Lei de Lavoisier (Conservação das Massas) justifica o balanceamento das equações químicas?',
          referenceAnswer: 'Em sistemas fechados, a massa total dos reagentes é igual à dos produtos porque os átomos não são criados nem destruídos, apenas rearranjados; logo, a quantidade de átomos de cada elemento precisa ser idêntica dos dois lados.',
          expectedKeywords: ['conservação', 'átomos', 'reagentes', 'produtos'],
          explanation: '"Na natureza nada se cria, nada se perde, tudo se transforma."'
        }
      }
    ]
  },
  {
    id: 'cur_qui_organica_funcoes',
    subject: 'Química',
    topicTitle: 'Química Orgânica: Funções, Cadeias e Isomeria',
    aliases: ['quimica organica', 'funcoes organicas', 'hidrocarbonetos', 'isomeria', 'alcool', 'cetona', 'ester', 'acido carboxilico', 'amina', 'amida'],
    description: 'Classificação de carbonos, identificação de funções oxigenadas/nitrogenadas e isomeria plana/espacial.',
    lessons: [
      {
        stageTitle: 'Hidrocarbonetos & Funções Oxigenadas',
        description: 'Reconhecimento visual de álcool, fenol, aldeído, cetona, éter, éster e ácido carboxílico.',
        xpReward: 50,
        flashcard: {
          topic: 'Grupos Funcionais Oxigenados',
          question: 'Como distinguir rapidamente Álcool, Fenol, Aldeído, Cetona e Ácido Carboxílico?',
          answer: 'Álcool: -OH ligado a carbono saturado. Fenol: -OH ligado direto a anel benzênico. Aldeído: -CHO na ponta da cadeia. Cetona: C=O entre dois carbonos. Ácido Carboxílico: -COOH na extremidade.',
          explanation: 'Éster (-COO- entre carbonos) é responsável pelo aroma de frutas e essências.',
          keyTakeaway: 'Álcool (-OH sat.) | Cetona (C=O meio) | Ácido (-COOH)'
        },
        multipleChoice: {
          topic: 'Identificação de Função Orgânica',
          question: 'A propanona (acetona comercial) possui a estrutura CH₃–CO–CH₃. A qual função orgânica ela pertence?',
          options: [
            'Aldeído',
            'Éster',
            'Cetona',
            'Álcool'
          ],
          fifthOption: 'Ácido carboxílico',
          correctIndex: 2,
          explanation: 'A carbonila (C=O) encontra-se ligada a dois carbonos secundários no meio da cadeia, caracterizando uma cetona.'
        },
        match: {
          topic: 'Reconhecimento de Funções',
          instruction: 'Associe cada grupo funcional ao seu exemplo ou característica:',
          pairs: [
            { left: 'Ácido Carboxílico (-COOH)', right: 'Ácido acético presente no vinagre' },
            { left: 'Éster (-COO-)', right: 'Presente em flavorizantes de frutas e triglicerídeos' },
            { left: 'Amina (-NH₂)', right: 'Derivada da amônia com caráter básico (ex: cafeína)' },
            { left: 'Amida (-CONH₂)', right: 'Carbonila ligada diretamente ao átomo de nitrogênio' }
          ],
          explanation: 'Diferencie Amina (N sem C=O) de Amida (N vizinho direto à carbonila C=O).'
        },
        discursive: {
          topic: 'Carbono Quiral e Hibridização',
          question: 'Qual é a diferença entre carbono sp³, sp² e sp em termos de ligações e geometria?',
          referenceAnswer: 'Carbono sp³ faz 4 ligações simples (tetraédrica); sp² apresenta uma ligação dupla (trigonal plana); sp apresenta uma ligação tripla ou duas duplas (linear).',
          expectedKeywords: ['sp³', 'simples', 'dupla', 'tripla'],
          explanation: 'O carbono é tetravalente: realiza sempre 4 ligações covalentes.'
        }
      },
      {
        stageTitle: 'Isomeria Plana & Espacial (Cis-Trans / Óptica)',
        description: 'Isômeros de função, cadeia, posição e carbono assimétrico (quiral).',
        xpReward: 65,
        flashcard: {
          topic: 'Isomeria Óptica & Cis-Trans',
          question: 'Quais são os pré-requisitos para ocorrer Isomeria Geométrica (Cis-Trans) e Isomeria Óptica?',
          answer: 'Geométrica (Cis-Trans): cadeia aberta com dupla ligação C=C onde CADA carbono da dupla tem dois ligantes diferentes entre si. Óptica: presença de Carbono Quiral (ligado a 4 grupos distintos).',
          explanation: 'Isômeros possuem a MESMA fórmula molecular, mas estruturas espaciais ou funções distintas.',
          keyTakeaway: 'Cis-Trans: C=C com ligantes diferentes | Óptica: 4 ligantes distintos'
        },
        multipleChoice: {
          topic: 'Isomeria de Função',
          question: 'O etanol (CH₃CH₂OH) e o metoximetano (CH₃OCH₃) possuem ambos fórmula molecular C₂H₆O. Que tipo de isomeria eles formam?',
          options: [
            'Isomeria de cadeia',
            'Isomeria de posição',
            'Isomeria de função',
            'Isomeria óptica'
          ],
          fifthOption: 'Tautomeria dinâmica',
          correctIndex: 2,
          explanation: 'Um é álcool e o outro é éter, logo pertencem a funções químicas distintas com a mesma fórmula.'
        },
        match: {
          topic: 'Tipos de Isomeria',
          instruction: 'Associe cada caso à classificação correta de isomeria:',
          pairs: [
            { left: 'Álcool e Éter (mesma fórmula)', right: 'Isomeria de função' },
            { left: 'Butan-1-ol e Butan-2-ol', right: 'Isomeria de posição (muda posição do -OH)' },
            { left: 'Butano e Metilpropano', right: 'Isomeria de cadeia (normal vs ramificada)' },
            { left: 'Enantiômeros D e L', right: 'Isômeros ópticos imagens especulares não sobreponíveis' }
          ],
          explanation: 'Pares clássicos de isomeria de função no ENEM: álcool/éter, aldeído/cetona e ácido/éster.'
        },
        discursive: {
          topic: 'Importância Farmacológica da Quiralidade',
          question: 'Por que dois isômeros ópticos (enantiômeros) de um mesmo medicamento podem ter efeitos biológicos completamente diferentes no organismo?',
          referenceAnswer: 'Porque os receptores e enzimas do corpo humano também são estruturas quirais assimétricas; assim, apenas um dos enantiômeros encaixa perfeitamente no sítio ativo como uma chave na fechadura.',
          expectedKeywords: ['receptores', 'encaixe', 'assimétricos', 'enzimas'],
          explanation: 'O caso clássico é a talidomida, cujo um isômero era sedativo e o outro teratogênico.'
        }
      },
      {
        stageTitle: 'Reações Orgânicas & Polímeros / Saponificação',
        description: 'Esterificação, hidrólise alcalina (sabão) e polímeros.',
        xpReward: 80,
        flashcard: {
          topic: 'Esterificação vs Saponificação',
          question: 'Quais são os reagentes e produtos das reações de Esterificação e Saponificação?',
          answer: 'Esterificação: Ácido Carboxílico + Álcool → Éster + Água. Saponificação: Éster (gordura/óleo) + Base forte (NaOH/KOH) → Sal de ácido graxo (Sabão) + Glicerol.',
          explanation: 'A molécula de sabão tem uma cabeça polar (iônica) que interage com a água e uma cauda apolar que interage com a gordura (micelas).',
          keyTakeaway: 'Sabão = parte polar (água) + cauda apolar (gordura)'
        },
        multipleChoice: {
          topic: 'Ação Limpante do Sabão',
          question: 'Como o sabão consegue remover manchas de óleo usando apenas água?',
          options: [
            'Dissolve a gordura transformando-a em gás carbônico',
            'Sua cadeia carbônica apolar envolve a gordura e a cabeça polar liga-se à água formando micelas',
            'Eleva o pH da água evaporando instantaneamente os lipídios',
            'Substitui as ligações covalentes da sujeira por ligações metálicas'
          ],
          fifthOption: 'Oxida completamente os ácidos graxos transformando-os em sais minerais inertes',
          correctIndex: 1,
          explanation: 'Por ser anfifílico (ter região polar e apolar), o sabão forma micelas que emulsificam a gordura na água.'
        },
        match: {
          topic: 'Reações Orgânicas no ENEM',
          instruction: 'Relacione cada reação orgânica à sua aplicação:',
          pairs: [
            { left: 'Transesterificação', right: 'Produção de biodiesel a partir de óleo vegetal + álcool' },
            { left: 'Saponificação', right: 'Reação de triglicerídeo com NaOH formando sabão' },
            { left: 'Adição em alcenos', right: 'Rompimento de ligação dupla com entrada de H₂ ou Br₂' },
            { left: 'Polimerização', right: 'União de vários monômeros formando plásticos como PET ou PVC' }
          ],
          explanation: 'A transesterificação gera biodiesel e glicerina como coproduto.'
        },
        discursive: {
          topic: 'Caráter Anfifílico',
          question: 'O que significa dizer que o detergente ou sabão possui caráter anfifílico?',
          referenceAnswer: 'Significa que a mesma molécula possui uma extremidade apolar (hidrofóbica), que se liga a óleos e gorduras, e outra extremidade polar/iônica (hidrofílica), solúvel em água.',
          expectedKeywords: ['polar', 'apolar', 'água', 'gordura'],
          explanation: 'Esse duplo comportamento permite misturar fases imiscíveis.'
        }
      }
    ]
  },

  // ===================== BIOLOGIA =====================
  {
    id: 'cur_bio_citologia',
    subject: 'Biologia',
    topicTitle: 'Citologia, Organelas e Metabolismo Celular',
    aliases: ['citologia', 'celula', 'organelas', 'mitocondria', 'cloroplasto', 'ribossomo', 'membrana plasmatica', 'fotossintese', 'respiracao celular', 'osmose'],
    description: 'Células procariontes e eucariontes, transporte pela membrana, organelas, respiração celular e fotossíntese.',
    lessons: [
      {
        stageTitle: 'Organelas & Teoria Endossimbiótica',
        description: 'Funções das organelas e diferenças entre célula animal, vegetal e bacteriana.',
        xpReward: 50,
        flashcard: {
          topic: 'Rota de Secreção Proteica',
          question: 'Qual o papel integrado do Ribossomo, Retículo Endoplasmático Rugoso (RER) e Complexo Golgiense?',
          answer: 'Ribossomos sintetizam proteínas; o RER produz e transporta proteínas destinadas à secreção; o Complexo Golgiense modifica, empacota em vesículas e secreta essas proteínas para fora da célula.',
          explanation: 'O Complexo Golgiense também origina os lisossomos (digestão intracelular) e o acrossomo do espermatozoide.',
          keyTakeaway: 'RER sintetiza → Golgi empacota e secreta'
        },
        multipleChoice: {
          topic: 'Teoria Endossimbiótica',
          question: 'Quais organelas possuem DNA próprio circular, ribossomos 70S e dupla membrana, evidenciando origem procariótica ancestral?',
          options: [
            'Lisossomo e Centríolo',
            'Mitocôndria e Cloroplasto',
            'Complexo Golgiense e Peroxissomo',
            'Retículo Liso e Vacúolo'
          ],
          fifthOption: 'Ribossomo e Citoesqueleto',
          correctIndex: 1,
          explanation: 'Mitocôndrias e cloroplastos derivam de antigos procariontes englobados em simbiose por células primitivas.'
        },
        match: {
          topic: 'Organelas Citoplasmáticas',
          instruction: 'Associe cada organela à sua principal função:',
          pairs: [
            { left: 'Mitocôndria', right: 'Respiração celular aeróbica e produção de ATP' },
            { left: 'Lisossomo', right: 'Digestão intracelular e autofagia com enzimas ácidas' },
            { left: 'Retículo Endoplasmático Liso', right: 'Síntese de lipídios e desintoxicação (álcool/fármacos)' },
            { left: 'Cloroplasto', right: 'Fotossíntese exclusiva de algas e plantas' }
          ],
          explanation: 'Células do fígado possuem retículo liso abundante para metabolizar toxinas.'
        },
        discursive: {
          topic: 'Procarionte vs Eucarionte',
          question: 'Cite duas diferenças estruturais fundamentais entre uma bactéria (procarionte) e uma célula humana (eucarionte).',
          referenceAnswer: 'A bactéria procarionte não possui carioteca (membrana nuclear), deixando seu DNA disperso no citoplasma, e não apresenta organelas membranosas; já a eucarionte tem núcleo delimitado por carioteca e organelas membranosas como mitocôndrias.',
          expectedKeywords: ['carioteca', 'núcleo', 'organelas membranosas', 'dna'],
          explanation: 'Ribossomos existem em ambas, pois toda célula sintetiza proteínas.'
        }
      },
      {
        stageTitle: 'Membrana Plasmática & Transporte Celular',
        description: 'Modelo mosaico fluido, osmose, difusão e bomba de sódio e potássio.',
        xpReward: 65,
        flashcard: {
          topic: 'Transporte Passivo vs Ativo',
          question: 'Qual é a diferença fundamental entre Transporte Passivo (difusão/osmose) e Transporte Ativo?',
          answer: 'Transporte Passivo ocorre a favor do gradiente de concentração (do mais para o menos concentrado) SEM gasto de ATP. Transporte Ativo ocorre CONTRA o gradiente (ex: Bomba de Na⁺/K⁺) COM gasto de ATP.',
          explanation: 'Na osmose, a ÁGUA se move espontaneamente do meio hipotônico (menos soluto) para o hipertônico (mais soluto).',
          keyTakeaway: 'Passivo: sem ATP (a favor) | Ativo: gasta ATP (contra)'
        },
        multipleChoice: {
          topic: 'Osmose na Prática',
          question: 'Ao temperar folhas de alface com bastante sal e deixá-las em repouso, elas murcham rapidamente. Que fenômeno explica isso?',
          options: [
            'Transporte ativo de clorofila para fora da folha',
            'Osmose: saída de água das células para o meio externo hipertônico',
            'Fagocitose de cloreto de sódio pelos estômatos',
            'Lise celular por excesso de turgência'
          ],
          fifthOption: 'Pinocitose acelerada de cristais sólidos pela parede celular',
          correctIndex: 1,
          explanation: 'O meio externo salgado fica hipertônico, puxando água do interior das células vegetais por osmose.'
        },
        match: {
          topic: 'Mecanismos de Membrana',
          instruction: 'Associe cada transporte à sua característica:',
          pairs: [
            { left: 'Osmose', right: 'Passagem de água do meio hipotônico para o hipertônico' },
            { left: 'Difusão facilitada', right: 'Passagem a favor do gradiente mediada por proteína sem ATP' },
            { left: 'Bomba de Na⁺ e K⁺', right: 'Transporte ativo contra o gradiente com gasto de ATP' },
            { left: 'Fagocitose', right: 'Englobamento de partículas sólidas por pseudópodes' }
          ],
          explanation: 'Células vegetais não estouram em água pura porque a parede celular de celulose resiste à pressão.'
        },
        discursive: {
          topic: 'Soro Fisiológico em Hemácias',
          question: 'Por que injetar água destilada pura diretamente na veia causaria rompimento das hemácias (hemólise)?',
          referenceAnswer: 'Porque a água pura é hipotônica em relação ao citoplasma das hemácias. Por osmose, entraria água em excesso na célula até romper a membrana plasmática.',
          expectedKeywords: ['hipotônica', 'osmose', 'entraria água', 'romper'],
          explanation: 'Por isso infusões intravenosas utilizam soro fisiológico isotônico (NaCl 0,9%).'
        }
      },
      {
        stageTitle: 'Respiração Celular, Fermentação e Fotossíntese',
        description: 'Glicólise, Ciclo de Krebs, Cadeia Respiratória e etapas da fotossíntese.',
        xpReward: 80,
        flashcard: {
          topic: 'Etapas da Respiração Celular Aeróbica',
          question: 'Onde ocorre cada uma das 3 etapas da respiração celular e qual gera mais ATP?',
          answer: '1) Glicólise: no CITOSOL (anaeróbica, gera 2 ATP líquidos); 2) Ciclo de Krebs: na MATRIZ mitocondrial; 3) Cadeia Respiratória / Fosforilação Oxidativa: nas CRISTAS mitocondriais (utiliza O₂ e gera a maior parte do ATP).',
          explanation: 'O oxigênio funciona como aceptor final de elétrons formando água metabólica.',
          keyTakeaway: 'Glicólise=Citosol | Krebs=Matriz | Cadeia=Cristas (maior ATP)'
        },
        multipleChoice: {
          topic: 'Fermentação Lática',
          question: 'Durante um exercício físico intenso com déficit momentâneo de oxigênio nos músculos, qual processo garante geração rápida de energia provocando fadiga?',
          options: [
            'Fotossíntese anaeróbia',
            'Fermentação lática no citosol',
            'Ciclo de Calvin mitocondrial',
            'Quimiossíntese bacteriana'
          ],
          fifthOption: 'Fosforilação oxidativa exclusiva em cloroplastos',
          correctIndex: 1,
          explanation: 'As fibras musculares recorrem à fermentação lática, produzindo 2 ATP por glicose e acumulando ácido lático.'
        },
        match: {
          topic: 'Bioenergética Celular',
          instruction: 'Associe cada processo bioquímico ao seu local ou produto:',
          pairs: [
            { left: 'Fase Clara (Fotoquímica)', right: 'Ocorre nos tilacoides; libera O₂ pela fotólise da água' },
            { left: 'Fase Escura (Ciclo de Calvin)', right: 'Ocorre no estroma; fixa CO₂ produzindo glicose' },
            { left: 'Fermentação alcoólica', right: 'Realizada por leveduras produzindo etanol e CO₂ (pão)' },
            { left: 'Oxigênio (O₂) na respiração', right: 'Aceptor final de elétrons na cadeia respiratória' }
          ],
          explanation: 'O O₂ liberado na fotossíntese vem da quebra da molécula de água (H₂O), e não do CO₂!'
        },
        discursive: {
          topic: 'Origem do Oxigênio na Fotossíntese',
          question: 'Na equação da fotossíntese (CO₂ + H₂O → Glicose + O₂), qual reagente fornece os átomos de oxigênio para o gás O₂ liberado na atmosfera?',
          referenceAnswer: 'A água (H₂O), por meio da fotólise da água ocorrida na etapa fotoquímica (fase clara) nos tilacoides do cloroplasto.',
          expectedKeywords: ['água', 'fotólise', 'fase clara', 'tilacoides'],
          explanation: 'O oxigênio presente no CO₂ incorpora-se na glicose e na água formada ao final.'
        }
      }
    ]
  },
  {
    id: 'cur_bio_genetica',
    subject: 'Biologia',
    topicTitle: 'Genética Mendeliana, Biologia Molecular e Biotecnologia',
    aliases: ['genetica', 'mendel', 'primeira lei de mendel', 'segunda lei de mendel', 'dna', 'rna', 'sintese proteica', 'heredograma', 'biotecnologia', 'crispr', 'transcricao', 'traducao'],
    description: 'Genótipo vs fenótipo, cruzamentos mendelianos, heredogramas, dogma central e biotecnologia.',
    lessons: [
      {
        stageTitle: '1ª Lei de Mendel & Conceitos Básicos',
        description: 'Alelos, homozigoto, heterozigoto, genótipo, fenótipo e probabilidade.',
        xpReward: 50,
        flashcard: {
          topic: 'Genótipo vs Fenótipo',
          question: 'Qual a relação entre Genótipo, Fenótipo e Ambiente?',
          answer: 'Fenótipo = Genótipo + Ambiente. Genótipo é a carga genética (alelos recebidos); Fenótipo são as características observáveis resultantes da interação desses genes com o meio.',
          explanation: 'Dois gêmeos univitelinos possuem o mesmo genótipo, mas podem ter massa muscular ou pele diferentes conforme rotina e sol.',
          keyTakeaway: 'Fenótipo = Genótipo + Meio Ambiente'
        },
        multipleChoice: {
          topic: 'Cruzamento Monohíbrido (Aa × Aa)',
          question: 'No cruzamento entre dois heterozigotos (Aa × Aa) com dominância completa, qual é a probabilidade de nascer um indivíduo com fenótipo recessivo (aa)?',
          options: [
            '75% (3/4)',
            '50% (1/2)',
            '25% (1/4)',
            '0%'
          ],
          fifthOption: '100%',
          correctIndex: 2,
          explanation: 'O quadro gera 1 AA : 2 Aa : 1 aa. Apenas aa (1 em 4 = 25%) manifesta o fenótipo recessivo.'
        },
        match: {
          topic: 'Termos da Genética',
          instruction: 'Associe cada conceito genético à sua definição:',
          pairs: [
            { left: 'Homozigoto (AA ou aa)', right: 'Indivíduo com dois alelos idênticos no locus' },
            { left: 'Heterozigoto (Aa)', right: 'Possui dois alelos diferentes para a mesma característica' },
            { left: 'Codominância (Ex: Tipo AB)', right: 'Ambos os alelos manifestam-se simultaneamente no fenótipo' },
            { left: 'Cruzamento-teste', right: 'Cruzar fenótipo dominante com homozigoto recessivo (aa)' }
          ],
          explanation: 'Se no cruzamento-teste surgir qualquer descendente recessivo, o genitor dominante era heterozigoto (Aa).'
        },
        discursive: {
          topic: 'Leitura de Heredograma',
          question: 'Em um heredograma, se pais fenotipicamente normais têm uma filha afetada por certa anomalia genética, essa característica é dominante ou recessiva? Por quê?',
          referenceAnswer: 'É recessiva. Pais normais que geram filho afetado precisam ser ambos heterozigotos portadores (Aa × Aa), transmitindo um alelo recessivo cada para formar a filha aa.',
          expectedKeywords: ['recessiva', 'heterozigotos', 'aa', 'portadores'],
          explanation: 'Regra de ouro: pais iguais com filho diferente sempre indicam pais heterozigotos.'
        }
      },
      {
        stageTitle: 'DNA, RNA & Síntese Proteica (Dogma Central)',
        description: 'Replicação semiconservativa, transcrição, tradução e código genético.',
        xpReward: 65,
        flashcard: {
          topic: 'Dogma Central da Biologia Molecular',
          question: 'Quais são as três etapas do fluxo da informação genética e suas bases nitrogenadas?',
          answer: '1) Replicação: DNA → DNA (semiconservativa); 2) Transcrição: DNA → RNAm (no núcleo); 3) Tradução: RNAm → Proteína (nos ribossomos). O DNA tem T (timina) pareando com A; o RNA substitui timina por U (uracila).',
          explanation: 'Na transcrição de A-T-C-G do DNA molde, forma-se U-A-G-C no RNAm.',
          keyTakeaway: 'DNA (A-T, C-G) → RNAm (U no lugar de T) → Proteína'
        },
        multipleChoice: {
          topic: 'Transcrição de Fita de DNA',
          question: 'Se um segmento da fita molde de DNA apresenta a sequência TAC GGA, qual será a sequência complementar do RNA mensageiro transcrito?',
          options: [
            'ATG CCT',
            'AUG CCU',
            'UAC GGA',
            'UAG CCU'
          ],
          fifthOption: 'AUG GGA',
          correctIndex: 1,
          explanation: 'No RNA: T→A, A→U, C→G, G→C. Logo, TAC GGA transcreve-se em AUG CCU.'
        },
        match: {
          topic: 'Biologia Molecular',
          instruction: 'Associe cada conceito molecular ao seu significado:',
          pairs: [
            { left: 'Código genético degenerado', right: 'Mais de um códon pode codificar o mesmo aminoácido' },
            { left: 'RNA transportador (RNAt)', right: 'Traz aminoácidos e pareia seu anticódon ao RNAm' },
            { left: 'Replicação semiconservativa', right: 'Cada novo DNA guarda uma fita original e uma nova' },
            { left: 'Mutação silenciosa', right: 'Troca de base que mantém o mesmo aminoácido final' }
          ],
          explanation: 'A degeneração do código genético amortece o impacto de várias mutações pontuais.'
        },
        discursive: {
          topic: 'Diferenciação Celular',
          question: 'Se um neurônio e uma célula da pele humana possuem exatamente o mesmo DNA, por que produzem proteínas tão diferentes?',
          referenceAnswer: 'Por causa da regulação da expressão gênica: cada tipo celular ativa (transcreve) apenas um conjunto específico de genes necessários à sua função e mantém os demais silenciados.',
          expectedKeywords: ['expressão gênica', 'regulação', 'ativam', 'específicos'],
          explanation: 'Ter o mesmo genoma não significa expressar todos os genes em todas as células.'
        }
      },
      {
        stageTitle: 'Sistema ABO & Biotecnologia Moderna',
        description: 'Aglutinógenos/aglutininas, DNA recombinante, PCR e vacinas de RNAm.',
        xpReward: 80,
        flashcard: {
          topic: 'Transfusão ABO',
          question: 'Por que o sangue tipo O é doador universal de hemácias e o tipo AB é receptor universal?',
          answer: 'Hemácias tipo O não possuem antígenos A nem B na superfície (não são atacadas pelos anticorpos do receptor). Indivíduos AB não têm anticorpos anti-A nem anti-B no plasma, aceitando qualquer hemácia.',
          explanation: 'Para plasma sanguíneo ocorre o inverso, pois os anticorpos residem no plasma!',
          keyTakeaway: 'Hemácias O = doador universal | AB = receptor universal'
        },
        multipleChoice: {
          topic: 'Técnicas Biotecnológicas',
          question: 'Qual técnica de laboratório permite amplificar milhões de cópias de um pequeno fragmento de DNA em poucas horas, sendo essencial para exames forenses e diagnósticos?',
          options: [
            'Clonagem por transferência nuclear',
            'PCR (Reação em Cadeia da Polimerase)',
            'Eletroforese de proteínas',
            'Terapia com células-tronco embrionárias'
          ],
          fifthOption: 'Fermentação bacteriana em biorreator',
          correctIndex: 1,
          explanation: 'A PCR multiplica regiões específicas do DNA utilizando ciclos térmicos e a enzima Taq polimerase.'
        },
        match: {
          topic: 'Ferramentas de Biotecnologia',
          instruction: 'Associe cada tecnologia genética à sua finalidade:',
          pairs: [
            { left: 'Enzimas de restrição', right: 'Cortam o DNA em sequências específicas ("tesouras moleculares")' },
            { left: 'Transgênico (OGM)', right: 'Organismo que recebeu gene funcional de outra espécie' },
            { left: 'CRISPR-Cas9', right: 'Edição genética precisa alterando trechos do genoma' },
            { left: 'Teste de DNA (paternidade)', right: 'Compara bandas eletroforéticas herdadas de pai e mãe' }
          ],
          explanation: 'Bactérias modificadas produzem insulina humana idêntica graças à tecnologia do DNA recombinante.'
        },
        discursive: {
          topic: 'Exame de Paternidade em Bandas',
          question: 'Em um teste de DNA (eletroforese), como identificamos o pai biológico comparando as bandas da criança, da mãe e de dois supostos pais?',
          referenceAnswer: 'Todas as bandas presentes no perfil genético do filho que NÃO vieram da mãe devem estar obrigatoriamente presentes no perfil do pai biológico.',
          expectedKeywords: ['não vieram da mãe', 'bandas', 'pai biológico', 'metade'],
          explanation: 'Cada indivíduo herda metade dos seus fragmentos genéticos da mãe e metade do pai.'
        }
      }
    ]
  },
  {
    id: 'cur_bio_ecologia',
    subject: 'Biologia',
    topicTitle: 'Ecologia, Relações Ecológicas e Ciclos Biogeoquímicos',
    aliases: ['ecologia', 'cadeia alimentar', 'relacoes ecologicas', 'ciclo do nitrogenio', 'ciclo do carbono', 'eutrofizacao', 'bioacumulacao', 'sucessao ecologica', 'ciclos biogeoquimicos'],
    description: 'Fluxo de energia, interações biológicas, ciclo do nitrogênio e impactos ambientais.',
    lessons: [
      {
        stageTitle: 'Cadeias Alimentares & Fluxo de Energia',
        description: 'Níveis tróficos, pirâmides ecológicas e magnificação trófica.',
        xpReward: 50,
        flashcard: {
          topic: 'Energia Unidirecional vs Matéria Cíclica',
          question: 'Por que a energia nos ecossistemas diminui a cada nível trófico enquanto a matéria é reaproveitada?',
          answer: 'A energia tem fluxo UNIDIRECIONAL e decrescente (apenas ~10% passa ao nível seguinte; o resto se perde como calor na respiração). Já a matéria é CÍCLICA graças aos decompositores (fungos e bactérias).',
          explanation: 'Com pesticidas ou mercúrio não biodegradáveis ocorre o inverso: eles concentram-se no topo da cadeia (bioacumulação).',
          keyTakeaway: 'Energia diminui (~10%) | Matéria recicla | Toxinas acumulam no topo'
        },
        multipleChoice: {
          topic: 'Magnificação Trófica',
          question: 'Em um rio contaminado por mercúrio (metal pesado não metabolizado), qual organismo apresentará maior concentração de mercúrio por quilograma de tecido?',
          options: [
            'Algas fitoplanctônicas produtoras',
            'Microcrustáceos herbívoros',
            'Peixes pequenos consumidores secundários',
            'Gaviões-pescadores no topo da cadeia'
          ],
          fifthOption: 'Bactérias decompositoras de matéria orgânica mineral',
          correctIndex: 3,
          explanation: 'Pela magnificação trófica, substâncias acumulativas concentram-se progressivamente nos predadores de topo.'
        },
        match: {
          topic: 'Relações Ecológicas',
          instruction: 'Associe cada interação ecológica ao seu exemplo clássico:',
          pairs: [
            { left: 'Mutualismo (+/+ obrigatória)', right: 'Líquens (algas + fungos) ou Rhizobium + leguminosas' },
            { left: 'Comensalismo (+/0)', right: 'Rêmora aproveitando restos do tubarão sem prejudicá-lo' },
            { left: 'Parasitismo (+/-)', right: 'Carrapato sugando sangue de mamífero' },
            { left: 'Competição (-/-)', right: 'Duas espécies disputando o mesmo recurso limitado' }
          ],
          explanation: 'Na protocooperação (+/+), a troca beneficia ambos mas não é obrigatória para sobreviverem.'
        },
        discursive: {
          topic: 'Pirâmide de Energia',
          question: 'Por que uma pirâmide ecológica de energia nunca pode aparecer invertida (base menor que o topo), ao contrário da pirâmide de números?',
          referenceAnswer: 'Porque em cada transferência trófica grande parte da energia é dissipada na respiração celular e como calor, garantindo que os produtores tenham sempre mais energia disponível que os consumidores.',
          expectedKeywords: ['dissipada', 'calor', 'produtores', 'diminui'],
          explanation: 'Uma árvore gigante pode abrigar milhares de insetos (números invertida), mas concentra toda a energia primária.'
        }
      },
      {
        stageTitle: 'Ciclo do Nitrogênio & Carbono',
        description: 'Bactérias fixadoras, nitrificação, desnitrificação e efeito estufa.',
        xpReward: 65,
        flashcard: {
          topic: 'Bactérias no Ciclo do Nitrogênio',
          question: 'Por que plantas e animais dependem de bactérias no Ciclo do Nitrogênio mesmo respirando 78% de N₂ no ar?',
          answer: 'Porque a ligação tripla do N₂ atmosférico não pode ser quebrada diretamente por plantas ou animais. Bactérias fixadoras (Rhizobium) convertem N₂ em amônia, e bactérias nitrificantes transformam-na em nitratos assimiláveis.',
          explanation: 'A rotação de culturas intercalando leguminosas (soja/feijão) enriquece naturalmente o solo com nitrogênio.',
          keyTakeaway: 'Rhizobium fixa N₂ → Nitrificação gera NO₃⁻ assimilável'
        },
        multipleChoice: {
          topic: 'Fixação Biológica',
          question: 'Por que agricultores plantam soja ou feijão antes de cultivar milho em um mesmo terreno?',
          options: [
            'Para eliminar todo o oxigênio do solo',
            'Porque suas raízes abrigam bactérias fixadoras que enriquecem o solo com compostos nitrogenados',
            'Para acidificar o solo e impedir o crescimento de raízes',
            'Porque leguminosas convertem carbono fóssil em fósforo'
          ],
          fifthOption: 'Para impedir a fotossíntese das plantas daninhas ao redor da lavoura',
          correctIndex: 1,
          explanation: 'A simbiose entre leguminosas e bactérias Rhizobium repõe nitrogênio natural no solo.'
        },
        match: {
          topic: 'Etapas do Nitrogênio e Carbono',
          instruction: 'Relacione cada processo ao seu papel nos ciclos biogeoquímicos:',
          pairs: [
            { left: 'Fixação biológica (Rhizobium)', right: 'Converte N₂ do ar em amônia (NH₃/NH₄⁺)' },
            { left: 'Desnitrificação', right: 'Devolve nitratos do solo à atmosfera na forma de N₂' },
            { left: 'Fotossíntese no ciclo do C', right: 'Sequestra CO₂ atmosférico fixando-o em biomassa' },
            { left: 'Queima de combustíveis fósseis', right: 'Libera carbono antigo armazenado aumentando efeito estufa' }
          ],
          explanation: 'Sem o ciclo do nitrogênio não haveria síntese de proteínas nem de ácidos nucleicos (DNA/RNA).'
        },
        discursive: {
          topic: 'Eutrofização de Lagos',
          question: 'Explique a sequência de eventos pela qual o despejo de esgoto rico em fósforo e nitrogênio mata peixes por asfixia (eutrofização).',
          referenceAnswer: 'O excesso de nutrientes provoca floração exagerada de algas na superfície (bloqueando luz solar). Quando morrem, bactérias decompositoras aeróbias multiplicam-se e consomem quase todo o oxigênio dissolvido da água, matando peixes asfixiados.',
          expectedKeywords: ['nutrientes', 'algas', 'bactérias', 'oxigênio'],
          explanation: 'Quem consome o oxigênio da água não são as algas vivas, mas as bactérias na decomposição.'
        }
      },
      {
        stageTitle: 'Sucessão Ecológica & Controle Biológico',
        description: 'Espécies pioneiras, comunidade clímax e manejo sustentável de pragas.',
        xpReward: 80,
        flashcard: {
          topic: 'Sucessão Ecológica',
          question: 'Como evolui uma comunidade durante a Sucessão Ecológica das espécies pioneiras até o clímax?',
          answer: 'Inicia-se com espécies pioneiras resistentes (ex: líquens e gramíneas em rocha nua), aumentando gradualmente biomassa, matéria orgânica e diversidade até atingir o estágio estável chamado Comunidade Clímax.',
          explanation: 'Na sucessão secundária (área já antes habitada, após queimada ou desmatamento), a recuperação é bem mais rápida.',
          keyTakeaway: 'Pioneiras → Intermediárias → Clímax (estável)'
        },
        multipleChoice: {
          topic: 'Sucessão Primária vs Secundária',
          question: 'Uma floresta tropical sofreu incêndio e iniciou regeneração a partir do solo já existente com banco de sementes. Esse processo é classificado como:',
          options: [
            'Sucessão primária',
            'Sucessão secundária',
            'Eutrofização natural',
            'Seleção artificial'
          ],
          fifthOption: 'Clímax abiótico estático',
          correctIndex: 1,
          explanation: 'Quando já havia comunidade anterior e solo estruturado com sementes/nutrientes, trata-se de sucessão secundária.'
        },
        match: {
          topic: 'Dinâmica e Sustentabilidade',
          instruction: 'Associe cada conceito ecológico à sua definição:',
          pairs: [
            { left: 'Comunidade Clímax', right: 'Estágio final de maior equilíbrio e biodiversidade' },
            { left: 'Controle biológico', right: 'Uso de predador natural para conter praga agrícola sem veneno' },
            { left: 'Espécie exótica invasora', right: 'Introduzida fora de seu habitat competindo sem predadores' },
            { left: 'Nicho ecológico', right: 'Papel funcional e hábitos da espécie no ecossistema' }
          ],
          explanation: 'Habitat é o "endereço" da espécie; nicho ecológico é a "profissão" dela no ambiente.'
        },
        discursive: {
          topic: 'Vantagem do Controle Biológico',
          question: 'Qual é a principal vantagem ambiental do controle biológico de pragas em comparação com o uso intenso de agrotóxicos químicos?',
          referenceAnswer: 'Ele evita a contaminação do solo e da água, impede a bioacumulação de venenos na cadeia alimentar e não provoca resistência genética generalizada ou morte de polinizadores como abelhas.',
          expectedKeywords: ['contaminação', 'bioacumulação', 'polinizadores', 'específico'],
          explanation: 'Deve-se apenas estudar previamente o predador para que ele próprio não vire praga.'
        }
      }
    ]
  },
  {
    id: 'cur_bio_evolucao_fisiologia',
    subject: 'Biologia',
    topicTitle: 'Evolução, Fisiologia Humana e Imunologia',
    aliases: ['evolucao', 'selecao natural', 'darwin', 'lamarck', 'fisiologia humana', 'imunologia', 'vacina', 'soro', 'sistema imunologico', 'anticorpos'],
    description: 'Lamarck vs Darwin vs Neodarwinismo, seleção natural, vacinas vs soros e regulação hormonal.',
    lessons: [
      {
        stageTitle: 'Teorias Evolutivas: Lamarck, Darwin e Neodarwinismo',
        description: 'Mecanismo real da seleção natural e papel das mutações.',
        xpReward: 50,
        flashcard: {
          topic: 'Darwin vs Lamarck',
          question: 'Por que bactérias desenvolvem resistência a antibióticos segundo Darwin, e não segundo Lamarck?',
          answer: 'Segundo Darwin/Neodarwinismo, bactérias resistentes JÁ existiam antes por mutações aleatórias; o antibiótico não "criou" resistência, apenas eliminou as sensíveis e selecionou as resistentes para se reproduzir.',
          explanation: 'Lamarck defendia erroneamente que o uso modificava o órgão e essa mudança adquirida passava aos filhos.',
          keyTakeaway: 'O meio SELECIONA variações preexistentes, não as cria'
        },
        multipleChoice: {
          topic: 'Neodarwinismo (Teoria Sintética)',
          question: 'Qual contribuição genética moderna completou a teoria de Darwin explicando a origem das variações hereditárias?',
          options: [
            'Herança dos caracteres adquiridos pelo uso intenso',
            'Mutações gênicas e recombinação genética (crossing-over na meiose)',
            'Transfusão espontânea de genes pelo sangue',
            'Adaptação consciente orientada pela vontade do organismo'
          ],
          fifthOption: 'Transmissão direta de cicatrizes musculares aos descendentes',
          correctIndex: 1,
          explanation: 'O Neodarwinismo uniu a Seleção Natural de Darwin ao conhecimento genético de mutações e recombinação meiótica.'
        },
        match: {
          topic: 'Conceitos Evolutivos',
          instruction: 'Associe cada conceito evolutivo à sua definição:',
          pairs: [
            { left: 'Órgãos homólogos', right: 'Mesma origem embrionária com funções variadas (divergência)' },
            { left: 'Órgãos análogos', right: 'Origens distintas com mesma função (convergência: asa ave/inseto)' },
            { left: 'Seleção natural', right: 'Sobrevivência e reprodução diferencial dos mais aptos ao meio' },
            { left: 'Especiação alopátrica', right: 'Isolamento geográfico gerando duas espécies ao longo do tempo' }
          ],
          explanation: 'Órgãos homólogos comprovam parentesco evolutivo a partir de ancestral comum.'
        },
        discursive: {
          topic: 'Uso Indiscriminado de Antibióticos',
          question: 'Explique por que interromper um antibiótico antes do prazo facilita o surgimento de superbactérias.',
          referenceAnswer: 'Porque as primeiras doses eliminam apenas as bactérias mais fracas e sensíveis, deixando vivas as variantes parcialmente resistentes que se multiplicam e dominam a infecção por seleção natural.',
          expectedKeywords: ['sensíveis', 'resistentes', 'seleção natural', 'multiplicam'],
          explanation: 'Tomar o ciclo completo garante a eliminação até das cepas menos sensíveis.'
        }
      },
      {
        stageTitle: 'Imunologia: Vacina vs Soro Terapêutico',
        description: 'Imunização ativa duradoura vs imunização passiva imediata.',
        xpReward: 65,
        flashcard: {
          topic: 'Vacina vs Soro',
          question: 'Qual a diferença biológica entre tomar uma Vacina e tomar um Soro antiofídico?',
          answer: 'VACINA contém antígenos atenuados/mortos ou RNAm → estimula o próprio corpo a produzir anticorpos e células de memória (Imunização ATIVA, preventiva e duradoura). SORO já traz anticorpos prontos → ação imediata e temporária (Imunização PASSIVA, curativa).',
          explanation: 'Picada de cobra peçonhenta exige SORO imediato porque não há tempo de esperar o corpo fabricar anticorpos.',
          keyTakeaway: 'Vacina: antígenos → memória (ativa) | Soro: anticorpos prontos (passiva)'
        },
        multipleChoice: {
          topic: 'Escolha entre Soro e Vacina',
          question: 'Um trabalhador rural foi picado por uma jararaca há 20 minutos. Qual medida médica deve ser aplicada imediatamente?',
          options: [
            'Aplicar vacina preventiva para induzir memória imunológica lenta',
            'Administrar soro antiofídico contendo anticorpos prontos para neutralizar a toxina',
            'Ministrar antibiótico para estimular glóbulos vermelhos',
            'Aplicar hormônio insulina para digerir o veneno'
          ],
          fifthOption: 'Induzir resposta primária lenta por meio de antígeno atenuado',
          correctIndex: 1,
          explanation: 'Como o veneno age rapidamente, é necessário soro com anticorpos prontos (imunização passiva).'
        },
        match: {
          topic: 'Sistema Imunológico',
          instruction: 'Associe cada componente imunológico à sua função:',
          pairs: [
            { left: 'Vacina (Imunização ativa)', right: 'Induz produção própria de anticorpos e memória' },
            { left: 'Soro (Imunização passiva)', right: 'Fornece anticorpos prontos de efeito imediato' },
            { left: 'Antígeno', right: 'Molécula estranha (vírus/toxina) que ativa a defesa' },
            { left: 'Linfócitos B', right: 'Produzem anticorpos específicos após ativação' }
          ],
          explanation: 'O aleitamento materno também transfere anticorpos prontos (imunidade passiva natural) ao bebê.'
        },
        discursive: {
          topic: 'Doses de Reforço',
          question: 'Por que a segunda dose de uma vacina desencadeia uma resposta imunológica muito mais rápida e intensa do que a primeira?',
          referenceAnswer: 'Porque após a primeira dose formaram-se células de memória imunológica (linfócitos B e T de memória), capazes de reconhecer o antígeno rapidamente e produzir anticorpos em alta escala no novo contato.',
          expectedKeywords: ['células de memória', 'rápida', 'anticorpos', 'primeiro contato'],
          explanation: 'A resposta imune secundária evita que o patógeno se multiplique a ponto de causar doença grave.'
        }
      },
      {
        stageTitle: 'Fisiologia Humana: Digestão, Circulação e Hormônios',
        description: 'Enzimas digestivas, pequena/grande circulação e insulina/glucagon.',
        xpReward: 80,
        flashcard: {
          topic: 'Insulina vs Glucagon no Pâncreas',
          question: 'Como os hormônios Insulina e Glucagon regulam a glicemia no sangue?',
          answer: 'Após refeições (glicose alta), o pâncreas libera INSULINA, que facilita a entrada de glicose nas células e seu estoque como glicogênio (reduz a glicemia). Em jejum (glicose baixa), libera GLUCAGON, que quebra glicogênio no fígado devolvendo glicose ao sangue.',
          explanation: 'São hormônios antagônicos que mantêm a homeostase energética do organismo.',
          keyTakeaway: 'Insulina baixa glicemia | Glucagon sobe glicemia'
        },
        multipleChoice: {
          topic: 'Digestão de Proteínas e Lipídios',
          question: 'Qual secreção produzida pelo fígado e armazenada na vesícula biliar NÃO contém enzimas, mas emulsifica gorduras facilitando a ação das lipases?',
          options: [
            'Suco gástrico (pepsina)',
            'Saliva (amilase salivar)',
            'Bile',
            'Suco pancreático (tripsina)'
          ],
          fifthOption: 'Suco entérico (maltase)',
          correctIndex: 2,
          explanation: 'Os sais biliares funcionam como detergentes naturais quebrando gotas grandes de gordura em gotículas menores.'
        },
        match: {
          topic: 'Sistemas Fisiológicos',
          instruction: 'Associe cada enzima ou estrutura fisiológica à sua função:',
          pairs: [
            { left: 'Pepsina (Estômago, pH ácido)', right: 'Inicia a digestão química das proteínas' },
            { left: 'Alvéolos pulmonares', right: 'Local da hematose (troca O₂ e CO₂ por difusão)' },
            { left: 'Néfrons renais', right: 'Filtram o sangue e reabsorvem água e glicose' },
            { left: 'Hormônio ADH', right: 'Aumenta reabsorção de água nos rins reduzindo a urina' }
          ],
          explanation: 'O álcool inibe o hormônio ADH, aumentando o volume de urina e causando desidratação.'
        },
        discursive: {
          topic: 'Inibição do ADH pelo Álcool',
          question: 'Explique fisiologicamente por que o consumo de bebidas alcoólicas aumenta a frequência urinária e provoca sede no dia seguinte.',
          referenceAnswer: 'O álcool inibe a secreção do hormônio antidiurético (ADH) pela hipófise. Sem ADH, os rins reabsorvem menos água, eliminando grande volume de urina diluída e levando à desidratação.',
          expectedKeywords: ['adh', 'inibe', 'reabsorvem menos', 'água'],
          explanation: 'Menos ADH nos túbulos renais = maior eliminação de água na urina.'
        }
      }
    ]
  },

  // ===================== DESENVOLVIMENTO DE SISTEMAS =====================
  {
    id: 'cur_ds_estruturas_apis',
    subject: 'Desenvolvimento de Sistemas',
    topicTitle: 'Estruturas de Dados, HTTP e APIs REST',
    aliases: ['estruturas de dados', 'pilha', 'fila', 'lifo', 'fifo', 'apis rest', 'http', 'api', 'json', 'desenvolvimento de sistemas', 'algoritmos', 'programacao'],
    description: 'Pilhas (LIFO), Filas (FIFO), métodos HTTP, status REST e segurança de APIs no backend.',
    lessons: [
      {
        stageTitle: 'Pilhas (LIFO) vs Filas (FIFO)',
        description: 'Comportamento lógico e aplicações reais em sistemas.',
        xpReward: 50,
        flashcard: {
          topic: 'LIFO vs FIFO',
          question: 'Qual a diferença entre Pilha (LIFO) e Fila (FIFO) na programação?',
          answer: 'Pilha (LIFO - Last In, First Out): o último elemento inserido é o primeiro a sair (ex: botão Desfazer Ctrl+Z e pilha de chamadas). Fila (FIFO - First In, First Out): o primeiro a entrar é o primeiro a sair (ex: fila de impressão).',
          explanation: 'Escolher a estrutura correta reduz a complexidade e evita erros de ordem no algoritmo.',
          keyTakeaway: 'Pilha = LIFO (topo) | Fila = FIFO (início/fim)'
        },
        multipleChoice: {
          topic: 'Métodos HTTP em APIs REST',
          question: 'Em uma API RESTful bem projetada, qual método HTTP e código de status indicam a criação bem-sucedida de um novo registro?',
          options: [
            'GET e 200 OK',
            'POST e 201 Created',
            'PUT e 404 Not Found',
            'DELETE e 500 Internal Server Error'
          ],
          fifthOption: 'PATCH e 302 Found',
          correctIndex: 1,
          explanation: 'POST envia dados para criar um novo recurso e o código 201 Created confirma sua criação.'
        },
        match: {
          topic: 'Conceitos Web e Estruturas',
          instruction: 'Associe cada termo técnico à sua definição correta:',
          pairs: [
            { left: 'JSON', right: 'Formato leve em texto para troca de dados estruturados' },
            { left: 'Status HTTP 401', right: 'Requisição sem credenciais de autenticação válidas' },
            { left: 'localStorage', right: 'Armazenamento local persistente por chave-valor no navegador' },
            { left: 'Complexidade O(1)', right: 'Acesso direto em tempo constante (ex: índice de array/hash)' }
          ],
          explanation: 'Códigos 2xx indicam sucesso, 4xx erro do cliente e 5xx erro interno do servidor.'
        },
        discursive: {
          topic: 'Segurança de Chaves de API',
          question: 'Por que chaves privadas (como GEMINI_API_KEY) nunca devem ficar expostas no código frontend do navegador?',
          referenceAnswer: 'Porque qualquer usuário pode abrir as ferramentas do desenvolvedor (DevTools/Rede) e copiar a chave diretamente do código JavaScript ou das requisições. Segredos devem residir no servidor (process.env) atrás de rotas de backend.',
          expectedKeywords: ['inspecionar', 'navegador', 'servidor', 'process.env'],
          explanation: 'Rotas proxy no backend (/api/*) mantêm as chaves secretas protegidas.'
        }
      },
      {
        stageTitle: 'Versionamento Git & Arquitetura Cliente-Servidor',
        description: 'Fluxo de trabalho com commits, branches e separação de responsabilidades.',
        xpReward: 65,
        flashcard: {
          topic: 'CORS e Proxy no Backend',
          question: 'Para que serve o padrão cliente-servidor com rotas /api/* em aplicações React + Express?',
          answer: 'O navegador (React) envia requisições leves ao backend Express, que valida entradas, protege credenciais secretas em process.env e interage com bancos de dados ou serviços externos com segurança.',
          explanation: 'Nunca confie apenas em validações do frontend; valide também no servidor.',
          keyTakeaway: 'Frontend exibe/valida UX | Backend protege dados e segredos'
        },
        multipleChoice: {
          topic: 'Códigos de Status HTTP',
          question: 'Um usuário enviou um formulário com um campo obrigatório faltando e a API rejeitou corretamente os dados. Qual status HTTP é mais apropriado?',
          options: [
            '200 OK',
            '301 Moved Permanently',
            '400 Bad Request',
            '503 Service Unavailable'
          ],
          fifthOption: '204 No Content',
          correctIndex: 2,
          explanation: '400 Bad Request indica que a requisição enviada pelo cliente possui formato ou parâmetros inválidos.'
        },
        match: {
          topic: 'Fluxo HTTP e Estado',
          instruction: 'Associe cada método ou camada à sua função:',
          pairs: [
            { left: 'GET', right: 'Leitura de recursos sem alterar estado no servidor' },
            { left: 'PUT / PATCH', right: 'Atualização total ou parcial de um recurso existente' },
            { left: 'DELETE', right: 'Remoção do recurso especificado pela rota' },
            { left: 'Variáveis de ambiente (.env)', right: 'Configurações e segredos fora do código-fonte versionado' }
          ],
          explanation: 'Nunca suba arquivos .env reais com senhas para repositórios públicos.'
        },
        discursive: {
          topic: 'Validação no Backend',
          question: 'Se o formulário React já possui o atributo "required" no HTML, por que o servidor Express ainda precisa validar os dados recebidos?',
          referenceAnswer: 'Porque qualquer pessoa pode contornar o navegador enviando requisições diretas via curl, Postman ou scripts maliciosos; por isso, a validação autoritativa deve ocorrer sempre no servidor.',
          expectedKeywords: ['contornar', 'requisições diretas', 'servidor', 'segurança'],
          explanation: 'Validação no frontend melhora a experiência; validação no backend garante integridade e segurança.'
        }
      },
      {
        stageTitle: 'Segurança Web: XSS, CSRF & Autenticação',
        description: 'Prevenção de injeção de scripts, sanitização e hashes de senha.',
        xpReward: 80,
        flashcard: {
          topic: 'Prevenção contra XSS (Cross-Site Scripting)',
          question: 'Como o React protege naturalmente contra ataques XSS e qual prática perigosa quebra essa proteção?',
          answer: 'O React escapa automaticamente strings renderizadas dentro de JSX ({texto}). Usar dangerouslySetInnerHTML com HTML não sanitizado vindo do usuário abre brecha para execução de scripts maliciosos (XSS).',
          explanation: 'Sempre valide também URLs de links para evitar protocolos como javascript:...',
          keyTakeaway: 'Use bindings JSX seguros; evite dangerouslySetInnerHTML bruto'
        },
        multipleChoice: {
          topic: 'Armazenamento Seguro de Senhas',
          question: 'Como um sistema web deve armazenar senhas de usuários no banco de dados?',
          options: [
            'Em texto puro para facilitar recuperação',
            'Codificadas em Base64 simples',
            'Com hash criptográfico forte e salt aleatório (ex: bcrypt ou Argon2)',
            'Concatenadas ao e-mail em minúsculas'
          ],
          fifthOption: 'Comprimidas em formato ZIP protegido por cifra de César',
          correctIndex: 2,
          explanation: 'Hashes unidirecionais com salt (bcrypt/Argon2) impedem a recuperação da senha original mesmo em caso de vazamento.'
        },
        match: {
          topic: 'Boas Práticas de Segurança',
          instruction: 'Associe cada vulnerabilidade ou defesa ao seu mecanismo:',
          pairs: [
            { left: 'XSS (Cross-Site Scripting)', right: 'Injeção de JavaScript malicioso na página de outro usuário' },
            { left: 'SQL Injection', right: 'Prevenido com consultas parametrizadas (Prepared Statements)' },
            { left: 'HTTPS / TLS', right: 'Criptografa o tráfego de rede entre cliente e servidor' },
            { left: 'Princípio do menor privilégio', right: 'Conceder apenas as permissões estritamente necessárias' }
          ],
          explanation: 'Segurança é construída em camadas desde a entrada do usuário até o armazenamento.'
        },
        discursive: {
          topic: 'Hash vs Criptografia Reversível',
          question: 'Qual a diferença entre criptografia simétrica/assimétrica e uma função de Hash para guardar senhas?',
          referenceAnswer: 'A criptografia é reversível: usando a chave correta, recupera-se o dado original. Já o hash é uma função unidirecional (mão única) que gera uma impressão fixa impossível de reverter para a senha original.',
          expectedKeywords: ['reversível', 'unidirecional', 'chave', 'não reverte'],
          explanation: 'No login, o sistema aplica o mesmo hash à senha digitada e compara os dois hashes.'
        }
      }
    ]
  },
  {
    id: 'cur_ds_sql_banco_dados',
    subject: 'Desenvolvimento de Sistemas',
    topicTitle: 'Banco de Dados Relacional, SQL e Normalização',
    aliases: ['sql', 'banco de dados', 'modelagem relacional', 'chave primaria', 'chave estrangeira', 'join', 'inner join', 'sql injection', 'normalizacao', 'select'],
    description: 'Modelagem ER, chaves primárias/estrangeiras, cláusulas SELECT/WHERE/HAVING, JOINs e proteção contra SQL Injection.',
    lessons: [
      {
        stageTitle: 'Modelagem Relacional & Chaves',
        description: 'PK, FK, cardinalidade 1:N / N:N e eliminação de redundância.',
        xpReward: 50,
        flashcard: {
          topic: 'Chave Primária (PK) vs Estrangeira (FK)',
          question: 'Qual a função da Chave Primária (PK) e da Chave Estrangeira (FK) em tabelas SQL?',
          answer: 'PK identifica unicamente cada registro dentro da própria tabela (não pode repetir nem ser nula). FK referencia a PK de outra tabela garantindo integridade referencial entre entidades relacionadas.',
          explanation: 'Relacionamentos Muitos-para-Muitos (N:N) exigem a criação de uma tabela associativa intermediária.',
          keyTakeaway: 'PK = identidade única | FK = vínculo seguro entre tabelas'
        },
        multipleChoice: {
          topic: 'Prevenção contra SQL Injection',
          question: 'Qual prática protege efetivamente uma consulta SQL contra ataques de SQL Injection?',
          options: [
            'Concatenar variáveis com template strings após chamar trim()',
            'Utilizar consultas parametrizadas (Prepared Statements / placeholders)',
            'Escrever todos os comandos SQL em maiúsculas',
            'Ocultar os nomes das colunas no código HTML'
          ],
          fifthOption: 'Substituir as chaves primárias numéricas por nomes completos de usuários',
          correctIndex: 1,
          explanation: 'Prepared Statements tratam o parâmetro estritamente como dado literal, jamais como comando SQL executável.'
        },
        match: {
          topic: 'Comandos SQL Fundamentais',
          instruction: 'Associe cada cláusula SQL à sua finalidade:',
          pairs: [
            { left: 'INNER JOIN', right: 'Retorna apenas registros com correspondência nas duas tabelas' },
            { left: 'WHERE', right: 'Filtra linhas individuais antes de qualquer agrupamento' },
            { left: 'HAVING', right: 'Filtra grupos agregados após o GROUP BY (ex: COUNT > 2)' },
            { left: 'ORDER BY ... DESC', right: 'Ordena o resultado do maior para o menor' }
          ],
          explanation: 'Funções como SUM, AVG e COUNT não podem aparecer no WHERE, apenas no HAVING.'
        },
        discursive: {
          topic: 'Benefício da Normalização',
          question: 'Por que devemos separar tabelas de Alunos e Notas ligadas por chave estrangeira em vez de repetir nome e e-mail do aluno em cada nota?',
          referenceAnswer: 'Para evitar redundância de dados e anomalias de atualização ou exclusão, mantendo integridade referencial: se o e-mail do aluno mudar, altera-se apenas um registro na tabela Alunos.',
          expectedKeywords: ['redundância', 'integridade', 'anomalias', 'único registro'],
          explanation: 'Normalizar dados evita inconsistências graves conforme o sistema cresce.'
        }
      },
      {
        stageTitle: 'Consultas Agregadas & JOINs',
        description: 'Uso de LEFT JOIN, GROUP BY, COUNT e filtros compostos.',
        xpReward: 65,
        flashcard: {
          topic: 'INNER JOIN vs LEFT JOIN',
          question: 'Qual a diferença prática entre INNER JOIN e LEFT JOIN em uma consulta entre Clientes e Pedidos?',
          answer: 'INNER JOIN retorna somente clientes que possuem pelo menos um pedido. LEFT JOIN retorna TODOS os clientes da tabela da esquerda, mesmo os que nunca fizeram pedidos (preenchendo campos do pedido como NULL).',
          explanation: 'Use LEFT JOIN sempre que precisar identificar registros sem correspondência (ex: clientes sem compras).',
          keyTakeaway: 'INNER = interseção | LEFT = todos da esquerda + matches'
        },
        multipleChoice: {
          topic: 'Filtragem com GROUP BY',
          question: 'Qual consulta lista apenas cursos que possuem mais de 30 alunos matriculados?',
          options: [
            'SELECT curso, COUNT(*) FROM alunos WHERE COUNT(*) > 30 GROUP BY curso',
            'SELECT curso, COUNT(*) FROM alunos GROUP BY curso HAVING COUNT(*) > 30',
            'SELECT curso FROM alunos ORDER BY COUNT(*) > 30',
            'SELECT DISTINCT curso FROM alunos LIMIT 30'
          ],
          fifthOption: 'SELECT curso FROM alunos HAVING COUNT(*) > 30',
          correctIndex: 1,
          explanation: 'Condições sobre funções agregadas (COUNT(*)) devem vir na cláusula HAVING após GROUP BY.'
        },
        match: {
          topic: 'Subconjuntos SQL (DDL vs DML vs DQL)',
          instruction: 'Associe cada comando SQL à sua categoria:',
          pairs: [
            { left: 'SELECT (DQL)', right: 'Consulta e leitura de dados sem modificá-los' },
            { left: 'INSERT / UPDATE / DELETE (DML)', right: 'Inserção, alteração e remoção de registros' },
            { left: 'CREATE TABLE / ALTER (DDL)', right: 'Definição e alteração da estrutura do esquema' },
            { left: 'INDEX', right: 'Estrutura auxiliar que acelera buscas em colunas frequentes' }
          ],
          explanation: 'Nunca execute UPDATE ou DELETE sem cláusula WHERE filtrando os registros corretos!'
        },
        discursive: {
          topic: 'Transações ACID',
          question: 'Em uma transferência bancária (debitar conta A e creditar conta B), por que essas duas operações devem ficar dentro de uma única transação SQL?',
          referenceAnswer: 'Para garantir atomicidade (tudo ou nada): se houver falha após debitar A e antes de creditar B, a transação sofre rollback automático desfazendo tudo e evitando perda de dinheiro.',
          expectedKeywords: ['atomicidade', 'tudo ou nada', 'rollback', 'falha'],
          explanation: 'Transações mantêm o banco consistente mesmo diante de quedas ou erros parciais.'
        }
      },
      {
        stageTitle: 'Índices, Paginação & Boas Práticas',
        description: 'Performance de queries com LIMIT/OFFSET e integridade.',
        xpReward: 80,
        flashcard: {
          topic: 'Uso de Índices em Consultas',
          question: 'Como um Índice (INDEX) melhora a leitura no banco de dados e qual o seu custo?',
          answer: 'O índice cria uma estrutura ordenada (geralmente árvore B) permitindo localizar registros sem varrer a tabela inteira (Full Table Scan). O custo é ocupar espaço extra e tornar INSERT/UPDATE ligeiramente mais lentos.',
          explanation: 'Crie índices principalmente em chaves estrangeiras e colunas usadas com frequência no WHERE.',
          keyTakeaway: 'Índice acelera SELECT | Custa espaço e escrita'
        },
        multipleChoice: {
          topic: 'Paginação de Resultados',
          question: 'Para exibir os resultados 11 a 20 de uma lista ordenada no PostgreSQL, qual combinação de cláusulas é usada?',
          options: [
            'TOP 10 START 10',
            'LIMIT 10 OFFSET 10',
            'COUNT 10 SKIP 20',
            'RANGE 11 TO 20'
          ],
          fifthOption: 'GROUP BY 10 START 11',
          correctIndex: 1,
          explanation: 'LIMIT 10 retorna 10 linhas após pular as primeiras 10 definidas por OFFSET 10.'
        },
        match: {
          topic: 'Restrições de Integridade',
          instruction: 'Associe cada constraint SQL ao seu efeito:',
          pairs: [
            { left: 'NOT NULL', right: 'Impede que a coluna fique sem valor preenchido' },
            { left: 'UNIQUE', right: 'Proíbe valores duplicados na coluna (ex: CPF ou e-mail)' },
            { left: 'ON DELETE CASCADE', right: 'Remove automaticamente registros filhos se o pai for apagado' },
            { left: 'DEFAULT', right: 'Define valor automático caso nenhum seja informado no INSERT' }
          ],
          explanation: 'Restrições no próprio banco garantem consistência independentemente da aplicação cliente.'
        },
        discursive: {
          topic: 'Perigo de SELECT *',
          question: 'Por que em aplicações de produção recomenda-se listar explicitamente as colunas desejadas em vez de usar sempre SELECT *?',
          referenceAnswer: 'Porque selecionar apenas as colunas necessárias reduz o tráfego de rede, economiza memória e evita retornar dados sensíveis desnecessários (como hashes de senha) ao cliente.',
          expectedKeywords: ['tráfego', 'memória', 'dados sensíveis', 'necessárias'],
          explanation: 'Consultas enxutas aumentam desempenho e segurança da API.'
        }
      }
    ]
  },
  {
    id: 'cur_mat_estatistica_matrizes',
    subject: 'Matemática',
    topicTitle: 'Estatística Descritiva (Média, Moda, Mediana) e Matrizes',
    aliases: ['estatistica', 'estatistica descritiva', 'media', 'moda', 'mediana', 'desvio padrao', 'variancia', 'matrizes', 'determinante', 'determinantes'],
    description: 'Medidas de tendência central, dispersão (variância/desvio padrão) e operações com matrizes.',
    lessons: [
      {
        stageTitle: 'Média, Moda & Mediana',
        description: 'Cálculo e interpretação das medidas de tendência central em gráficos e tabelas.',
        xpReward: 50,
        flashcard: {
          topic: 'Tendência Central',
          question: 'Como calcular e diferenciar Média Aritmética, Moda e Mediana em um conjunto de dados?',
          answer: 'Média: soma de todos os valores dividida pela quantidade. Moda: valor que mais se repete. Mediana: valor central após ordenar os dados (com quantidade par, faz-se a média dos dois termos centrais).',
          explanation: 'A mediana é menos sensível a valores extremos (outliers) do que a média aritmética.',
          keyTakeaway: 'Média = soma/n | Moda = mais frequente | Mediana = centro ordenado'
        },
        multipleChoice: {
          topic: 'Cálculo da Mediana',
          question: 'As notas de cinco estudantes em um simulado foram: 8, 5, 9, 5 e 10. Qual é a mediana e a moda desse conjunto, respectivamente?',
          options: [
            '5 e 8',
            '8 e 5',
            '7,4 e 5',
            '9 e 5'
          ],
          fifthOption: '5 e 9',
          correctIndex: 1,
          explanation: 'Ordenando: 5, 5, 8, 9, 10. O termo central (mediana) é 8 e o valor mais frequente (moda) é 5.'
        },
        match: {
          topic: 'Medidas Estatísticas',
          instruction: 'Associe cada medida estatística ao seu significado:',
          pairs: [
            { left: 'Média Ponderada', right: 'Multiplica cada valor pelo seu peso e divide pela soma dos pesos' },
            { left: 'Mediana', right: 'Elemento central da amostra previamente ordenada' },
            { left: 'Moda (amodal/bimodal)', right: 'Valor de maior frequência absoluta no conjunto' },
            { left: 'Amplitude Total', right: 'Diferença entre o maior e o menor valor observado' }
          ],
          explanation: 'No ENEM, quase sempre é necessário ordenar os dados antes de marcar a mediana.'
        },
        discursive: {
          topic: 'Influência de Outliers',
          question: 'Em uma empresa onde nove funcionários ganham R$ 2.000 e o diretor ganha R$ 50.000, qual medida representa melhor o salário típico: média ou mediana? Justifique.',
          referenceAnswer: 'A mediana (R$ 2.000), pois a média aritmética (R$ 6.800) é fortemente distorcida pelo valor extremo muito alto do diretor, enquanto a mediana não sofre distorção por outliers.',
          expectedKeywords: ['mediana', 'distorcida', 'extremo', 'média'],
          explanation: 'Salários e rendas desiguais são melhor analisados pela mediana.'
        }
      },
      {
        stageTitle: 'Medidas de Dispersão: Variância & Desvio Padrão',
        description: 'Avaliação da regularidade de dados além da média.',
        xpReward: 65,
        flashcard: {
          topic: 'Desvio Padrão e Regularidade',
          question: 'O que significa dizer que a Turma A tem o mesmo rendimento médio da Turma B, porém menor Desvio Padrão?',
          answer: 'Significa que as notas da Turma A são mais regulares/homogêneas (mais próximas da média), enquanto a Turma B apresenta maior dispersão entre notas muito altas e muito baixas.',
          explanation: 'O desvio padrão é a raiz quadrada da variância (média dos quadrados dos desvios em relação à média).',
          keyTakeaway: 'Menor desvio padrão = maior regularidade / homogeneidade'
        },
        multipleChoice: {
          topic: 'Escolha por Regularidade',
          question: 'Dois atletas têm média exata de 10 pontos por jogo. O atleta X teve pontuações (10, 10, 10) e o atleta Y teve (2, 10, 18). Qual possui menor desvio padrão?',
          options: [
            'Atleta Y, pois atingiu 18 pontos em um jogo',
            'Atleta X, cujo desvio padrão é zero por ser totalmente regular',
            'Ambos possuem o mesmo desvio padrão por terem média 10',
            'Atleta Y, porque sua soma total foi maior'
          ],
          fifthOption: 'Não é possível comparar sem saber a mediana',
          correctIndex: 1,
          explanation: 'Todos os desvios de X em relação à média 10 são nulos (10 - 10 = 0), resultando em desvio padrão 0.'
        },
        match: {
          topic: 'Cálculo de Dispersão',
          instruction: 'Associe cada conceito ao passo do cálculo de dispersão:',
          pairs: [
            { left: 'Desvio simples (xi - x̄)', right: 'Diferença entre cada dado e a média aritmética' },
            { left: 'Variância (σ²)', right: 'Média dos quadrados dos desvios em relação à média' },
            { left: 'Desvio padrão (σ)', right: 'Raiz quadrada da variância na mesma unidade dos dados' },
            { left: 'Desvio padrão nulo', right: 'Todos os elementos do conjunto são numericamente iguais' }
          ],
          explanation: 'Elevar os desvios ao quadrado evita que desvios positivos e negativos se anulem.'
        },
        discursive: {
          topic: 'Relação Variância e Desvio',
          question: 'Se a variância das alturas medidas em metros de um grupo for igual a 0,04 m², qual será o desvio padrão correspondente?',
          referenceAnswer: 'O desvio padrão é a raiz quadrada da variância: √0,04 = 0,2 metros (ou 20 centímetros).',
          expectedKeywords: ['raiz quadrada', '0,2', 'variância'],
          explanation: 'Tirar a raiz quadrada traz a grandeza de volta de m² para metros.'
        }
      },
      {
        stageTitle: 'Matrizes & Determinantes',
        description: 'Representação tabular, produto de matrizes e determinante 2×2.',
        xpReward: 80,
        flashcard: {
          topic: 'Multiplicação e Determinante 2×2',
          question: 'Quando é possível multiplicar duas matrizes A(m×n) e B(p×q) e como calcular o determinante de uma matriz 2×2?',
          answer: 'O produto A·B só existe quando o número de colunas de A iguala o de linhas de B (n = p), resultando em matriz m×q. Em uma matriz 2×2 [[a, b], [c, d]], det = a·d - b·c.',
          explanation: 'A multiplicação de matrizes em geral NÃO é comutativa (A·B ≠ B·A).',
          keyTakeaway: 'A(m×n)·B(n×q) → C(m×q) | det 2×2 = ad - bc'
        },
        multipleChoice: {
          topic: 'Cálculo de Determinante 2×2',
          question: 'Dada a matriz A = [[4, 3], [2, 5]], qual é o valor do seu determinante?',
          options: [
            '26',
            '14',
            '-14',
            '10'
          ],
          fifthOption: '20',
          correctIndex: 1,
          explanation: 'det(A) = (4 × 5) - (3 × 2) = 20 - 6 = 14.'
        },
        match: {
          topic: 'Tipos de Matrizes',
          instruction: 'Associe cada matriz à sua definição:',
          pairs: [
            { left: 'Matriz Identidade (In)', right: 'Matriz quadrada com 1 na diagonal principal e 0 no restante' },
            { left: 'Matriz Transposta (Aᵀ)', right: 'Troca ordenadamente as linhas pelas colunas da matriz original' },
            { left: 'Matriz Nula', right: 'Todos os elementos aij são iguais a zero' },
            { left: 'Matriz Simétrica', right: 'Matriz quadrada igual à sua própria transposta (A = Aᵀ)' }
          ],
          explanation: 'A matriz identidade atua como elemento neutro na multiplicação matricial.'
        },
        discursive: {
          topic: 'Condição de Existência do Produto',
          question: 'Uma matriz M é de ordem 3×2 e uma matriz N é de ordem 2×4. Existe o produto M·N? E o produto N·M? Explique.',
          referenceAnswer: 'O produto M·N existe (pois colunas de M = 2 = linhas de N), gerando matriz 3×4. Já N·M não existe porque o número de colunas de N (4) é diferente do número de linhas de M (3).',
          expectedKeywords: ['colunas', 'linhas', '3x4', 'não existe'],
          explanation: 'Verifique sempre os índices internos antes de multiplicar matrizes.'
        }
      }
    ]
  },
  {
    id: 'cur_qui_inorganica_equilibrio',
    subject: 'Química',
    topicTitle: 'Funções Inorgânicas (pH), Termoquímica e Equilíbrio Químico',
    aliases: ['quimica inorganica', 'funcoes inorganicas', 'acidos e bases', 'ph', 'termoquimica', 'lei de hess', 'entalpia', 'equilibrio quimico', 'le chatelier', 'cinetica quimica'],
    description: 'Classificação de ácidos/bases/sais, escala de pH, entalpia/Lei de Hess e deslocamento de equilíbrio.',
    lessons: [
      {
        stageTitle: 'Ácidos, Bases, Sais & Escala de pH',
        description: 'Teoria de Arrhenius, neutralização e pH/pOH.',
        xpReward: 50,
        flashcard: {
          topic: 'Arrhenius e Escala de pH',
          question: 'Como diferenciar ácidos e bases segundo Arrhenius e como funciona a escala de pH a 25 °C?',
          answer: 'Ácidos liberam H⁺ (H₃O⁺) em água (pH < 7); bases liberam OH⁻ (pH > 7); pH = 7 é neutro. Como a escala é logarítmica, cada 1 unidade menor no pH torna o meio 10 vezes mais ácido.',
          explanation: 'A reação entre ácido e base produz sal e água (reação de neutralização).',
          keyTakeaway: 'pH < 7 ácido | pH = 7 neutro | pH > 7 básico (escala log ×10)'
        },
        multipleChoice: {
          topic: 'Escala Logarítmica do pH',
          question: 'Comparando o suco de limão (pH = 2) com o suco de tomate (pH = 4) a 25 °C, quantas vezes a concentração de íons H⁺ no limão é maior que no tomate?',
          options: [
            '2 vezes maior',
            '100 vezes maior',
            '20 vezes maior',
            '10 vezes maior'
          ],
          fifthOption: '1.000 vezes maior',
          correctIndex: 1,
          explanation: 'Cada unidade de redução no pH multiplica [H⁺] por 10. De pH 4 para pH 2 são 2 unidades: 10² = 100 vezes.'
        },
        match: {
          topic: 'Funções Inorgânicas',
          instruction: 'Associe cada função inorgânica à sua característica ou exemplo:',
          pairs: [
            { left: 'Ácido (ex: HCl, H₂SO₄)', right: 'Ioniza em solução aquosa liberando cátion H⁺' },
            { left: 'Base ou Hidróxido (ex: NaOH)', right: 'Dissocia em solução aquosa liberando ânion OH⁻' },
            { left: 'Óxido básico (ex: CaO)', right: 'Composto binário oxigenado que reage com água gerando base' },
            { left: 'Sal (ex: NaCl)', right: 'Produto iônico da reação de neutralização entre ácido e base' }
          ],
          explanation: 'A cal virgem (CaO) é muito usada na agricultura para corrigir a acidez excessiva do solo.'
        },
        discursive: {
          topic: 'Combate à Azia Estomacal',
          question: 'Por que o leite de magnésia — suspensão de Mg(OH)₂ — alivia rapidamente a azia causada por excesso de HCl no estômago?',
          referenceAnswer: 'Porque o hidróxido de magnésio é uma base fraca que reage com o excesso de ácido clorídrico (HCl) do suco gástrico por neutralização, formando sal (MgCl₂) e água e elevando suavemente o pH.',
          expectedKeywords: ['base', 'neutralização', 'sal', 'água'],
          explanation: 'Trata-se de uma aplicação clássica de neutralização ácido-base no cotidiano.'
        }
      },
      {
        stageTitle: 'Termoquímica, Entalpia & Lei de Hess',
        description: 'Processos exotérmicos vs endotérmicos, ΔH e catalisadores.',
        xpReward: 65,
        flashcard: {
          topic: 'Exotérmica vs Endotérmica e Catalisador',
          question: 'Qual é o sinal de ΔH em reações exotérmicas e endotérmicas e o que faz um catalisador?',
          answer: 'Exotérmica libera calor (ΔH < 0, H_produtos < H_reagentes). Endotérmica absorve calor (ΔH > 0). Um catalisador acelera a reação criando um caminho alternativo com MENOR energia de ativação, sem alterar o ΔH.',
          explanation: 'Pela Lei de Hess, a variação de entalpia ΔH depende apenas dos estados inicial e final, podendo somar equações intermediárias.',
          keyTakeaway: 'Exotérmica ΔH < 0 | Endotérmica ΔH > 0 | Catalisador baixa Ea (não muda ΔH)'
        },
        multipleChoice: {
          topic: 'Ação dos Catalisadores',
          question: 'Ao adicionar um catalisador adequado a uma reação química reversível, o que ocorre?',
          options: [
            'A variação de entalpia (ΔH) torna-se mais negativa',
            'A energia de ativação diminui, aumentando a velocidade sem alterar o ΔH',
            'O rendimento final de produtos dobra permanentemente',
            'Apenas a reação direta é acelerada, bloqueando a inversa'
          ],
          fifthOption: 'O catalisador é totalmente consumido ao final como reagente limitante',
          correctIndex: 1,
          explanation: 'O catalisador reduz a barreira da energia de ativação (Ea) tanto da reação direta quanto da inversa e é regenerado no fim.'
        },
        match: {
          topic: 'Termoquímica e Cinética',
          instruction: 'Associe cada grandeza ao seu papel energético:',
          pairs: [
            { left: 'Reação Exotérmica (ΔH < 0)', right: 'Libera energia térmica aquecendo a vizinhança (ex: combustão)' },
            { left: 'Reação Endotérmica (ΔH > 0)', right: 'Absorve calor do ambiente (ex: fotossíntese)' },
            { left: 'Energia de Ativação (Ea)', right: 'Barreira energética mínima para que colisões formem produtos' },
            { left: 'Lei de Hess', right: 'Permite somar ΔH de etapas intermediárias para achar ΔH global' }
          ],
          explanation: 'Maior superfície de contato, maior temperatura e maior concentração também aceleram as reações químicas.'
        },
        discursive: {
          topic: 'Inversão de Equações na Lei de Hess',
          question: 'Ao aplicar a Lei de Hess, quais ajustes devem ser feitos no ΔH de uma equação intermediária se precisarmos invertê-la e multiplicá-la por 2?',
          referenceAnswer: 'Ao inverter uma equação química, o sinal do ΔH deve ser invertido; ao multiplicar os coeficientes estequiométricos por 2, o valor do ΔH também deve ser multiplicado por 2.',
          expectedKeywords: ['inverter', 'sinal', 'multiplicar', '2'],
          explanation: 'A entalpia é propriedade extensiva dependente da quantidade de matéria e do sentido da reação.'
        }
      },
      {
        stageTitle: 'Equilíbrio Químico & Princípio de Le Chatelier',
        description: 'Velocidades iguais, Kc e deslocamento por pressão, temperatura e concentração.',
        xpReward: 80,
        flashcard: {
          topic: 'Princípio de Le Chatelier',
          question: 'Quando um sistema atinge o equilíbrio químico e como ele responde a uma perturbação externa (Le Chatelier)?',
          answer: 'O equilíbrio ocorre quando as velocidades das reações direta e inversa tornam-se IGUAIS (concentrações constantes). Pelo Princípio de Le Chatelier, se o sistema for perturbado, ele se desloca no sentido que minimiza a perturbação.',
          explanation: 'Aumento de pressão desloca para o lado de MENOR volume gasoso (menor nº de mols de gás); aumento de temperatura favorece o sentido ENDOTÉRMICO.',
          keyTakeaway: 'Equilíbrio: v_dir = v_inv | ↑P → menor volume gasoso | ↑T → sentido endotérmico'
        },
        multipleChoice: {
          topic: 'Síntese da Amônia (Haber-Bosch)',
          question: 'Na reação N₂(g) + 3 H₂(g) ⇌ 2 NH₃(g) (ΔH < 0), qual combinação favorece maior deslocamento para a formação de amônia (NH₃)?',
          options: [
            'Diminuir a pressão e remover nitrogênio (N₂)',
            'Aumentar a pressão (menor nº de mols gasosos) e reduzir a temperatura (favorecendo sentido exotérmico)',
            'Adicionar um gás nobre inerte mantendo o volume constante',
            'Retirar o gás hidrogênio (H₂) do reator'
          ],
          fifthOption: 'Elevar fortemente a temperatura sem alterar a pressão nem a concentração',
          correctIndex: 1,
          explanation: 'Nos reagentes há 4 mols gasosos e nos produtos apenas 2 mols: maior pressão favorece os produtos. Como ΔH < 0, resfriar favorece o lado exotérmico.'
        },
        match: {
          topic: 'Deslocamento de Equilíbrio',
          instruction: 'Associe cada perturbação à resposta prevista por Le Chatelier:',
          pairs: [
            { left: 'Adicionar mais reagente', right: 'Desloca para os produtos para consumir o excesso adicionado' },
            { left: 'Aumentar a pressão em gases', right: 'Desloca para o lado com menor número de mols gasosos' },
            { left: 'Aumentar a temperatura', right: 'Desloca no sentido endotérmico (absorvedor de calor)' },
            { left: 'Adicionar catalisador', right: 'Atinge o equilíbrio mais rápido, mas NÃO desloca o equilíbrio' }
          ],
          explanation: 'Somente a temperatura altera o valor numérico da constante de equilíbrio Kc.'
        },
        discursive: {
          topic: 'Igualdade Dinâmica no Equilíbrio',
          question: 'Por que se diz que o equilíbrio químico é "dinâmico" e não estático?',
          referenceAnswer: 'Porque as reações direta e inversa continuam ocorrendo ininterruptamente no nível microscópico, porém com velocidades exatamente iguais, mantendo constantes as concentrações macroscópicas.',
          expectedKeywords: ['velocidades iguais', 'continuam', 'constantes', 'microscópico'],
          explanation: 'Equilíbrio não significa concentrações iguais de reagentes e produtos, mas concentrações constantes.'
        }
      }
    ]
  }
];
