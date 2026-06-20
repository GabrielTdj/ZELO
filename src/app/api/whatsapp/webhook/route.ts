import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { getCalendarBusySlots, createCalendarEvent } from '@/lib/google-calendar';
import { runChatAgent } from '@/lib/ai-agent';

// Webhook endpoint: /api/whatsapp/webhook?slug=client-slug
export async function POST(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const clientSlug = searchParams.get('slug');

  if (!clientSlug) {
    return NextResponse.json({ error: 'Client slug query parameter is required.' }, { status: 400 });
  }

  try {
    const payload = await request.json();
    console.log('Received WhatsApp Webhook Payload:', JSON.stringify(payload, null, 2));

    // 1. Parse Evolution API structure
    // Standard Evolution API text message structure
    const data = payload.data;
    if (!data) {
      return NextResponse.json({ message: 'Ignore: No data envelope found.' }, { status: 200 });
    }

    const isGroup = data.key?.remoteJid?.includes('@g.us');
    if (isGroup) {
      return NextResponse.json({ message: 'Ignore: Group message.' }, { status: 200 });
    }

    // Early check for fromMe is deferred after fetching chat session state

    // Extract phone number (e.g. 5511999999999@s.whatsapp.net -> 5511999999999)
    const remoteJid = data.key?.remoteJid || '';
    const leadPhone = remoteJid.replace('@s.whatsapp.net', '');

    if (!leadPhone) {
      return NextResponse.json({ error: 'Could not resolve lead phone.' }, { status: 400 });
    }

    // Extract text content
    const messageText = data.message?.conversation || 
                        data.message?.extendedTextMessage?.text || 
                        data.message?.imageMessage?.caption || 
                        '';

    if (!messageText) {
      return NextResponse.json({ message: 'Ignore: Empty message content.' }, { status: 200 });
    }

    // 2. Fetch Client Info
    const { data: client, error: clientErr } = await supabaseAdmin
      .from('clients')
      .select('id, name, brand_description, brand_identity, google_calendar_id')
      .eq('slug', clientSlug)
      .single();

    if (clientErr || !client) {
      console.error('Error fetching client for slug:', clientSlug, clientErr);
      return NextResponse.json({ error: 'Client not found.' }, { status: 404 });
    }

    // 3. Fetch or Create Chat Session
    let { data: session, error: sessionErr } = await supabaseAdmin
      .from('chat_sessions')
      .select('*')
      .eq('client_id', client.id)
      .eq('lead_phone', leadPhone)
      .single();

    if (sessionErr && sessionErr.code !== 'PGRST116') { // PGRST116 is not found
      console.error('Error fetching session:', sessionErr);
      return NextResponse.json({ error: 'Database session error.' }, { status: 500 });
    }

    if (!session) {
      const { data: newSession, error: createErr } = await supabaseAdmin
        .from('chat_sessions')
        .insert({
          client_id: client.id,
          lead_phone: leadPhone,
          history: [],
          state: { status: 'qualifying', leadPhone }
        })
        .select()
        .single();

      if (createErr || !newSession) {
        console.error('Error creating session:', createErr);
        return NextResponse.json({ error: 'Failed to create chat session.' }, { status: 500 });
      }
      session = newSession;
    }

    // 3.1 Handle human clerk response learning loop (if message is fromMe and session is escalated)
    const fromMe = data.key?.fromMe;
    if (fromMe) {
      if (session && session.state?.status === 'escalated') {
        const history = session.history || [];
        const lastUserMsg = [...history].reverse().find((msg) => msg.role === 'user');

        if (lastUserMsg && lastUserMsg.text) {
          const { extractFAQFromConversation } = await import('@/lib/ai-agent');
          const faq = await extractFAQFromConversation(lastUserMsg.text, messageText, client.name);

          if (faq) {
            await supabaseAdmin.from('faq_base').insert({
              client_id: client.id,
              question: faq.question,
              answer: faq.answer,
            });
            console.log(`[FAQ Loop] Extracted new FAQ: ${faq.question}`);
          }
        }

        const updatedHistory = [...history, { role: 'model', text: messageText }].slice(-20);
        const updatedState = { ...session.state, status: 'qualifying' };

        await supabaseAdmin
          .from('chat_sessions')
          .update({
            history: updatedHistory,
            state: updatedState,
            updated_at: new Date().toISOString(),
          })
          .eq('id', session.id);

        return NextResponse.json(
          { success: true, message: 'Un-escalated chat session and processed learning loop.' },
          { status: 200 }
        );
      }
      return NextResponse.json({ message: 'Ignore: Message sent by self.' }, { status: 200 });
    }

    // 4. Fetch busy slots for scheduling
    let busySlots: { start: string; end: string }[] = [];
    if (client.google_calendar_id) {
      const timeMin = new Date();
      const timeMax = new Date();
      timeMax.setDate(timeMax.getDate() + 3); // check next 3 days
      busySlots = await getCalendarBusySlots(client.google_calendar_id, timeMin, timeMax);
    }

    // 4.1 Fetch Client FAQs from Database for RAG context
    const { data: faqs } = await supabaseAdmin
      .from('faq_base')
      .select('question, answer')
      .eq('client_id', client.id);

    const faqList = faqs || [];

    // 5. Run the Chat Agent
    const history = session.history || [];
    const chatState = session.state || { status: 'qualifying', leadPhone };

    const agentResult = await runChatAgent(
      client,
      history,
      chatState,
      messageText,
      busySlots,
      faqList
    );

    // 6. Handle agent actions (escalation or booking creation)
    let googleEventId: string | null | undefined;

    if (agentResult.action === 'create_booking' && agentResult.booking && client.google_calendar_id) {
      try {
        const start = new Date(agentResult.booking.start);
        const end = new Date(agentResult.booking.end);

        const googleEvent = await createCalendarEvent(client.google_calendar_id, {
          summary: `Consulta - ${agentResult.newState.leadName || 'Lead WhatsApp'}`,
          description: `Agendado automaticamente pelo bot de IA.\nMotivo: ${agentResult.newState.reason || 'Não informado'}\nTelefone: ${leadPhone}`,
          startTime: start,
          endTime: end,
        });

        googleEventId = googleEvent.id;

        // Save to calendar_events table
        await supabaseAdmin
          .from('calendar_events')
          .insert({
            client_id: client.id,
            lead_name: agentResult.newState.leadName || 'Lead WhatsApp',
            lead_phone: leadPhone,
            start_time: start.toISOString(),
            end_time: end.toISOString(),
            google_event_id: googleEventId,
            status: 'scheduled',
          });

      } catch (calError) {
        console.error('Error creating Google Calendar booking:', calError);
        agentResult.reply = 'Desculpe, tive um problema ao salvar seu horário no calendário. Mas o atendente irá te ajudar em breve!';
        agentResult.newState.status = 'escalated';
        agentResult.action = 'escalate';
      }
    }

    // Update history
    const updatedHistory = [
      ...history,
      { role: 'user', text: messageText },
      { role: 'model', text: agentResult.reply }
    ].slice(-20); // Keep last 20 messages to keep context window reasonable

    // Save updated session to Supabase
    await supabaseAdmin
      .from('chat_sessions')
      .update({
        history: updatedHistory,
        state: agentResult.newState,
        updated_at: new Date().toISOString()
      })
      .eq('id', session.id);

    // 7. Reply back via Evolution API
    const evoUrl = process.env.EVOLUTION_API_URL;
    const evoKey = process.env.EVOLUTION_API_KEY;
    const instanceName = payload.instance || 'default';

    if (evoUrl && evoKey) {
      const sendUrl = `${evoUrl}/message/sendText/${instanceName}`;
      try {
        const sendResponse = await fetch(sendUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'apikey': evoKey,
          },
          body: JSON.stringify({
            number: leadPhone,
            options: {
              delay: 1000,
              presence: 'composing',
            },
            textMessage: {
              text: agentResult.reply,
            },
          }),
        });

        if (!sendResponse.ok) {
          const errText = await sendResponse.text();
          console.error(`Evolution API responded with error status ${sendResponse.status}:`, errText);
        }
      } catch (sendError) {
        console.error('Failed to send response back through Evolution API:', sendError);
      }
    } else {
      console.log(`[WhatsApp Simulation] Reply to ${leadPhone}: "${agentResult.reply}"`);
    }

    return NextResponse.json({
      success: true,
      reply: agentResult.reply,
      status: agentResult.newState.status,
      action: agentResult.action,
    }, { status: 200 });

  } catch (error) {
    console.error('Webhook error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
