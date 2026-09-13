import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { generatePost, reviewPost } from '@/lib/ai-agent';
import { renderSlidesToPngBase64 } from '@/lib/renderer';
import { authorizeTenant, validateApiSession } from '@/lib/security';
import { queueMemoryCandidate } from '@/lib/memory-quarantine';

export async function POST(request: NextRequest) {
  try {
    // 0. Session Auth Check (Rule 3)
    const { authorized, profile } = await validateApiSession(request);
    if (!authorized || !profile) {
      return NextResponse.json({ error: 'Não autorizado. Faça login para continuar.' }, { status: 401 });
    }

    const body = await request.json();
    const { clientId, postType = 'carousel' } = body;

    if (!clientId) {
      return NextResponse.json({ error: 'Client ID is required.' }, { status: 400 });
    }
    const tenant = authorizeTenant(profile, clientId);
    if (!tenant.authorized) return NextResponse.json({ error: 'Client not found.' }, { status: 404 });
    const authorizedClientId = tenant.clientId;

    // 1. Fetch Client Details
    const { data: client, error: clientErr } = await supabaseAdmin
      .from('clients')
      .select('id, name, brand_description, brand_identity, feedback_rules')
      .eq('id', authorizedClientId)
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

    // 3.5 Pre-render slides before persistence. A rendering failure must not create a post that
    // appears complete with a placeholder image.
    console.log(`Pre-rendering slides during generation for client "${client.name}"...`);
    const renderResult = await renderSlidesToPngBase64(contentDraft, client.name);
    if (renderResult.status === 'failed') {
      return NextResponse.json({ error: 'Failed to render generated post.', render: renderResult }, { status: 503 });
    }
    contentDraft.rendered_slides = renderResult.slides;
    contentDraft.rendered_slides_status = renderResult.status;

    // 4. Save to Database
    const { data: newPost, error: postErr } = await supabaseAdmin
      .from('instagram_posts')
      .insert({
        client_id: authorizedClientId,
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
      notifyClientOfPostDraft(authorizedClientId, newPost).catch((err) => {
        console.error('Failed to send WhatsApp draft notification:', err);
      });
    } catch (notifierErr) {
      console.error('Error importing or calling whatsapp-notifier:', notifierErr);
    }

    // 5. Feedback loop: If rejected (score < 80), update client's feedback_rules
    if (!isApproved && review.feedback) {
      // Summarize feedback rule to be concise
      const ruleText = `Evitar em futuras gerações: ${review.feedback.substring(0, 150)}... (Ref: Post #${newPost.id})`;
      await queueMemoryCandidate({
        clientId: authorizedClientId,
        type: 'tone_rule',
        source: 'content_review_model',
        content: { rule: ruleText },
      });
    }

    return NextResponse.json({
      success: true,
      post: newPost,
      approved: isApproved,
      review,
      render: { status: renderResult.status },
    });

  } catch (error) {
    console.error('Content generation API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
