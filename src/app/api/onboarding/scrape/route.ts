import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { validateApiSession, isSafeUrl, sanitizePromptInput } from '@/lib/security';

const apiKey = process.env.GEMINI_API_KEY || 'mock-gemini-api-key';
const genAI = new GoogleGenerativeAI(apiKey);

function cleanHtml(html: string): string {
  let text = html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, ' ')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  
  if (text.length > 8000) {
    text = text.substring(0, 8000) + '...';
  }
  return text;
}

export async function POST(request: NextRequest) {
  try {
    // 0. Session Auth Check (Rule 3)
    const { authorized } = await validateApiSession(request);
    if (!authorized) {
      return NextResponse.json({ error: 'Não autorizado. Faça login para continuar.' }, { status: 401 });
    }

    const { url, nicho, clientId } = await request.json();

    if (!clientId) {
      return NextResponse.json({ error: 'Client ID is required.' }, { status: 400 });
    }

    // Verify client exists
    const { data: client, error: clientErr } = await supabaseAdmin
      .from('clients')
      .select('id, name')
      .eq('id', clientId)
      .single();

    if (clientErr || !client) {
      return NextResponse.json({ error: 'Client not found.' }, { status: 404 });
    }

    let scrapedText = '';
    let urlScraped = false;

    if (url && typeof url === 'string' && url.trim().length > 0) {
      // 0.5 SSRF Validation (Rule 4)
      const ssrfCheck = isSafeUrl(url.trim());
      if (!ssrfCheck.safe) {
        return NextResponse.json(
          { error: `URL bloqueada por segurança (SSRF): ${ssrfCheck.reason}` },
          { status: 400 }
        );
      }

      try {
        console.log(`[Scraper] Fetching site: ${url}`);
        const response = await fetch(url, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
          },
          next: { revalidate: 0 },
          signal: AbortSignal.timeout(10000) // 10s timeout
        });
        if (response.ok) {
          const html = await response.text();
          scrapedText = cleanHtml(html);
          urlScraped = true;
          console.log(`[Scraper] Successfully scraped ${scrapedText.length} chars via fetch`);
        }
      } catch (fetchErr) {
        console.warn('[Scraper] Direct fetch failed, trying Playwright:', fetchErr);
        
        try {
          const { chromium } = await import('@playwright/test');
          const browser = await chromium.launch({
            headless: true,
            args: ['--no-sandbox', '--disable-setuid-sandbox']
          });
          const context = await browser.newContext({
            userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
          });
          const page = await context.newPage();
          await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 12000 });
          const html = await page.content();
          await browser.close();
          scrapedText = cleanHtml(html);
          urlScraped = true;
          console.log(`[Scraper] Successfully scraped ${scrapedText.length} chars via Playwright`);
        } catch (pwErr) {
          console.error('[Scraper] Playwright fallback also failed:', pwErr);
        }
      }
    }

    if (!apiKey || apiKey === 'mock-gemini-api-key') {
      console.warn('[Scraper] Gemini API key is missing. Returning mock onboarding data.');
      return NextResponse.json(getMockOnboardingData(client.name, nicho));
    }

    const model = genAI.getGenerativeModel({
      model: 'gemini-2.5-flash-lite',
      generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 1500 },
    });

    const safeScrapedText = sanitizePromptInput(scrapedText);
    const safeClientName = sanitizePromptInput(client.name);
    const safeNicho = sanitizePromptInput(nicho);

    const prompt = `
Você é o assistente de Onboarding da plataforma Zelo.AI.
Sua missão é ler as informações coletadas do site de um novo cliente (se houver) e do nicho de atuação selecionado, e gerar as configurações iniciais do chatbot de WhatsApp e base de conhecimento.

DADOS RECEBIDOS:
- Nome sugerido do cliente: "${safeClientName}"
- Nicho de atuação: "${safeNicho}"
- URL do site: "${url || 'Não informado'}"
- Texto extraído do site (pode ser vazio se não foi possível ler): 
"""
${safeScrapedText}
"""

INSTRUÇÕES DE GERAÇÃO:
1. **Nome:** Confirme o nome da empresa ou ajuste conforme encontrado no site.
2. **Descrição da Marca (brand_description):** Escreva uma descrição profissional e vendedora de 2 a 3 parágrafos sobre a empresa, seus serviços, especialidades e diferenciais. Esse texto será usado pelo bot para entender a empresa.
3. **Identidade Visual e Estratégica (brand_identity):**
   - Escolha cores (primary, secondary, background) adequadas para a identidade visual.
   - Extraia o endereço físico e horários de atendimento do texto do site (se houver).
   - Selecione um Tom de Voz ("Profissional", "Acolhedor", "Descontraído", "Sofisticado" ou "Focado em Vendas").
   - Identifique ou sugira a **Oferta Carro-Chefe** principal do negócio (ex: "Harmonização Facial", "Invisalign", "Consultoria Tributária").
   - Identifique ou sugira a principal **Dor do Cliente** ideal (ex: "Desconforto com estética facial", "Insegurança com o sorriso", "Medo de autuações fiscais").
   - Sugira o **Objetivo de Conversão** primário (ex: "Agendamento de consulta de avaliação", "Solicitação de orçamento via WhatsApp").
4. **FAQ (faq):**
   - Sugira entre 3 e 5 perguntas frequentes com respostas completas e polidas em português.

Você DEVE retornar estritamente um JSON no seguinte formato:
{
  "name": "Nome da Empresa",
  "brand_description": "Descrição detalhada da marca...",
  "brand_identity": {
    "colors": {
      "primary": "cor em hex (ex: #10b981)",
      "secondary": "cor em hex",
      "background": "cor em hex"
    },
    "tone": "Profissional | Acolhedor | Descontraído | Sofisticado | Focado em Vendas",
    "address": "Endereço físico ou vazio",
    "working_hours": "Horários de atendimento ou vazio",
    "oferta_carro_chefe": "Principal serviço ou produto vendido",
    "dor_cliente": "Principal dor ou necessidade resolvida do cliente",
    "objetivo_conversao": "Objetivo de conversão principal"
  },
  "faq": [
    {
      "question": "Pergunta frequente 1?",
      "answer": "Resposta polida e direta."
    }
  ]
}
`;

    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const data = JSON.parse(text);

    return NextResponse.json({
      success: true,
      urlScraped,
      data
    });

  } catch (error) {
    console.error('Onboarding scrape error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

function getMockOnboardingData(clientName: string, nicho: string) {
  const isEstetica = nicho === 'estetica';
  const isOdonto = nicho === 'odontologia';
  const isImob = nicho === 'imobiliaria';
  const isAdv = nicho === 'advocacia';

  let brandDesc = `A ${clientName} é uma referência no segmento de ${nicho}, oferecendo soluções personalizadas para seus clientes. Nosso compromisso é com a excelência, ética e satisfação em cada etapa do atendimento.`;
  const address = 'Av. Paulista, 1000 - Bela Vista, São Paulo - SP';
  const hours = 'Segunda a Sexta das 09:00 às 18:00, Sábados das 09:00 às 13:00';
  let tone = 'Profissional';
  let primary = '#6366f1';
  let secondary = '#4f46e5';
  const background = '#0f172a';

  const faq = [
    { question: 'Como faço para agendar uma consulta?', answer: 'Você pode agendar diretamente por aqui no WhatsApp ou escolhendo uma opção de horário disponível em nossa agenda integrada!' },
    { question: 'Quais as formas de pagamento aceitas?', answer: 'Aceitamos dinheiro, PIX, cartões de débito e crédito (com opção de parcelamento sob consulta).' },
    { question: 'Onde vocês ficam localizados?', answer: 'Nosso endereço é Av. Paulista, 1000 - Bela Vista, São Paulo - SP. Venha nos visitar!' }
  ];

  if (isEstetica) {
    brandDesc = `A ${clientName} é uma clínica de estética avançada e bem-estar dedicada a realçar a beleza natural de cada cliente. Combinamos tecnologia de ponta e profissionais qualificados para oferecer procedimentos faciais e corporais sob medida, promovendo rejuvenescimento e saúde da pele.`;
    tone = 'Acolhedor';
    primary = '#ec4899';
    secondary = '#db2777';
    faq.push({ question: 'Os procedimentos estéticos causam dor?', answer: 'A maioria dos nossos tratamentos é minimamente invasiva e muito confortável. Para procedimentos mais sensíveis, utilizamos anestésicos tópicos para garantir seu total conforto.' });
    faq.push({ question: 'Preciso passar por uma avaliação antes do tratamento?', answer: 'Sim! Toda jornada na nossa clínica começa com uma avaliação estética individual para entender suas queixas e indicar o melhor protocolo para você.' });
  } else if (isOdonto) {
    brandDesc = `A ${clientName} é um consultório odontológico moderno focado em saúde bucal integrada, prevenção e estética do sorriso. Contamos com especialistas em implantes, ortodontia, clareamento e atendimento de urgência, tudo em um ambiente seguro e acolhedor.`;
    tone = 'Profissional';
    primary = '#0ea5e9';
    secondary = '#0284c7';
    faq.push({ question: 'Vocês atendem planos de saúde ou convênios?', answer: 'Atendemos diversos convênios odontológicos de renome. Entre em contato informando a sua carteirinha para validarmos a cobertura!' });
    faq.push({ question: 'O que fazer em caso de dor de dente ou urgência?', answer: 'Entre em contato imediatamente! Reservamos horários específicos na nossa agenda diária para atender emergências o mais rápido possível.' });
  } else if (isImob) {
    brandDesc = `A ${clientName} é uma imobiliária especializada na compra, venda e locação de imóveis residenciais e comerciais de médio e alto padrão. Facilitamos toda a burocracia imobiliária com transparência e segurança jurídica para que você encontre o imóvel dos seus sonhos.`;
    tone = 'Focado em Vendas';
    primary = '#f97316';
    secondary = '#ea580c';
    faq.push({ question: 'Como agendar uma visita a um imóvel?', answer: 'Basta nos informar o código ou link do imóvel de seu interesse e o melhor dia/horário. Nós organizamos a agenda do corretor para te acompanhar!' });
    faq.push({ question: 'Vocês fazem simulação de financiamento bancário?', answer: 'Sim! Somos correspondentes bancários credenciados e fazemos simulações completas nos principais bancos para encontrar a menor taxa de juros para você.' });
  } else if (isAdv) {
    brandDesc = `A ${clientName} é um escritório de advocacia focado na excelência jurídica e no atendimento humanizado. Atuamos com dedicação e agilidade para defender os interesses de nossos clientes em áreas como direito civil, família, trabalhista e empresarial.`;
    tone = 'Sofisticado';
    primary = '#b45309';
    secondary = '#78350f';
    faq.push({ question: 'Como funciona a consulta jurídica inicial?', answer: 'Nossa consulta inicial serve para analisar seu caso detalhadamente, estudar os documentos e planejar a melhor estratégia jurídica. Pode ser presencial ou online.' });
    faq.push({ question: 'Quais documentos preciso trazer para o meu caso?', answer: 'Depende da área, mas geralmente solicitamos RG, CPF, comprovante de residência e todos os documentos relacionados ao fato (contratos, conversas, holerites, etc.).' });
  }

  return {
    success: true,
    urlScraped: false,
    data: {
      name: clientName,
      brand_description: brandDesc,
      brand_identity: {
        colors: { primary, secondary, background },
        tone,
        address,
        working_hours: hours
      },
      faq
    }
  };
}
