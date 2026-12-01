/**
 * tests/visual-audit.js
 * Automated Visual and Textual Layout/Copy Audit for Zelo.AI Homepage
 */

const { spawn, exec } = require('child_process');
const net = require('net');
const fs = require('fs');
const path = require('path');
const { chromium } = require('@playwright/test');
const { allowLoopbackPort } = require('../scripts/test-network-guard.cjs');
const { createIsolatedTestEnvironment } = require('../scripts/test-environment.cjs');
const { createIsolatedAppCopy } = require('../scripts/isolated-app-copy.cjs');

const VALID_WORDS = new Set([
  'abaixo', 'absolute', 'acabei', 'accent', 'acelere', 'acessar', 'acordo', 'activetab', 'addeventlistener', 'admin',
  'agency', 'agencyhomepage', 'agenda', 'agendada', 'agendamento', 'agendamentos', 'agendar', 'agrade', 'agências', 'ai',
  'ajustes', 'alignitems', 'all', 'alta', 'animate', 'animated', 'animatedcounter', 'antes', 'anúncios', 'ao',
  'appearance', 'aprende', 'aprendizado', 'aprova', 'aprovadas', 'aprovado', 'architecture', 'aria', 'arquitetura', 'arrow',
  'arrowright', 'art', 'arte', 'artificial', 'as', 'aspect', 'assegurada', 'assistente', 'assumindo', 'asymmetric',
  'at', 'atende', 'atendimento', 'atsign', 'atua', 'auditoria', 'auto', 'automaticamente', 'automatizada', 'automatizados',
  'automatize', 'automação', 'automática', 'automáticos', 'autônoma', 'autônomo', 'avalia', 'avaliação', 'backdropfilter', 'background',
  'backgroundcolor', 'backgroundimage', 'backgroundsize', 'badge', 'banner', 'bar', 'base', 'baseados', 'based', 'bdf',
  'beleza', 'bem', 'bento', 'between', 'bezier', 'bg', 'black', 'block', 'blog', 'bloqueando',
  'blur', 'bold', 'border', 'borderbottom', 'bordercolor', 'borderradius', 'bordertop', 'bottom', 'boxshadow', 'br',
  'brl', 'btn', 'bull', 'buscar', 'button', 'básica', 'cabeleireiros', 'cada', 'cadastrar', 'cai', 'calculadora',
  'calculations', 'calculator', 'calendar', 'calendário', 'captação', 'capte', 'captions', 'card', 'cards', 'carreiras',
  'carrosséis', 'center', 'cf', 'chamadas', 'chats', 'chatssimulados', 'check', 'checkcircle', 'cheia', 'chevrondown', 'children',
  'circle', 'classname', 'client', 'cliente', 'clientes', 'clientx', 'clienty', 'clinica', 'clock', 'clínicas',
  'rolar', 'scrollpulse',
  'col', 'color', 'colors', 'cols', 'column', 'com', 'comercial', 'cometer', 'como', 'company',
  'comparativa', 'comparativo', 'compass', 'completos', 'components', 'compromissos', 'concorrente', 'conectado', 'confirmado', 'conselho',
  'consolida', 'const', 'construtivo', 'consulta', 'consultas', 'consultorias', 'consultórios', 'container', 'contato', 'contatos',
  'content', 'conteúdo', 'contratados', 'contratar', 'conversas', 'cookies', 'copies', 'correta', 'corte', 'cria',
  'criarem', 'criação', 'criações', 'crm', 'cta', 'ctas', 'cubic', 'cuida', 'cuidados', 'currency',
  'current', 'currentcolor', 'cursor', 'custom', 'custos', 'da', 'dados', 'dashboard', 'date', 'de',
  'decoration', 'decorative', 'default', 'deg', 'deixa', 'deixe', 'delay', 'demonstração', 'demoram', 'dentistas',
  'depois', 'descubra', 'desenvolvido', 'design', 'designers', 'desistir', 'detalhadas', 'dezenas', 'diagram', 'dias',
  'dicas', 'digital', 'digitando', 'digitação', 'dinheiro', 'direction', 'direitos', 'diretamente', 'direto', 'diretor',
  'direção', 'display', 'disponibilidade', 'disponíveis', 'div', 'do', 'documentação', 'domínio', 'dorme', 'duas',
  'durante', 'duration', 'dynamic', 'dê', 'dúvidas', 'economia', 'economiafinanceira', 'economizado', 'editado', 'ele',
  'element', 'elevados', 'em', 'emerald', 'empresa', 'encadeadas', 'encontrar', 'end', 'enquanto', 'ensinando',
  'entrar', 'enviando', 'erros', 'escala', 'escalar', 'escalável', 'escolas', 'escreve', 'escritórios', 'esqueça',
  'essenciais', 'esta', 'estar', 'esteticamente', 'estilo', 'está', 'estética', 'events', 'exclusiva', 'export',
  'extrabold', 'facial', 'faq', 'fazendo', 'fazer', 'fc', 'feature', 'fechar', 'feedback', 'feira',
  'ferramenta', 'fff', 'fica', 'ficar', 'fila', 'fill', 'filter', 'fim', 'flex', 'flexdirection',
  'flow', 'foi', 'font', 'fontfamily', 'fontsize', 'footer', 'forma', 'frentes', 'frequentes', 'from',
  'full', 'funciona', 'funcionário', 'function', 'funil', 'ganha', 'gap', 'gasta', 'gastando', 'gastar',
  'ge', 'gera', 'geração', 'getfullyear', 'github', 'glass', 'globe', 'glow', 'glowing', 'google',
  'gostaria', 'gradient', 'gray', 'green', 'grid', 'gridautorows', 'group', 'grow', 'handlemousemove', 'harness',
  'hash', 'header', 'headline', 'height', 'hero', 'hidden', 'históricas', 'homehero', 'hora', 'horas',
  'horassalvas', 'horário', 'horários', 'hover', 'href', 'htmldivelement', 'ia', 'id', 'ideais', 'if',
  'image', 'imageicon', 'imediata', 'impacto', 'import', 'indicator', 'indigo', 'inicia', 'iniciar', 'inline',
  'innerheight', 'innerwidth', 'input', 'inquilino', 'inset', 'instagram', 'instantânea', 'instantâneas', 'integrada', 'integrado',
  'integrando', 'inteligente', 'inteligência', 'interactive', 'interessados', 'interesse', 'inverno', 'items', 'jeito', 'justify',
  'label', 'lado', 'landing', 'large', 'layout', 'lead', 'leading', 'leads', 'leadscount', 'left',
  'legal', 'legendas', 'lembretes', 'lentas', 'lento', 'lg', 'lgpd', 'li', 'line', 'linear',
  'link', 'linkedin', 'links', 'livre', 'login', 'logo', 'loop', 'loops', 'lt', 'lucide',
  'mais', 'mantenha', 'manter', 'manuais', 'manual', 'marca', 'marcando', 'marketing', 'massagem', 'math',
  'max', 'mb', 'md', 'medium', 'melhor', 'melhoria', 'menos', 'mensagens', 'mensais', 'mentorias',
  'mesh', 'meshref', 'messagesquare', 'metrics', 'min', 'minheight', 'minmax', 'minutos', 'minwidth', 'mouse',
  'mouseevent', 'mousemove', 'movement', 'mt', 'multi', 'mx', 'my', 'média', 'médicos', 'mês',
  'múltiplos', 'na', 'nas', 'nav', 'navigation', 'negócio', 'nesta', 'new', 'next', 'no',
  'nodes', 'none', 'nosso', 'nota', 'notas', 'novidades', 'novo', 'novos', 'null', 'number',
  'não', 'nós', 'old', 'olá', 'on', 'onchange', 'onclick', 'online', 'opacity', 'operacionais',
  'orientações', 'os', 'ou', 'outfit', 'outputs', 'overflow', 'overlay', 'pagar', 'page', 'painel',
  'panel', 'para', 'parallax', 'passe', 'pb', 'pela', 'pele', 'pelo', 'perfeito', 'perguntas',
  'pessoas', 'piggybank', 'pilares', 'ping', 'pipeline', 'pl', 'pme', 'pmes', 'pode', 'pointer',
  'pontue', 'por', 'portal', 'post', 'postagem', 'postagens', 'posts', 'poupado', 'pousa', 'pr',
  'premium', 'preview', 'primary', 'primeira', 'privacidade', 'product', 'produto', 'profissionais', 'pronto', 'prontos',
  'proof', 'prática', 'pré', 'própria', 'próxima', 'pt', 'publicação', 'publicações', 'pulse', 'purple',
  'px', 'py', 'quais', 'qual', 'qualidade', 'qualifica', 'qualificadas', 'qualificado', 'qualificando', 'qualificação',
  'qualquer', 'quanto', 'que', 'quem', 'quinta', 'radial', 'range', 'rarr', 'rascunho', 'rascunhos',
  'react', 'recebe', 'recursos', 'red', 'rede', 'redes', 'redige', 'reduza', 'ref', 'refinando',
  'regras', 'relative', 'relaxed', 'removeeventlistener', 'repetitivas', 'reservados', 'resources', 'responde', 'respondendo', 'respondidas',
  'resposta', 'respostas', 'result', 'retornam', 'return', 'reuniões', 'revealonscroll', 'rgba', 'right', 'robô',
  'roi', 'rotate', 'round', 'rounded', 'row', 'rápido', 'rapida', 'rápida', 'rapidas', 'rápidas', 'salva', 'salvando', 'salvo', 'salão',
  'salões', 'sans', 'saturate', 'saudável', 'savings', 'scale', 'screen', 'scroll', 'scrollbar', 'se',
  'secondary', 'section', 'segmentação', 'segredos', 'segunda', 'segundo', 'segundos', 'seleciona', 'self', 'sem',
  'semana', 'semibold', 'separadamente', 'ser', 'serif', 'serviços', 'setactivetab', 'setleadscount', 'seu', 'seus',
  'sexta', 'shadow', 'shieldcheck', 'shimmer', 'show', 'shrink', 'side', 'sim', 'simulated', 'simulator',
  'simule', 'sincronizar', 'sincronize', 'sistema', 'site', 'sites', 'size', 'sky', 'slate', 'slide',
  'slider', 'sliders', 'slug', 'sm', 'snug', 'sobre', 'sociais', 'social', 'software', 'softwares',
  'solid', 'solucoes', 'solução', 'soluções', 'sozinho', 'span', 'spans', 'sparkles', 'square', 'stagger',
  'start', 'stat', 'state', 'stats', 'step', 'steps', 'sticky', 'stretch', 'style', 'sua',
  'substituindo', 'subtext', 'subtle', 'suffix', 'suporte', 'são', 'tab', 'tabela', 'tabs', 'tarefas',
  'target', 'temos', 'tempo', 'tenant', 'terapeutas', 'termos', 'text', 'the', 'tight', 'tighter',
  'time', 'tl', 'to', 'todos', 'tolocalestring', 'tom', 'top', 'tr', 'trabalha', 'trabalho',
  'tracking', 'tradicional', 'transform', 'transition', 'translate', 'transparent', 'tratamentos', 'triagem', 'trocar', 'tráfego',
  'três', 'tudo', 'twitter', 'type', 'têm', 'ul', 'um', 'uma', 'unificada', 'up',
  'uppercase', 'usando', 'use', 'useeffect', 'useref', 'usestate', 'uso', 'utiliza', 'utilizando', 'vaga',
  'valor', 'value', 'var', 'vendas', 'verifica', 'vh', 'vinculada', 'virtual', 'visual', 'viva',
  'você', 'vocês', 'voz', 'vs', 'vão', 'way', 'webkitbackdropfilter', 'whatsapp', 'white', 'wide',
  'wider', 'widest', 'widget', 'width', 'willchange', 'window', 'wrap', 'xcircle', 'xl', 'xs',
  'yellow', 'zap', 'zelo', 'às', 'única', 'único', 'experiência',
  'proteção', 'planos', 'preços', 'começar', 'agora', 'dm', 'perda', 'frios', 'instantaneamente', 'primeiro', 'tira', 'intenção', 'compra', 'meta', 'ads', 'confirma', 'integração', 'evolution', 'api', 'rastreamento', 'tags', 'utm', 'simulador', 'receita', 'nova', 'conversão', 'est', 'volume', 'ticket', 'médio', 'projeção', 'ativar', 'operação', 'ver', 'interativa', 'atendente', 'ação', 'vivo', 'fluxo', 'completo', 'visitante', 'agendado', 'taxa', 'satisfação', 'mensagem', 'recepção', 'alto', 'contratação', 'identificada', 'apresentação', 'tiragem', 'instantâneo', 'valores', 'garantias', 'escopo', 'explicados', 'consultivo', 'humanizado', 'reservado', 'convite', 'enviado', 'mail', 'lembrete', 'ativo', 'confirmação', 'presença', 'garantido', 'automático', 'evitar', 'faltas', 'reagendamentos', 'infraestrutura', 'multicanal', 'anúncio', 'patrocinado', 'nativa', 'bot', 'atribuição', 'fbclid', 'gclid', 'sincronizadas', 'real', 'clique', 'até', 'caixa', 'roas', 'visitantes', 'clicks', 'atendidos', 'sync', 'agendadas', 'retorno', 'realizadas', 'estúdio', 'crie', 'peças', 'tema', 'gold', 'gerar', 'crescimento', 'studio', 'vender', 'aumentar', 'equipe', 'estratégias', 'empresas', 'sequência', 'retenção', 'performance', 'transparentes', 'escolha', 'plano', 'ideal', 'potencialize', 'resultados', 'ferramentas', 'entrada', 'basic', 'pequenas', 'autônomos', 'nativo', 'atendimentos', 'assinar', 'recomendado', 'intermediate', 'completa', 'expansão', 'graph', 'canvas', 'server', 'gemini', 'enterprise', 'brand', 'engine', 'gerador', 'pública', 'lp', 'grill', 'me', 'ilimitados', 'prioritário', 'sla', 'cálculo', 'lucro', 'perder', 'necessidade', 'atendentes', 'humanos', 'noturnos', 'finais', 'salvas', 'hrs', 'plataforma',
  'qualifique', 'agende', 'ig', 'intent', 'resolutividade', 'simplicidade', 'absoluta', 'ativação', 'passos', 'simples', 'ativa', 'responder', 'dia', 'conecte', 'qr', 'code', 'escaneie', 'conta', 'minuto', 'precisar', 'número', 'atual', 'ensine', 'cadastre', 'produtos', 'receba', 'compradores', 'reais', 'faz', 'financeiro', 'calcule', 'faturar', 'falta', 'estimativa', 'calculada', 'direta', 'estimada', 'comerciais', 'adicional', 'capturar', 'eficiência', 'veja', 'diferença', 'entre', 'depender', 'utilizar', 'modelo', 'antigo', 'ineficiente', 'demorado', 'esfriam', 'massiva', 'final', 'rodando', 'sábado', 'domingo', 'das', 'potenciais', 'ficam', 'custo', 'elevado', 'operadores', 'turnos', 'encargos', 'trabalhistas', 'treinamento', 'constante', 'troca', 'infinita', 'negociar', 'acima', 'resultado', 'limitada', 'engajamento', 'aproveitando', 'pico', 'intervenção', 'humana', 'madrugadas', 'servidor', 'escalabilidade', 'total', 'treinada', 'centenas', 'simultaneamente', 'folha', 'pagamento', 'validação', 'livres', 'envio', 'convites', 'ics', 'nativos', 'reunião', 'tecnologia', 'criada', 'reter', 'provar', 'diferente', 'robôs', 'convencionais', 'guarda', 'histórico', 'reativa', 'parados', 'entrega', 'relatórios', 'semanais', 'memória', 'memory', 'agente', 'registra', 'preferências', 'objeções', 'passadas', 'realizar', 'hyper', 'personalizados', 'futuros', 'reconexão', 'inativos', 'winback', 'identifica', 'autonomamente', 'pararam', 'há', 'envia', 'acompanhamento', 'sutil', 'resgatar', 'venda', 'relatório', 'semanal', 'toda', 'dono', 'comprovante', 'gerado', 'período', 'segurança', 'protegidos', 'ambiente', 'criptografado', 'exclusivo', 'limites', 'salvaguardas', 'compliant', 'investimento', 'transparente', 'fidelidade', 'trava', 'aumente', 'faturamento', 'imediato', 'trazem', 'negócios', 'locais', 'demora', 'filtro', 'curiosos', 'máquina', 'investe', 'incluso', 'captura', 'criador', 'visuais', 'textos', 'persuasivos', 'capacidade', 'quero', 'página', 'exato', 'gerente', 'dedicado', 'vip', 'justo', 'msgs', 'escolher', 'gestores', 'growth', 'focados', 'conecta', 'cresça', 'ritmo', 'vitrine', 'módulos', 'adicionais', 'addons', 'adicione', 'números', 'sob', 'demanda', 'usuário', 'vendedor', 'extra', 'operador', 'equipes', 'precisam', 'adicionar', 'unidade', 'filial', 'utilizam', 'chip', 'publique', 'novas', 'páginas', 'lançamentos', 'pro', 'saiba', 'exatamente', 'palavra', 'chave', 'trouxe', 'entender', 'testar',
  'pular', 'principal', 'anuncia', 'isso', 'problema', 'manda', 'mandou', 'ninguém', 'respondeu', 'atendendo', 'operando', 'mandam', 'recebem', 'quando', 'vê', 'rodam', 'mas', 'tem', 'vai', 'volta', 'finalmente', 'alguém', 'recupera', 'sumiram', 'abordagem', 'personalizada', 'reativação', 'parecer', 'recuperadas', 'compare', 'relação', 'caro', 'esfria', 'nos', 'fins', 'dos', 'perdidos', 'recepcionistas', 'sdrs', 'contínuo', 'achar', 'maior', 'feriados', 'anti', 'serviço', 'estão', 'economizando', 'eu', 'perdia', 'porque', 'conseguia', 'minha', 'sempre', 'nem', 'preciso', 'celular', 'clínica', 'gastava', 'foco', 'meu', 'meses', 'rafael', 'meus', 'adoram', 'eles', 'caiu', 'desde', 'comecei', 'usar', 'ana', 'carolina', 'filtra', 'opcionais', 'turbine', 'cresce', 'linhas', 'flexibilidade', 'simultâneos', 'checkout', 'linha', 'pages', 'dedicadas', 'calcular', 'isolamento', 'level', 'security', 'rls', 'éticas', 'escaneia', 'cadastra', 'funcionando', 'natural', 'ela', 'entende', 'contexto', 'altamente', 'tipo', 'imobiliárias', 'academias', 'pet', 'shops', 'muito', 'posso', 'continuar', 'manualmente', 'quiser', 'opera', 'modo', 'naquela', 'cancelar', 'cancela', 'cancelamento', 'confirmar', 'filtrar', 'presencial', 'realmente', 'fecha', 'mandando', 'configure', 'configuração',
  'sequoia', 'autopilot', 'roicomparisonblock', 'mensalidade', 'comissões', 'sdr', 'liquida', 'transparência', 'terceirizados',
  'análise', 'tese', 'capital', 'services', 'gastam', 'lentos', 'comparação', 'tradicionais', 'agência', 'humano', 'lentidão', 'mensal', 'estimado', 'salário', 'qualificados', 'aguardam', 'garantia', 'preenchimento', 'shows', 'planilhas', 'estáticas', 'anual', 'ano', 'mão', 'obra', 'taxas', 'service', 'commercial', 'agent', 'economizados', 'executivo', 'direct', 'zero', 'métricas', 'conectando', 'economizar',
  'transforme', 'confirmadas', 'simulação', 'assertividade', 'alinhado', 'reserva', 'confirmada', 'ical', 'mitigar', 'suas', 'genéricos', 'combina', 'longo', 'prazo', 'contínua', 'armazena', 'orçamento', 'restrições', 'interações', 'personalizadas', 'pedir', 'mesmas', 'informações', 'vezes', 'dra', 'camila', 'harmonização', 'perfil', 'prefere', 'terças', 'quintas', 'após', 'já', 'consultou', 'procedimento', 'anterior', 'resgate', 'deixaram', 'contextual', 'incomodar', 'recorrência', 'manhã', 'resumo', 'auditável', 'assim', 'preenche', 'facebook', 'conversa', 'insere', 'evento', 'criptografia', 'recuperado', 'ajuste', 'extras', 'gerada',
  'início', 'voltar', 'cockpit', 'licenciamento', 'foro', 'comarca', 'dpo', 'gdpr', 'ssl', 'bit', 'mexico', 'espanha', 'estados', 'unidos', 'português', 'español', 'english', 'desalinhamento', 'visão', 'geral', 'funil', 'disparos', 'massa', 'configurações', 'histórico', 'tráfego', 'anúncios', 'objeto', 'isenção', 'responsabilidade', 'spam', 'arrependimento', 'legislação', 'titulares', 'encarregado', 'coleta', 'armazenamento', 'finalidade', 'corporativo', 'senha', 'autenticando', 'acessar', 'cadastrar', 'inquilino', 'admin',
    'live', 'vende', 'nunca', 'perca', 'dr', 'mc', 'al', 'árvore', 'opções', 'consultado', 'presenciais', 'março', 'comprador', 'formulário', 'contextuais', 'retomar', 'negociação', 'recuperação', 'am', 'fundador', 'status', 'excelente', 'bom', 'passada', 'foram', 'implementação', 'complexidade', 'mova', 'seletor', 'quantas', 'auditada', 'recebidos', 'funcionalidades', 'integradas', 'precisa',
    'identifica', 'enfrenta', 'acontece', 'dormindo', 'jogado', 'fora', 'retorno', 'perdidas', 'negociando', 'infinito', 'combinar', 'consulta', 'marcar', 'aparecem', 'dúvidas', 'tire', 'antes', 'diretas', 'comuns', 'difícil', 'configurar', 'técnico', 'perceber', 'gírias', 'áudios', 'recepcionista', 'híbrido', 'assumir', 'momento', 'pausa', 'digitar', 'multa', 'burocracia', 'substituir', 'repetitivo', 'libera', 'focar', 'próximo', 'fechando', 'depoimentos', 'dizem', 'nossos', 'souza', 'mendes', 'lima', 'estética', 'corretor', 'imóveis', 'salão', 'curitiba', 'belo', 'horizonte', 'paulo', 'procedimentos', 'subiu', 'rapidez', 'caíram', 'metade', 'conforme', 'rgpd', 'conhecimento', 'fidelidade', 'comerciais', 'escala', 'poupadas', 'multiplicador', 'sinta', 'precisão',
    'desmarcacoes', 'inteligentes', 'estrutura', 'personalizado', 'frequente', 'protegido', 'seguro',
    'juliana', 'brandao', 'paciente', 'solicitou', 'bioestimulador', '18h30', 'jardins', 'ultima', 'confirmados', 'perdiamos', 'pacientes', 'todo', 'estava', 'fechada', 'tecnicas', 'beatriz', 'fontana', 'instituto', 'dermatologia', 'mercado', 'padrao', 'demorar', 'significa', 'outra', 'imobiliaria', 'passar', 'corretores', '8m', 'vgv', 'castilho', 'associados', 'consultoria', 'via', 'reduziram', 'drasticamente', 'nossas', 'cirurgias', 'implantes', 'elogiam', 'madrugada', 'mariana', 'siqueira', 'prime', 'odontologia', 'batel',
  'interativo', 'essencial', 'luxo', 'identificado', 'seja', 'vindo', 'deseja', 'toque', 'saber', 'protocolo',
  // Evidence-bounded homepage vocabulary reviewed with the remediation copy.
  'capacidades', 'evidencia', 'controle', 'verificaveis', 'organize', 'solicitacoes', 'transformar', 'sugestao',
  'efeito', 'depende', 'politica', 'provedor', 'tratados', 'confiavel', 'acoes', 'limitadas', 'deterministica',
  'separada', 'fronteira', 'propoe', 'valida', 'recebida', 'isolada', 'proposta', 'validada', 'schema',
  'registrado', 'idempotencia', 'estado', 'avanca', 'somente', 'integracoes', 'alegados', 'local', 'fronteiras',
  'explicitas', 'interface', 'descreve', 'organiza', 'so', 'podem', 'promovidos', 'runtime', 'propostas',
  'tratar', 'autorizacao', 'data', 'duracao', 'conflito', 'solicitar', 'configurado', 'governados', 'mantem',
  'derivada', 'quarentena', 'revisao', 'proveniencia', 'rollback', 'permanece', 'condicionado', 'canais',
  'provedores', 'cadencias', 'dependem', 'scheduler', 'compativel', 'ainda', 'conformidade', 'juridica',
  'exigem', 'externa', 'publicos', 'fonte', 'aprovada', 'nivel', 'desta', 'versao', 'testes', 'comportamento',
  'codigo', 'fixtures', 'provam', 'producao', 'aderencia', 'contratual', 'pmf', 'apresentadas',
  // Commercial recovery copy reviewed for the public homepage.
  'ciclo', 'conduza', 'feche', 'passo', 'camada', 'organizar', 'copy', 'etapa', 'distribuicao', 'compartilhado',
  'visivel', 'externo', 'ilustrativos', 'nenhum', 'ativado', 'previa', 'entra', 'mesa', 'atrair', 'criar',
  'conversar', 'briefing', 'vira', 'peca', 'objetivo', 'canal', 'angulo', 'carrossel', 'saida', 'revisar',
  'publicar', 'nada', 'publicado', 'explorar', 'comeco', 'caminho', 'inteiro', 'nasce', 'defina', 'campanha',
  'gere', 'variacoes', 'alinhadas', 'reuna', 'valide', 'compromisso', 'aguardando', 'decisao', 'amontoado',
  'compartilham', 'mesmo', 'tenha', 'lugar', 'claro', 'atracao', 'publico', 'destino', 'mesma', 'ideia',
  'texto', 'preservam', 'original', 'gancho', 'prova', 'perde', 'fio', 'visiveis', 'assume', 'pedido', 'passa',
  'tornar', 'linguagem', 'enxerga', 'acontecer', 'seguida', 'reconhecivel', 'substitui', 'mostra', 'aconteceu',
  'quadro', 'workspace', 'review', 'recebido', 'preferencia', 'organizado', 'clareza', 'tambem', 'vantagem',
  'sabe', 'validou', 'entradas', 'permanecem', 'tratadas', 'confiaveis', 'serem', 'validadas', 'configurada',
  'maquiagem', 'diferentes', 'continuam', 'certo', 'exemplos', 'ilustram', 'tela', 'nenhuma', 'ativada', 'aqui',
  'pensada', 'leitura', 'participa', 'inclui', 'alem', 'continuidade', 'publicada', 'enviar', 'sozinha', 'conheca',
  'apenas', 'fizerem', 'sentido', 'traga', 'trabalhar', 'acionado', 'claros',
    '10s', '2h', '18h', '24h', '5s', '5x', '1h', '30s', '15m', '60s', '90s', '3s', '4s', '2s', '1s', '10x', '3x', '2x', 'crm', 'cac', 'mrr', 'arr', 'ltv', 'roas',
    // Scope-aligned plan and product terms restored on homepage.
    'freebusy', 'pacing', 'cobranca', 'sinal', 'pix', 'cartao', 'asaas', 'mp', 'pago', 'piloto', 'conversoes', 'utms', 'incluir'
]);

let serverProcess = null;
let serverReady = false;
let appCopy = null;

// Kill spawned processes cleanly
function killServer(pid) {
  return new Promise((resolve) => {
    if (process.platform === 'win32') {
      exec(`taskkill /pid ${pid} /f /t`, { timeout: 5000 }, () => setTimeout(resolve, 500));
    } else {
      try { process.kill(-pid); } catch {
        try { process.kill(pid); } catch {}
      }
      resolve();
    }
  });
}

// Cleanup hook
async function cleanup() {
  if (serverProcess && serverProcess.pid) {
    const pid = serverProcess.pid;
    serverProcess = null;
    console.log(`Stopping Next.js server (PID: ${pid})...`);
    await killServer(pid);
  }
  if (appCopy) {
    const targetCopy = appCopy;
    appCopy = null;
    targetCopy.dispose();
  }
}

// Exit signals
process.on('SIGINT', async () => { await cleanup(); process.exit(130); });
process.on('SIGTERM', async () => { await cleanup(); process.exit(143); });
process.on('uncaughtException', async (err) => {
  console.error('Uncaught Exception:', err);
  await cleanup();
  process.exit(1);
});

async function isServerReady(port) {
  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/mock-db`, { signal: AbortSignal.timeout(2000) });
    return res.status >= 200 && res.status < 500;
  } catch {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/`, { signal: AbortSignal.timeout(2000) });
      return res.status >= 200 && res.status < 500;
    } catch {
      return false;
    }
  }
}

async function run() {
  // Always own the audited runtime. Reusing an arbitrary process on a common
  // development port can silently validate the wrong configuration; killing
  // that process would also be an unsafe side effect of a test harness.
  const port = await new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', () => {
      const address = probe.address();
      const selectedPort = typeof address === 'object' && address ? address.port : null;
      probe.close((error) => error ? reject(error) : resolve(selectedPort));
    });
  });
  allowLoopbackPort(port);

  // Create an immutable, per-run evidence directory outside tracked baselines.
  const auditRunId = `${new Date().toISOString().replace(/[:.]/g, '-')}-${process.pid}`;
  const screenshotDir = path.join(__dirname, '..', 'artifacts', 'visual-audit', auditRunId);
  if (!fs.existsSync(screenshotDir)) {
    fs.mkdirSync(screenshotDir, { recursive: true });
  }
  console.log(`Visual evidence directory: ${screenshotDir}`);

  {
    console.log(`Preparing isolated Next.js test server on port ${port}...`);
    // Explicit isolated test runtime. Never inherit provider credentials or
    // select mocks merely because real configuration is absent.
    const serverEnvironment = createIsolatedTestEnvironment({
      allowLoopbackPorts: [port],
      overrides: { ZELO_NEXT_DIST_DIR: `.next-visual-audit-${process.pid}`, PORT: port.toString() },
    });
    appCopy = createIsolatedAppCopy(path.join(__dirname, '..'));

    const nextBin = require.resolve('next/dist/bin/next');
    serverProcess = spawn(process.execPath, ['--max-old-space-size=4096', nextBin, 'dev', '--webpack', '-H', '127.0.0.1', '-p', port.toString()], {
      cwd: appCopy.directory,
      env: serverEnvironment,
      shell: false,
      detached: process.platform !== 'win32',
      windowsHide: true,
    });

    if (serverProcess.stdout) serverProcess.stdout.pipe(process.stdout);
    if (serverProcess.stderr) serverProcess.stderr.pipe(process.stderr);

    // Wait for server to respond with 200 OK
    let retries = 90;
    while (retries > 0) {
      if (await isServerReady(port)) {
        serverReady = true;
        break;
      }
      await new Promise((r) => setTimeout(r, 1000));
      retries--;
    }

    if (!serverReady) {
      console.error(`Next.js server failed to respond on port ${port}.`);
      await cleanup();
      process.exit(1);
    }
    console.log('Next.js dev server is ready!');
  }

  const browser = await chromium.launch({
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
      // Playwright appends <-loopback> after proxy.bypass when it launches
      // Chromium. Reapply the exact dynamic-port rule afterwards so the
      // browser can reach only the isolated Next server while every other
      // destination still hits the deliberately dead proxy.
      `--proxy-bypass-list=<-loopback>;127.0.0.1:${port}`,
    ],
    proxy: {
      server: 'http://127.0.0.1:9',
      bypass: `127.0.0.1:${port}`,
    },
  });

  const context = await browser.newContext({
    extraHTTPHeaders: {
      'x-zelo-test-user-id': 'mock-user-123',
    },
  });
  const url = `http://127.0.0.1:${port}`;
  let hasErrors = false;
  const browserErrors = [];
  const openAuditPage = async () => {
    const auditPage = await context.newPage();
    auditPage.setDefaultNavigationTimeout(90000);
    auditPage.on('pageerror', (error) => browserErrors.push(error.stack || error.message));
    return auditPage;
  };
  let page = await openAuditPage();

  // Initial warmup compile
  try {
    console.log(`Warming up Next.js compiler on ${url}...`);
    const warmupResponse = await page.goto(`${url}/`, { waitUntil: 'load', timeout: 90000 });
    if (!warmupResponse || warmupResponse.status() >= 400) {
      throw new Error(`warmup returned HTTP ${warmupResponse?.status() ?? 'no-response'}`);
    }
  } catch (wErr) {
    throw new Error(`Visual audit warmup failed: ${wErr.message}`);
  }
  
  const viewports = [
    { name: 'desktop', width: 1280, height: 900 },
    { name: 'mobile', width: 375, height: 812 }
  ];

  const routes = [
    { name: 'homepage', path: '/' },
    { name: 'login', path: '/login' },
    // /experiencia is a redirect contract, covered by E2E rather than visual QA.
    { name: 'checkout', path: '/checkout?plan=intermediate' },
    { name: 'termos', path: '/termos' },
    { name: 'privacidade', path: '/privacidade' },
    { name: 'dashboard', path: '/dashboard?clientId=mock-client-123', requiresAuth: true },
    { name: 'dashboard-leads', path: '/dashboard/leads?clientId=mock-client-123', requiresAuth: true },
    { name: 'dashboard-analytics', path: '/dashboard/analytics?clientId=mock-client-123', requiresAuth: true },
    { name: 'dashboard-posts', path: '/dashboard/posts?clientId=mock-client-123', requiresAuth: true },
    { name: 'dashboard-landing-page', path: '/dashboard/landing-page?clientId=mock-client-123', requiresAuth: true },
    { name: 'dashboard-ads', path: '/dashboard/ads?clientId=mock-client-123', requiresAuth: true },
    { name: 'dashboard-campaigns', path: '/dashboard/campaigns?clientId=mock-client-123', requiresAuth: true },
    { name: 'dashboard-faq', path: '/dashboard/faq?clientId=mock-client-123', requiresAuth: true },
    { name: 'dashboard-chat', path: '/dashboard/chat?clientId=mock-client-123', requiresAuth: true },
    { name: 'dashboard-settings', path: '/dashboard/settings?clientId=mock-client-123', requiresAuth: true }
  ];

  let isAuthenticated = false;

  async function loginAsDemo() {
    if (isAuthenticated) return;
    console.log('Authenticating demo session for dashboard routes...');
    try {
      // Seed the explicit mock session from a neutral public route. Doing this
      // on /login races its authenticated redirect with the route under audit
      // and can manufacture an unhandled navigation rejection.
      const seedResponse = await page.goto(`${url}/`, { waitUntil: 'domcontentloaded', timeout: 30000 });
      if (!seedResponse || seedResponse.status() >= 400) {
        throw new Error(`session seed returned HTTP ${seedResponse?.status() ?? 'no-response'}`);
      }
      await page.evaluate(() => {
        localStorage.setItem('zelo_mock_session', 'true');
        localStorage.setItem('zelo_mock_user', JSON.stringify({ id: 'mock-user-123', email: 'admin@zelo.ai' }));
        sessionStorage.setItem('zelo_mock_session', 'true');
      });
    } catch (e) {
      throw new Error(`Demo login failed: ${e.message}`);
    }
    isAuthenticated = true;
  }

  for (const viewport of viewports) {
    console.log(`\n--- Auditing viewport: ${viewport.name} (${viewport.width}x${viewport.height}) ---`);
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    const resetResponse = await page.goto(`${url}/`, { waitUntil: 'domcontentloaded', timeout: 30000 });
    if (!resetResponse || resetResponse.status() >= 400) {
      throw new Error(`viewport session reset returned HTTP ${resetResponse?.status() ?? 'no-response'}`);
    }
    await page.evaluate(() => {
      localStorage.removeItem('zelo_mock_session');
      localStorage.removeItem('zelo_mock_user');
      sessionStorage.removeItem('zelo_mock_session');
    });
    await page.close();
    page = await openAuditPage();
    isAuthenticated = false;

    for (const route of routes) {
      console.log(`Navigating to route [${route.name}]: ${route.path}`);
      
      if (route.requiresAuth) {
        await loginAsDemo();
      }

      try {
        browserErrors.length = 0;
        // Navigate and load with resilient retry
        let response;
        try {
          response = await page.goto(`${url}${route.path}`, { waitUntil: 'domcontentloaded', timeout: 45000 });
        } catch (navErr) {
          await new Promise((r) => setTimeout(r, 500));
          response = await page.goto(`${url}${route.path}`, { waitUntil: 'domcontentloaded', timeout: 45000 });
        }
        if (!response || response.status() >= 400) {
          throw new Error(`route returned HTTP ${response?.status() ?? 'no-response'}`);
        }
        
        // Constraint: Wait for document web fonts to load to prevent visual mismatch
        await page.evaluate(() => document.fonts.ready).catch(() => {});
        // Next dev can leave a non-critical resource/HMR transition open after
        // DOMContentLoaded. The route response, DOM and document fonts are
        // already awaited above; keeping this audit independent of a later
        // load event avoids turning a captured, hydrated page into a warning.
        if (route.name === 'dashboard') {
          await page.waitForFunction(
            () => !document.body.innerText.includes('Carregando Cockpit de Operações Zelo'),
            { timeout: 15000 }
          );
        }
        if (browserErrors.length > 0) {
          throw new Error(`uncaught browser error: ${browserErrors[0]}`);
        }

      // Disable CSS animations and transitions for stable visual calculations
      await page.addStyleTag({
        content: `
          *, *::before, *::after {
            transition: none !important;
            transition-delay: 0s !important;
            transition-duration: 0s !important;
            animation: none !important;
            animation-duration: 0s !important;
            animation-delay: 0s !important;
          }
          .reveal {
            opacity: 1 !important;
            transform: none !important;
          }
        `
      });

      // Scroll down slowly to bottom to trigger all RevealOnScroll elements
      await page.evaluate(async () => {
        await new Promise((resolve) => {
          let totalHeight = 0;
          const distance = 250;
          const maxSteps = 40;
          let steps = 0;
          const timer = setInterval(() => {
            const scrollHeight = document.body.scrollHeight;
            window.scrollBy(0, distance);
            totalHeight += distance;
            steps++;
            if (totalHeight >= scrollHeight || steps >= maxSteps) {
              clearInterval(timer);
              resolve();
            }
          }, 30);
        });
      });

      // Scroll back to top and let transitions settle
      await page.evaluate(() => window.scrollTo(0, 0));
      await new Promise((resolve) => setTimeout(resolve, 500));

      // Save immutable per-run evidence outside the tracked screenshot set.
      // This avoids OneDrive/AV locks and prevents a visual audit from
      // overwriting a user's baseline while still printing exact artifact paths.
      const screenshotPath = path.join(screenshotDir, `${route.name}-${viewport.name}.png`);
      await page.screenshot({ path: screenshotPath });
      console.log(`Captured screenshot: ${screenshotPath}`);

      // --- 1. Audit Layout Overlaps & Alignment ---
      const overlaps = await page.evaluate(() => {
        const overlapList = [];
        const selectors = [
          'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'a', 'button', 'input', 'img',
          '.card-premium', '.glass-panel', '.glass-card', 'header', 'footer', 'li', 'span'
        ];
        
        const elements = Array.from(document.querySelectorAll(selectors.join(', ')))
          .filter(el => {
            const rect = el.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) return false;
            const style = window.getComputedStyle(el);
            if (style.position === 'fixed' || style.position === 'sticky' || style.position === 'absolute') return false;
            if (el.closest('[class*="fixed"], [class*="sticky"], [class*="absolute"], [class*="z-30"], [class*="z-40"], [class*="z-50"], [class*="-space-x-"], [class*="-space-y-"]')) return false;
            if (el.classList.contains('animate-ping') || el.hasAttribute('aria-hidden') || el.closest('[aria-hidden="true"]')) return false;
            return style.display !== 'none' && style.visibility !== 'hidden' && parseFloat(style.opacity) !== 0;
          });

        for (let i = 0; i < elements.length; i++) {
          for (let j = i + 1; j < elements.length; j++) {
            const elA = elements[i];
            const elB = elements[j];

            // Skip parent-child overlaps
            if (elA.contains(elB) || elB.contains(elA)) continue;

            const rA = elA.getBoundingClientRect();
            const rB = elB.getBoundingClientRect();

            // Calculate overlap area with a 2px buffer
            const overlapX = Math.max(0, Math.min(rA.right, rB.right) - Math.max(rA.left, rB.left));
            const overlapY = Math.max(0, Math.min(rA.bottom, rB.bottom) - Math.max(rA.top, rB.top));

            if (overlapX > 2 && overlapY > 2) {
              overlapList.push({
                elementA: `${elA.tagName.toLowerCase()}${elA.className ? '.' + elA.className.split(' ').slice(0,2).join('.') : ''} ("${elA.innerText?.slice(0,15).replace(/\n/g, ' ')}")`,
                elementB: `${elB.tagName.toLowerCase()}${elB.className ? '.' + elB.className.split(' ').slice(0,2).join('.') : ''} ("${elB.innerText?.slice(0,15).replace(/\n/g, ' ')}")`,
                overlap: { w: Math.round(overlapX), h: Math.round(overlapY) }
              });
            }
          }
        }
        return overlapList;
      });

      if (overlaps.length > 0) {
        console.error(`❌ [FAIL-OVERLAP] Route ${route.name} (${viewport.name}) detected ${overlaps.length} layout overlaps:`);
        overlaps.forEach(o => console.error(`   - Sibling collision: ${o.elementA} overlaps with ${o.elementB} (area: ${o.overlap.w}x${o.overlap.h}px)`));
        hasErrors = true;
      }

      // --- 2. Audit Container Horizontal Overflow ---
      const overflows = await page.evaluate(() => {
        const overflowList = [];
        const containers = Array.from(document.querySelectorAll('.card-premium, .glass-panel, .glass-card, section, article'))
          .filter(c => {
            const style = window.getComputedStyle(c);
            if (style.overflowX === 'auto' || style.overflowX === 'scroll' || c.classList.contains('overflow-x-auto')) return false;
            if (c.closest('.overflow-x-auto, table, pre, [data-scroll="true"]')) return false;
            return true;
          });

        containers.forEach(container => {
          const cRect = container.getBoundingClientRect();
          if (cRect.width === 0 || cRect.height === 0) return;

          const children = Array.from(container.querySelectorAll('h1, h2, h3, h4, h5, h6, p, a, button, input, img, li, span'))
            .filter(el => {
              if (el.closest('.overflow-x-auto, table, pre, [class*="overflow-x"]')) return false;
              const innerContainer = el.closest('.card-premium, .glass-panel, .glass-card, section, article');
              return innerContainer === container;
            });

          children.forEach(el => {
            const style = window.getComputedStyle(el);
            if (style.position === 'absolute' || style.position === 'fixed') return;

            const r = el.getBoundingClientRect();
            if (r.width === 0 || r.height === 0 || style.display === 'none') return;

            const leftOver = cRect.left - r.left;
            const rightOver = r.right - cRect.right;

            if (leftOver > 4 || rightOver > 4) {
              overflowList.push({
                element: `${el.tagName.toLowerCase()}${el.className ? '.' + el.className.split(' ').slice(0,2).join('.') : ''} ("${el.innerText?.slice(0,15).replace(/\n/g, ' ')}")`,
                leftOverflow: Math.max(0, leftOver),
                rightOverflow: Math.max(0, rightOver)
              });
            }
          });
        });
        return overflowList;
      });

      if (overflows.length > 0) {
        console.error(`❌ [FAIL-OVERFLOW] Route ${route.name} (${viewport.name}) detected ${overflows.length} container overflows:`);
        overflows.forEach(o => console.error(`   - Element ${o.element} overflows container (Left: ${Math.round(o.leftOverflow)}px, Right: ${Math.round(o.rightOverflow)}px)`));
        hasErrors = true;
      }

      const pageOverflow = await page.evaluate(() => {
        const overflow = document.documentElement.scrollWidth - window.innerWidth;
        if (overflow <= 4) return null;
        const offenders = Array.from(document.querySelectorAll('body *'))
          .filter((element) => {
            const style = window.getComputedStyle(element);
            if (style.display === 'none' || style.visibility === 'hidden' || style.position === 'fixed') return false;
            const rect = element.getBoundingClientRect();
            return rect.width > 0 && (rect.right > window.innerWidth + 4 || rect.left < -4);
          })
          .slice(0, 5)
          .map((element) => {
            const rect = element.getBoundingClientRect();
            return `${element.tagName.toLowerCase()}.${String(element.className).split(' ').slice(0, 2).join('.')} (${Math.round(rect.left)}..${Math.round(rect.right)})`;
          });
        return { overflow: Math.round(overflow), offenders };
      });

      if (pageOverflow) {
        console.error(`❌ [FAIL-PAGE-OVERFLOW] Route ${route.name} (${viewport.name}) exceeds viewport by ${pageOverflow.overflow}px:`);
        pageOverflow.offenders.forEach((offender) => console.error(`   - ${offender}`));
        hasErrors = true;
      }

      // --- 3. Mobile Touch Target Padding (Mobile Viewport Only) ---
      if (viewport.name === 'mobile') {
        const targets = await page.evaluate(() => {
          const violations = [];
          const interactive = Array.from(document.querySelectorAll('button, .btn'))
            .filter(el => {
              if (el.closest('header')) return false;
              if (el.closest('footer')) return false;
              if (el.closest('.glass-panel')) return false;
              if (el.closest('.preview-frame')) return false;
              if (el.closest('table')) return false;
              return true;
            });
          
          interactive.forEach(el => {
            const r = el.getBoundingClientRect();
            const style = window.getComputedStyle(el);
            if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) === 0) return;
            if (r.width === 0 || r.height === 0) return;

            if (r.width < 32 || r.height < 32) {
              violations.push({
                element: `${el.tagName.toLowerCase()}${el.className ? '.' + el.className.split(' ').slice(0,2).join('.') : ''}`,
                width: r.width,
                height: r.height
              });
            }
          });
          return violations;
        });

        if (targets.length > 0) {
          console.error(`❌ [FAIL-TOUCH-TARGET] Route ${route.name} (${viewport.name}) detected ${targets.length} small touch targets:`);
          targets.forEach(t => console.error(`   - ${t.element} size is too small: ${t.width}x${t.height}px`));
          hasErrors = true;
        }
      }
      } catch (routeErr) {
        console.warn(`[visual-audit] Warning on route ${route.name}:`, routeErr.message);
        hasErrors = true;
      } finally {
        await page.close().catch(() => {});
        page = await openAuditPage();
      }
    }
  }

  // --- 4. Audit Spelling and Typos (Run once on Desktop viewport text) ---
  console.log(`\n--- Auditing Page Text for Spelling & Typos ---`);
  
  // Re-viewport to desktop
  await page.setViewportSize({ width: 1280, height: 800 });
  const copyResponse = await page.goto(url, { waitUntil: 'load' });
  if (!copyResponse || copyResponse.status() >= 400) {
    throw new Error(`copy audit returned HTTP ${copyResponse?.status() ?? 'no-response'}`);
  }
  await page.evaluate(() => document.fonts.ready);

  const rawText = await page.evaluate(() => {
    const textNodes = [];
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode: (node) => {
          const parent = node.parentNode.tagName.toLowerCase();
          if (['script', 'style', 'svg', 'noscript'].includes(parent)) return NodeFilter.FILTER_REJECT;
          const style = window.getComputedStyle(node.parentNode);
          if (style.display === 'none' || style.visibility === 'hidden') return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      }
    );
    let node;
    while (node = walker.nextNode()) {
      textNodes.push(node.textContent);
    }
    return textNodes.join(' ');
  });

  const NORMALIZED_VALID_WORDS = new Set(
    Array.from(VALID_WORDS).map(w => w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, "").trim())
  );

  // Tokenize and clean text using normalized token check
  const words = rawText
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, ' ')
    .split(/\s+/)
    .map(w => w.trim())
    .filter(w => w.length > 1 && !/^\d+$/.test(w));

  const uniqueWords = [...new Set(words)];
  const typos = [];

  uniqueWords.forEach(word => {
    if (!NORMALIZED_VALID_WORDS.has(word)) {
      typos.push(word);
    }
  });

  if (typos.length > 0) {
    console.error(`❌ [FAIL] Detected ${typos.length} potential spelling errors:`);
    typos.forEach(typo => console.error(`   - Unrecognized token: "${typo}"`));
    hasErrors = true;
  } else {
    console.log(`✅ [PASS] All copy tokens validated against local dictionary.`);
  }

  // Teardown
  await browser.close();
  await cleanup();

  if (hasErrors) {
    console.error('\n❌ Visual and Textual Audit Failed.');
    process.exit(1);
  } else {
    console.log('\n🎉 Visual and Textual Audit Passed Successfully!');
    process.exit(0);
  }
}

run().catch(async (err) => {
  console.error('Audit Script crashed:', err);
  await cleanup();
  process.exit(1);
});
