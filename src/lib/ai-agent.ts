import { GoogleGenerativeAI } from '@google/generative-ai';

const apiKey = process.env.GEMINI_API_KEY || '';
const genAI = new GoogleGenerativeAI(apiKey);

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export interface ChatState {
  status: 'qualifying' | 'scheduling' | 'confirming' | 'completed' | 'escalated';
  leadName?: string;
  leadPhone?: string;
  reason?: string;
  selectedSlot?: string;
}

export interface ChatAgentResult {
  reply: string;
  newState: ChatState;
  action?: 'create_booking' | 'escalate';
  booking?: { start: string; end: string };
}

// Helper to get model
function getModel(modelName = 'gemini-1.5-flash') {
  return genAI.getGenerativeModel({
    model: modelName,
    generationConfig: { responseMimeType: 'application/json' },
  });
}

/**
 * 1. PIPELINE DE GERAÇÃO DE CONTEÚDO
 * Generates an Instagram carousel post copy and design cues based on client brand identity and feedback rules.
 */
export async function generatePost(
  client: {
    name: string;
    brand_description: string;
    brand_identity: any;
    feedback_rules: string[];
  },
  postType: 'carousel' | 'video_script' = 'carousel'
) {
  if (!apiKey) {
    console.warn('Warning: GEMINI_API_KEY is not set. Returning mock post.');
    return getMockPost();
  }

  const model = getModel('gemini-1.5-pro'); // Pro is better for copywriting

  const feedbackRulesStr = client.feedback_rules.length > 0
    ? client.feedback_rules.map((r, i) => `${i + 1}. ${r}`).join('\n')
    : 'Nenhuma regra de feedback anterior.';

  const colors = client.brand_identity?.colors || { primary: '#6366f1', text: '#1f2937', background: '#ffffff' };

  const prompt = `
Você é o Copywriter de elite da agência de marketing de conteúdo da PME "${client.name}".
Descrição da marca: ${client.brand_description}
Tom de voz e identidade: ${JSON.stringify(client.brand_identity)}
Regras de feedback acumuladas (Evite cometer os mesmos erros passados):
${feedbackRulesStr}

Gere um post do tipo "${postType}". 
Se for um carrossel, crie um conteúdo de 4 a 6 slides que ensine ou atraia o lead, mais uma legenda engajadora para o Instagram e hashtags relevantes.
Escolha cores hexadecimais para os slides com base na paleta da marca:
Cores sugeridas da marca: ${JSON.stringify(colors)}

Você DEVE retornar estritamente um objeto JSON com o seguinte formato:
{
  "postType": "${postType}",
  "themeColor": "Cor de fundo principal (hexadecimal)",
  "textColor": "Cor do texto principal (hexadecimal)",
  "accentColor": "Cor de destaque (hexadecimal)",
  "slides": [
    {
      "slideNumber": 1,
      "title": "Título curto e chamativo para o slide 1",
      "body": "Conteúdo ou chamada de ação do slide 1"
    },
    ...
  ],
  "caption": "Legenda completa do post no Instagram incluindo hashtags recomendadas."
}
`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    return JSON.parse(text);
  } catch (error) {
    console.error('Error generating post copy with Gemini:', error);
    return getMockPost();
  }
}

/**
 * 2. HARNESS DE REVISÃO
 * Reviews a generated post against quality metrics and brand guidelines.
 */
export async function reviewPost(
  postContent: any,
  client: {
    name: string;
    brand_description: string;
    brand_identity: any;
  }
): Promise<{ score: number; feedback: string }> {
  if (!apiKey) {
    return { score: 85, feedback: 'Revisão simulada bem-sucedida (API Key ausente).' };
  }

  const model = getModel('gemini-1.5-flash');

  const prompt = `
Você é o Diretor de Qualidade (Harness de Revisão) da agência de marketing.
Analise a copy e design propostos do seguinte post de Instagram para o cliente "${client.name}".

Detalhes da Marca:
- Descrição: ${client.brand_description}
- Identidade: ${JSON.stringify(client.brand_identity)}

Post Proposto:
${JSON.stringify(postContent, null, 2)}

Critérios de Avaliação (Seja muito rigoroso, nota de corte é 80):
1. **Identidade da Marca (0-30 pts):** O post está alinhado com a descrição e identidade da marca?
2. **Ausência de Clichês de IA (0-30 pts):** Evita termos saturados como "Você sabia?", "Desvende os segredos", "No post de hoje", "Prepare-se para", "Em um mundo onde...", etc.
3. **Engajamento e Clareza (0-40 pts):** O texto é direto, fácil de ler no carrossel, ensina algo prático e possui CTA (Chamada de Ação) forte?

Retorne estritamente um JSON no seguinte formato:
{
  "score": 85, // Número inteiro de 0 a 100
  "feedback": "Detalhamento das notas e pontos a melhorar caso aplicável."
}
`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const data = JSON.parse(text);
    return {
      score: typeof data.score === 'number' ? data.score : 70,
      feedback: data.feedback || 'Sem feedback adicional.',
    };
  } catch (error) {
    console.error('Error reviewing post with Gemini:', error);
    return { score: 75, feedback: 'Erro técnico durante a revisão da IA.' };
  }
}

/**
 * 2.1 EXTRAÇÃO DE FAQ (CHAT FEEDBACK LOOP)
 * Evaluates a human clerk's response to an escalated lead query,
 * and extracts a clean generic Q&A pair if it represents general business info.
 */
export async function extractFAQFromConversation(
  question: string,
  answer: string,
  clientName: string
): Promise<{ question: string; answer: string } | null> {
  if (!apiKey) {
    return null;
  }

  const model = getModel('gemini-1.5-flash');

  const prompt = `
Você é o Gerente de Base de Conhecimento da empresa "${clientName}".
Um atendente humano acabou de responder à seguinte dúvida de um lead no WhatsApp:

Pergunta do Lead: "${question}"
Resposta do Atendente: "${answer}"

Avalie se essa interação contém regras gerais de negócio, preços, planos aceitos, horários, localização, serviços oferecidos ou informações institucionais reutilizáveis para futuros leads.
Se a conversa for estritamente individual/pessoal (ex: agendar um horário específico para aquela pessoa, saudações básicas, problemas de pagamento de um cliente específico ou avisos que vai retornar a ligação), marque "isGeneral" como false.
Se for uma informação geral e útil para futuros contatos, marque "isGeneral" como true e formule uma pergunta e resposta genéricas, claras e polidas.

Retorne estritamente um JSON no formato:
{
  "isGeneral": true,
  "question": "Pergunta limpa e genérica (ex: 'Vocês aceitam o plano de saúde Amil?')",
  "answer": "Resposta institucional polida e direta baseada na resposta do atendente."
}
`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const data = JSON.parse(text);
    if (data.isGeneral && data.question && data.answer) {
      return { question: data.question, answer: data.answer };
    }
    return null;
  } catch (error) {
    console.error('Error extracting FAQ pair:', error);
    return null;
  }
}

/**
 * 2.2 EXTRAÇÃO DE DIRETRIZES DE MARCA (CONTENT FEEDBACK LOOP)
 * Compares an original generated post with the client's manually edited copy
 * to extract stylistic preferences and append them to branding rules.
 */
export async function extractBrandRuleFromDiff(
  original: any,
  edited: any,
  clientName: string
): Promise<string | null> {
  if (!apiKey) {
    return null;
  }

  const model = getModel('gemini-1.5-flash');

  const prompt = `
Você é o Diretor de Tom de Voz da PME "${clientName}".
A nossa agência de marketing gerou este carrossel para o cliente:
${JSON.stringify(original, null, 2)}

O cliente revisou e editou manualmente para esta versão final:
${JSON.stringify(edited, null, 2)}

Compare a versão original da IA com as edições manuais feitas pelo cliente.
Identifique alterações estéticas ou textuais consistentes (ex: o cliente removeu exclamações, alterou gírias, encurtou textos, ou trocou adjetivos comuns por termos científicos da área de estética/saúde).
Se houverem mudanças de estilo significativas, resuma essa mudança em uma regra de escrita curta e acionável para a IA seguir no futuro.

Retorne estritamente um JSON no formato:
{
  "hasStylisticChanges": true,
  "extractedRule": "Uma regra de estilo direta de até 120 caracteres. (Ex: 'Evitar palavras muito informais e usar termos científicos', 'Manter a copy dos slides com menos de 30 palavras')"
}
`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const data = JSON.parse(text);
    if (data.hasStylisticChanges && data.extractedRule) {
      return data.extractedRule;
    }
    return null;
  } catch (error) {
    console.error('Error extracting brand rule from diff:', error);
    return null;
  }
}

/**
 * 3. AGENTE DE CHAT (WHATSAPP + CALENDAR STATE MACHINE)
 * Drives the conversation flow for booking appointments.
 */
export async function runChatAgent(
  client: {
    name: string;
    brand_description: string;
    brand_identity: any;
  },
  chatHistory: ChatMessage[],
  chatState: ChatState,
  messageText: string,
  busySlots: { start: string; end: string }[],
  faqList: { question: string; answer: string }[] = []
): Promise<ChatAgentResult> {
  if (!apiKey) {
    return runMockChatAgent(client, chatState, messageText);
  }

  const model = getModel('gemini-1.5-flash');

  // Format slots for prompt
  const now = new Date();
  const optionsPrompt = getMockAvailableSlots(busySlots, now);

  const faqInstructions = faqList.length > 0
    ? `\nBase de Conhecimento Específica (Use para responder dúvidas do Lead):\n${faqList.map(f => `Dúvida: ${f.question}\nResposta: ${f.answer}`).join('\n---\n')}\n`
    : '';

  const prompt = `
Você é o assistente virtual da "${client.name}".
Descrição da empresa: ${client.brand_description}
${faqInstructions}
Você está conversando com um lead no WhatsApp para qualificar e agendar uma consulta.
O status atual do chat é: "${chatState.status}"
Dados já coletados até agora: ${JSON.stringify(chatState)}

Horários disponíveis para agendamento (considere o fuso local):
${JSON.stringify(optionsPrompt, null, 2)}

Mensagem recebida do usuário: "${messageText}"

Histórico recente da conversa:
${chatHistory.map((h) => `${h.role === 'user' ? 'Lead' : 'Assistente'}: ${h.text}`).join('\n')}

Instruções de Conduta:
1. Seja educado, curto nas mensagens (estamos no WhatsApp, evite textos longos) e focado em ajudar.
2. No status "qualifying": Colete Nome e Motivo da consulta. Não ofereça horários até saber quem é a pessoa e o que ela precisa.
3. No status "scheduling": Apresente as opções de horários de forma clara (Opção 1, 2, 3) e peça para o lead escolher ou sugerir outra hora.
4. No status "confirming" / "completed": O lead aceitou um horário. Confirme os dados e informe que está agendado.
5. Se o cliente disser algo ofensivo, fizer perguntas muito fora do escopo ou explicitamente pedir para falar com um humano, mude para status "escalated".

Você DEVE retornar estritamente um objeto JSON com o formato:
{
  "reply": "Texto da resposta que será enviada ao lead no WhatsApp",
  "nextStatus": "qualifying | scheduling | confirming | completed | escalated",
  "collectedDetails": {
    "leadName": "Nome extraído ou mantido do lead",
    "reason": "Motivo extraído ou mantido",
    "selectedSlot": "Se o lead escolheu uma das opções (ex: 'opção 1' ou data/hora)"
  },
  "action": "none | create_booking | escalate",
  "booking": {
    "start": "ISO String de início do agendamento escolhido (ex: 2026-06-21T10:00:00Z)",
    "end": "ISO String de término (geralmente 30 ou 60 min após o início)"
  }
}
`;

  try {
    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const data = JSON.parse(text);

    return {
      reply: data.reply,
      newState: {
        status: data.nextStatus || chatState.status,
        leadName: data.collectedDetails?.leadName || chatState.leadName,
        leadPhone: chatState.leadPhone,
        reason: data.collectedDetails?.reason || chatState.reason,
        selectedSlot: data.collectedDetails?.selectedSlot || chatState.selectedSlot,
      },
      action: data.action !== 'none' ? data.action : undefined,
      booking: data.booking?.start ? { start: data.booking.start, end: data.booking.end } : undefined,
    };
  } catch (error) {
    console.error('Error running chat agent with Gemini:', error);
    return runMockChatAgent(client, chatState, messageText);
  }
}

// Helpers for mock data when API key is missing
function getMockPost() {
  return {
    postType: 'carousel',
    themeColor: '#0f172a',
    textColor: '#f8fafc',
    accentColor: '#38bdf8',
    slides: [
      {
        slideNumber: 1,
        title: 'Como Otimizar sua Rotina de Treino',
        body: '3 dicas simples de fisiologia para render mais na academia.'
      },
      {
        slideNumber: 2,
        title: '1. Hidratação Estratégica',
        body: 'Beber 500ml de água 2h antes do treino melhora a lubrificação articular.'
      },
      {
        slideNumber: 3,
        title: '2. Descanso Ativo',
        body: 'Nos dias de folga, faça caminhadas leves ao invés de ficar parado.'
      },
      {
        slideNumber: 4,
        title: 'Quer treinar com acompanhamento profissional?',
        body: 'Agende uma avaliação pelo link na nossa bio ou mande um direct!'
      }
    ],
    caption: 'Quer ter resultados duradouros sem lesionar? 💪 Siga essas dicas e venha conhecer nosso espaço de treinamento personalizado! Entre em contato no link da bio para agendar. #TreinoInteligente #SaudeEBemEstar #FitnessReal'
  };
}

function getMockAvailableSlots(busySlots: { start: string; end: string }[], now: Date) {
  // Generate 3 slots for tomorrow (Monday/Tuesday)
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setMinutes(0);
  tomorrow.setSeconds(0);
  tomorrow.setMilliseconds(0);

  const slots = [];
  const hours = [10, 14, 16]; // 10:00, 14:00, 16:00

  for (const hr of hours) {
    const slotStart = new Date(tomorrow);
    slotStart.setHours(hr);
    const slotEnd = new Date(slotStart);
    slotEnd.setHours(hr + 1);

    // Check if slot overlaps with any busy slots
    const isBusy = busySlots.some((bs) => {
      const bsStart = new Date(bs.start);
      const bsEnd = new Date(bs.end);
      return slotStart < bsEnd && slotEnd > bsStart;
    });

    if (!isBusy) {
      slots.push({
        id: `opcao_${slots.length + 1}`,
        description: `Amanhã às ${hr}:00`,
        start: slotStart.toISOString(),
        end: slotEnd.toISOString(),
      });
    }
  }

  return slots;
}

function runMockChatAgent(client: any, chatState: ChatState, messageText: string): ChatAgentResult {
  // Simple regex state machine for testing fallback
  const text = messageText.toLowerCase();
  let reply = '';
  let status = chatState.status;
  let leadName = chatState.leadName;
  let reason = chatState.reason;
  let action: 'create_booking' | 'escalate' | undefined;
  let booking: { start: string; end: string } | undefined;

  if (status === 'qualifying') {
    if (!leadName) {
      // Look for name
      const nameMatch = messageText.match(/(?:me chamo|sou o|sou a|nome é)\s+([a-zA-Záéíóúâêîôûãõç]+)/i);
      if (nameMatch) {
        leadName = nameMatch[1];
        reply = `Prazer, ${leadName}! O que te traz aqui hoje? Como podemos te ajudar?`;
      } else {
        reply = `Olá! Seja bem-vindo(a) à ${client.name}. Para começar, qual é o seu nome?`;
      }
    } else if (!reason) {
      reason = messageText;
      status = 'scheduling';
      reply = `Perfeito, ${leadName}. Vamos agendar uma sessão. Aqui estão 3 horários disponíveis amanhã:\n1) 10:00\n2) 14:00\n3) 16:00\nQual dessas opções funciona melhor para você?`;
    }
  } else if (status === 'scheduling') {
    if (text.includes('1') || text.includes('10')) {
      status = 'completed';
      action = 'create_booking';
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(10, 0, 0, 0);
      const end = new Date(tomorrow);
      end.setHours(11, 0, 0, 0);
      booking = { start: tomorrow.toISOString(), end: end.toISOString() };
      reply = `Excelente! Agendei seu horário para amanhã às 10:00. Nos vemos lá!`;
    } else if (text.includes('2') || text.includes('14') || text.includes('2h')) {
      status = 'completed';
      action = 'create_booking';
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(14, 0, 0, 0);
      const end = new Date(tomorrow);
      end.setHours(15, 0, 0, 0);
      booking = { start: tomorrow.toISOString(), end: end.toISOString() };
      reply = `Excelente! Agendei seu horário para amanhã às 14:00. Nos vemos lá!`;
    } else if (text.includes('3') || text.includes('16') || text.includes('4h')) {
      status = 'completed';
      action = 'create_booking';
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(16, 0, 0, 0);
      const end = new Date(tomorrow);
      end.setHours(17, 0, 0, 0);
      booking = { start: tomorrow.toISOString(), end: end.toISOString() };
      reply = `Excelente! Agendei seu horário para amanhã às 16:00. Nos vemos lá!`;
    } else if (text.includes('humano') || text.includes('atendente') || text.includes('falar com alguem')) {
      status = 'escalated';
      action = 'escalate';
      reply = `Sem problemas. Estou chamando um atendente humano para te ajudar. Por favor, aguarde um momento.`;
    } else {
      reply = `Por favor, escolha uma das opções (1, 2 ou 3) ou diga se prefere falar com um atendente.`;
    }
  } else {
    reply = `Olá! Seu agendamento já está confirmado. Se precisar alterar, fale conosco.`;
  }

  return {
    reply,
    newState: {
      status,
      leadName,
      leadPhone: chatState.leadPhone,
      reason,
    },
    action,
    booking,
  };
}
