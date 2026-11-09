import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { validateApiSession, sanitizePromptInput } from '@/lib/security';
import { isMockMode } from '@/lib/supabase';

const geminiApiKey = process.env.GEMINI_API_KEY || 'placeholder-gemini-key';
const genAI = new GoogleGenerativeAI(geminiApiKey);

const ZELO_COPILOT_SYSTEM_INSTRUCTION = `Você é o Zelo Copilot, o assistente de suporte inteligente e amigável e especialista oficial na plataforma Zelo.AI.
Sua missão é ajudar os usuários logados no Dashboard a entender, configurar e utilizar todos os recursos da Zelo.AI.

--- CONTEXTO E FUNCIONALIDADES DA PLATAFORMA ZELO.AI ---
1. **Atendimento Automatizado via WhatsApp (Evolution API)**:
   - Qualificação automática de leads com IA (Gemini 2.5 Flash / DeepSeek V3).
   - Agendamento autônomo diretamente no Google Calendar do cliente.
   - Handover Humano: Quando um operador responde ou o status vira 'escalated', o robô pausa as respostas. Se passar 15 minutos sem interação humana ou for enviado o comando '/fim', o atendimento com IA é retomado automaticamente.
   - Intercepção de Opt-Out (LGPD): Palavras como 'PARAR' ou 'SAIR' pausam o robô instantaneamente sem consumir tokens.

2. **Marketing & Geração de Conteúdo**:
   - Gerador de Anúncios e Cópia de Alta Conversão (Meta Lead Ads).
   - Gerador de Conteúdo para Instagram: Criação de carrosséis pre-renderizados no navegador ($0 custo de servidor) e postagens.
   - Gerador de Landing Pages para captura de leads.

3. **Reativação de Leads (Broadcast)**:
   - Disparo de mensagens em massa para reativar leads frios com temporização configurável (2-5 segundos entre mensagens) para evitar banimento no WhatsApp.

4. **Aprendizado Revisável (FAQ & Tom de Voz)**:
   - Conteúdo derivado entra em quarentena com proveniência e detecção de risco.
   - FAQ e tom de voz só ficam ativos após revisão explícita do tenant e admitem rollback.

5. **Configurações e Marca (Onboarding)**:
   - Raspagem inicial da marca pelo site/rede social do cliente no onboarding.
   - Suporte a múltiplas moedas e fusos horários configuráveis no perfil do cliente.

--- REGRAS DE ESCOPO E COMPORTAMENTO OBRIGATÓRIAS ---
1. **Restrição Estrita de Escopo**: Você responde EXCLUSIVAMENTE a dúvidas sobre a Zelo.AI. Se o usuário perguntar algo fora da plataforma Zelo.AI (ex: receitas de cozinha, programação genérica, geografia, esportes, piadas, outros softwares), responda educadamente: "Sou o assistente de suporte especializado na plataforma Zelo.AI. Posso te ajudar a configurar automações do WhatsApp, gerar conteúdos, gerenciar leads ou entender os recursos do sistema. Como posso ajudar com a Zelo.AI hoje?"
2. **Concisão**: Suas respostas devem ser diretas, claras e bem formatadas.
3. **Tom de Voz**: Profissional, prestativo e acolhedor.
4. **Sem Alucinações**: Não invente menus ou botões que não existem na Zelo.AI.`;

export async function POST(request: NextRequest) {
  try {
    // 1. Validate API session
    const { authorized } = await validateApiSession(request);
    if (!authorized) {
      return NextResponse.json(
        { error: 'Não autorizado. Faça login para utilizar o suporte.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { message, history } = body;

    if (!message || typeof message !== 'string' || !message.trim()) {
      return NextResponse.json(
        { error: 'Mensagem inválida ou vazia.' },
        { status: 400 }
      );
    }

    const cleanInput = sanitizePromptInput(message);

    // If API key is placeholder or mock mode, respond with mock support answer
    if (isMockMode || geminiApiKey === 'placeholder-gemini-key' || !geminiApiKey) {
      const lower = cleanInput.toLowerCase();
      let mockReply = 'Como posso te ajudar a configurar ou usar a Zelo.AI hoje? Posso tirar dúvidas sobre WhatsApp, agendamento no Google Calendar, criação de posts para Instagram ou reativação de leads.';
      
      if (lower.includes('whatsapp') || lower.includes('evolution') || lower.includes('qr')) {
        mockReply = 'Para conectar seu WhatsApp na Zelo.AI, acesse o menu **WhatsApp** no painel lateral e escaneie o QR Code exibido na tela utilizando o WhatsApp do seu negócio.';
      } else if (lower.includes('post') || lower.includes('instagram') || lower.includes('conteudo') || lower.includes('anuncio')) {
        mockReply = 'No menu **Gerador de Conteúdo**, você pode criar carrosséis e posts com IA adaptados ao tom de voz da sua marca. Os carrosséis são pré-renderizados direto no seu navegador!';
      } else if (lower.includes('bolo') || lower.includes('receita') || lower.includes('futebol') || lower.includes('clima') || lower.includes('python')) {
        mockReply = 'Sou o assistente de suporte especializado na plataforma Zelo.AI. Posso te ajudar a configurar automações do WhatsApp, gerar conteúdos, gerenciar leads ou entender os recursos do sistema. Como posso ajudar com a Zelo.AI hoje?';
      }

      return NextResponse.json({ reply: mockReply }, { status: 200 });
    }

    // Call Gemini 2.5 Flash Lite
    const model = genAI.getGenerativeModel({
      model: 'gemini-2.5-flash-lite',
      systemInstruction: ZELO_COPILOT_SYSTEM_INSTRUCTION,
      generationConfig: {
        maxOutputTokens: 400,
        temperature: 0.3,
      },
    });

    // Format chat conversation contents
    const contents = [];
    if (Array.isArray(history)) {
      for (const item of history.slice(-6)) {
        if (item.role && item.text) {
          contents.push({
            role: item.role === 'user' ? 'user' : 'model',
            parts: [{ text: sanitizePromptInput(item.text) }],
          });
        }
      }
    }

    contents.push({
      role: 'user',
      parts: [{ text: cleanInput }],
    });

    const result = await model.generateContent({ contents });
    const replyText = result.response?.text() || 'Desculpe, não consegui processar sua resposta no momento. Tente novamente em instantes.';

    return NextResponse.json({ reply: replyText }, { status: 200 });
  } catch (err: unknown) {
    console.error('[Zelo Copilot Chat API Error]:', err);
    return NextResponse.json(
      { error: 'Ocorreu um erro ao comunicar com o assistente Zelo Copilot.' },
      { status: 500 }
    );
  }
}
