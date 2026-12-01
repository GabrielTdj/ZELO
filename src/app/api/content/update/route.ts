import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase-admin';
import { extractBrandRuleFromDiff } from '@/lib/ai-agent';
import { renderSlidesToPngBase64 } from '@/lib/renderer';
import { authorizeTenant, validateApiSession, isSafeUrl } from '@/lib/security';
import { queueMemoryCandidate } from '@/lib/memory-quarantine';

// Helper to upload Base64 slides to Supabase Storage bucket 'content-slides'
async function processAndUploadSlides(slides: string[], id: string): Promise<string[]> {
  const publicUrls: string[] = [];
  for (let i = 0; i < slides.length; i++) {
    const slide = slides[i];
    if (typeof slide === 'string' && (slide.startsWith('http://') || slide.startsWith('https://'))) {
      const { safe } = isSafeUrl(slide);
      if (safe) {
        publicUrls.push(slide);
      }
      continue;
    }

    const base64Data = typeof slide === 'string' ? slide.replace(/^data:image\/\w+;base64,/, '') : '';
    const buffer = Buffer.from(base64Data, 'base64');
    const filePath = `posts/${id}/slide_${i + 1}_${Date.now()}.png`;

    const { error: uploadErr } = await supabaseAdmin
      .storage
      .from('content-slides')
      .upload(filePath, buffer, {
        contentType: 'image/png',
        upsert: true,
      });

    if (uploadErr) {
      console.error(`[Storage Upload] Error uploading slide ${i + 1} for post ${id}:`, uploadErr);
    }

    const { data: urlData } = supabaseAdmin
      .storage
      .from('content-slides')
      .getPublicUrl(filePath);

    if (urlData?.publicUrl) {
      const { safe } = isSafeUrl(urlData.publicUrl);
      if (safe) {
        publicUrls.push(urlData.publicUrl);
      } else {
        throw new Error('URL pública do slide bloqueada pela política SSRF.');
      }
    }
  }
  return publicUrls;
}

export async function POST(request: NextRequest) {
  try {
    // 0. Session Auth Check (Rule 3)
    const { authorized, profile } = await validateApiSession(request);
    if (!authorized || !profile) {
      return NextResponse.json({ error: 'Não autorizado. Faça login para continuar.' }, { status: 401 });
    }

    const body = await request.json();
    const { postId, editedDraft, scheduledAt, clientRenderedSlides } = body;

    if (!postId || !editedDraft) {
      return NextResponse.json({ error: 'postId and editedDraft are required.' }, { status: 400 });
    }

    // 1. Fetch original post and client details
    const { data: post, error: postErr } = await supabaseAdmin
      .from('instagram_posts')
      .select('*, clients(*)')
      .eq('id', postId)
      .single();

    if (postErr || !post) {
      console.error('Error fetching post for update:', postErr);
      return NextResponse.json({ error: 'Post not found.' }, { status: 404 });
    }

    const tenant = authorizeTenant(profile, post.client_id);
    if (!tenant.authorized) return NextResponse.json({ error: 'Post not found.' }, { status: 404 });

    const client = post.clients;
    if (!client) {
      return NextResponse.json({ error: 'Associated client not found.' }, { status: 404 });
    }

    const originalDraft = post.content_draft;

    // 2. Run active feedback loop to extract stylistic rules from changes
    const newRule = await extractBrandRuleFromDiff(originalDraft, editedDraft, client.name);

    if (newRule) {
      console.log(`[Content Loop] Extracted new writing rule: "${newRule}"`);
      await queueMemoryCandidate({
        clientId: client.id,
        type: 'tone_rule',
        source: 'operator_content_diff',
        content: { rule: `Regra de Estilo: ${newRule}` },
      });
    }

    // 2.5 Pre-render slides & upload to Supabase Storage 'content-slides'
    let rawSlidesToUpload: string[] = [];
    let renderStatus: 'rendered' | 'simulated' = 'rendered';
    if (clientRenderedSlides && Array.isArray(clientRenderedSlides) && clientRenderedSlides.length > 0) {
      console.log(`[Content Update] Using client-rendered slides for post ${postId}`);
      rawSlidesToUpload = clientRenderedSlides;
    } else {
      console.log(`Pre-rendering slides during update for client "${client.name}"...`);
      const renderResult = await renderSlidesToPngBase64(editedDraft, client.name);
      if (renderResult.status === 'failed') {
        return NextResponse.json({ error: 'Failed to render updated post.', render: renderResult }, { status: 503 });
      }
      rawSlidesToUpload = renderResult.slides;
      renderStatus = renderResult.status;
    }

    if (renderStatus === 'rendered' && rawSlidesToUpload.length > 0) {
      const publicUrls = await processAndUploadSlides(rawSlidesToUpload, postId);
      editedDraft.rendered_slides = publicUrls;
    }
    editedDraft.rendered_slides_status = renderStatus;

    // 3. Update the post draft and mark as approved or scheduled
    const updatePayload: Record<string, unknown> = {
      content_draft: editedDraft,
    };
    if (renderStatus === 'simulated') {
      updatePayload.status = 'manual_review';
    } else if (scheduledAt) {
      updatePayload.scheduled_at = scheduledAt;
      updatePayload.status = 'scheduled';
    } else {
      updatePayload.status = 'approved'; // auto approve on edit
    }

    const { data: updatedPost, error: updateErr } = await supabaseAdmin
      .from('instagram_posts')
      .update(updatePayload)
      .eq('id', postId)
      .select()
      .single();

    if (updateErr || !updatedPost) {
      console.error('Error updating post:', updateErr);
      return NextResponse.json({ error: 'Failed to update post.' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      post: updatedPost,
      newRuleExtracted: newRule || null,
    }, { status: 200 });

  } catch (error) {
    console.error('Update content API error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
