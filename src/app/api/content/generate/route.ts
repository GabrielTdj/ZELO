import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { generatePost, reviewPost } from '@/lib/ai-agent';
import { renderSlidesToPngBase64 } from '@/lib/renderer';
import { validateApiSession } from '@/lib/security';

export async function POST(request: NextRequest) {
  try {
    // 0. Session Auth Check (Rule 3)
    const { authorized } = await validateApiSession(request);
    if (!authorized) {
      return NextResponse.json({ error: 'Não autorizado. Faça login para continuar.' }, { status: 401 });
    }

    const body = await request.json();
    const { clientId, postType = 'carousel' } = body;

    if (!clientId) {
      return NextResponse.json({ error: 'Client ID is required.' }, { status: 400 });
    }

    // 1. Fetch Client Details
    const { data: client, error: clientErr } = await supabaseAdmin
      .from('clients')
      .select('id, name, brand_description, brand_identity, feedback_rules')
      .eq('id', clientId)
      .single();

    if (clientErr || !client) {
      console.error('Error fetching client details:', clientErr);
      return NextResponse.json({ error: 'Client not found.' }, { status: 404 });
    }

    // 2. Generate content
    const contentDraft = await generatePost(client, postType);

    // 3. Review content
    const review = await reviewPost(contentDraft, client);

    const isApproved = review.score >= 80;
    const postStatus = isApproved ? 'manual_review' : 'draft';

    // 3.5 Pre-render slides in Base64
    try {
      console.log(`Pre-rendering slides during generation for client "${client.name}"...`);
      const renderedSlides = await renderSlidesToPngBase64(contentDraft, client.name);
      contentDraft.rendered_slides = renderedSlides;
    } catch (renderErr) {
      console.error('Error pre-rendering slides during generation:', renderErr);
    }

    // 4. Save to Database
    const { data: newPost, error: postErr } = await supabaseAdmin
      .from('instagram_posts')
      .insert({
        client_id: clientId,
        post_type: postType,
        content_draft: contentDraft,
        review_score: review.score,
        review_feedback: review.feedback,
        status: postStatus,
      })
      .select()
      .single();

    if (postErr || !newPost) {
      console.error('Error saving post to DB:', postErr);
      return NextResponse.json({ error: 'Failed to save generated post.' }, { status: 500 });
    }

    // 4.5 Notify client of the generated draft via WhatsApp Zero-UI
    try {
      const { notifyClientOfPostDraft } = await import('@/lib/whatsapp-notifier');
      // Execute asynchronously to avoid blocking the main API response
      notifyClientOfPostDraft(clientId, newPost).catch((err) => {
        console.error('Failed to send WhatsApp draft notification:', err);
      });
    } catch (notifierErr) {
      console.error('Error importing or calling whatsapp-notifier:', notifierErr);
    }

    // 5. Feedback loop: If rejected (score < 80), update client's feedback_rules
    if (!isApproved && review.feedback) {
      // Summarize feedback rule to be concise
      const ruleText = `Evitar em futuras gerações: ${review.feedback.substring(0, 150)}... (Ref: Post #${newPost.id})`;
      const updatedRules = [...(client.feedback_rules || []), ruleText];

      await supabaseAdmin
        .from('clients')
        .update({ feedback_rules: updatedRules })
        .eq('id', clientId);
    }

    return NextResponse.json({
      success: true,
      post: newPost,
      approved: isApproved,
      review,
    });

  } catch (error) {
    console.error('Content generation API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
