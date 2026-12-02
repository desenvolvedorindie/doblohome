const fs = require('fs');

const filePath = 'src/components/modals/TechnicalDrawingModal.tsx';
let content = fs.readFileSync(filePath, 'utf8');

// Replace all remaining occurrences
content = content.replace(
  '// Aberta por padrão para destacar a parte corrediça',
  '// Aberta por padrão para destacar os trilhos de janela e bandeja deslizante'
);
content = content.replace(
  '// Cor de destaque para a parte corrediça (laranja mecânico)',
  '// Cor de destaque para os trilhos de janela e bandeja (laranja mecânico)'
);
content = content.replace(
  'COM A CORREDIÇA TELESCÓPICA E GAVETA INFERIOR DESTACADAS',
  'COM OS TRILHOS DE JANELA E BANDEJA INFERIOR DESTACADOS'
);
content = content.replace(
  '1.5 BANDEJA CORREDIÇA / GAVETA NÍVEL 1 (Apoiada entre as corrediças)',
  '1.5 BANDEJA SOLAR NÍVEL 1 (Apoiada sobre os trilhos de janela e roldanas)'
);
content = content.replace(
  '{/* Cota: Vão Útil da Gaveta Corrediça */}',
  '{/* Cota: Vão Útil da Bandeja Solar */}'
);
content = content.replace(
  '{/* Cota: Folga Lateral da Corrediça (19 mm) */}',
  '{/* Cota: Espaço do Trilho Guia de Janela (20 mm) */}'
);
content = content.replace(
  '2. PERSPECTIVA ISOMÉTRICA (3D) & DETALHE DA CORREDIÇA (Superior Direito)',
  '2. PERSPECTIVA ISOMÉTRICA (3D) & DETALHE DO TRILHO DE JANELA (Superior Direito)'
);
content = content.replace(
  'Mecanismo da Gaveta Nível 1 & Corrediças Telescópicas Heavy Duty',
  'Mecanismo da Bandeja Nível 1 & Trilhos de Janela de Correr'
);
content = content.replace(
  '{/* Trilhos Telescópicos Estendidos em 3 Estágios (Laranja Mecânico) */}',
  '{/* Trilhos de Janela Estendidos c/ Roldanas de Nylon (Laranja Mecânico) */}'
);
content = content.replace(
  '{/* Corrediça Esquerda Estendida */}',
  '{/* Trilho de Janela Esquerdo Estendido */}'
);
content = content.replace(
  '{/* Corrediça Direita Estendida */}',
  '{/* Trilho de Janela Direito Estendido */}'
);
content = content.replace(
  '{/* Cota Isométrica do Curso da Corrediça */}',
  '{/* Cota Isométrica do Curso do Trilho de Janela */}'
);
content = content.replace(
  '{/* Trilhos das Corrediças Telescópicas Destacados nas Laterais */}',
  '{/* Trilhos de Janela Destacados nas Laterais */}'
);
content = content.replace(
  'com trilhos telescópicos estendidos',
  'com trilhos de janela estendidos'
);
content = content.replace(
  '{/* Extensão Telescópica dos Trilhos (Braços estendidos) */}',
  '{/* Extensão dos Trilhos de Janela */}',
);
content = content.replace(
  'Linha fantasma projetando a abertura da corrediça',
  'Linha fantasma projetando a abertura da bandeja nos trilhos de janela'
);
content = content.replace(
  'COM O TRILHO DA CORREDIÇA E CURSO DE EXTRAÇÃO COTADOS',
  'COM O TRILHO DE JANELA E CURSO DE EXTRAÇÃO COTADOS'
);
content = content.replace(
  '{/* Linha 2: Especificação do Sistema de Corrediça */}',
  '{/* Linha 2: Especificação do Sistema de Trilhos de Janela */}'
);

fs.writeFileSync(filePath, content, 'utf8');

// Also update CanvasViewport.tsx
const cvPath = 'src/components/CanvasViewport.tsx';
let cvContent = fs.readFileSync(cvPath, 'utf8');
cvContent = cvContent.replace(
  'Mecanismo Corrediço',
  'Sistema de Trilhos de Janela de Correr'
);
fs.writeFileSync(cvPath, cvContent, 'utf8');

console.log('Todos os comentários e menções restantes limpos com sucesso!');
