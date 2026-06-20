import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { extractBrandRuleFromDiff } from '@/lib/ai-agent';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { postId, editedDraft } = body;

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

    const client = post.clients;
    if (!client) {
      return NextResponse.json({ error: 'Associated client not found.' }, { status: 404 });
    }

    const originalDraft = post.content_draft;

    // 2. Run active feedback loop to extract stylistic rules from changes
    const newRule = await extractBrandRuleFromDiff(originalDraft, editedDraft, client.name);

    if (newRule) {
      console.log(`[Content Loop] Extracted new writing rule: "${newRule}"`);
      // Keep last 10 rules to prevent context bloat
      const currentRules = client.feedback_rules || [];
      const updatedRules = [...currentRules, `Regra de Estilo: ${newRule}`].slice(-10);

      await supabaseAdmin
        .from('clients')
        .update({ feedback_rules: updatedRules })
        .eq('id', client.id);
    }

    // 3. Update the post draft and mark as approved
    const { data: updatedPost, error: updateErr } = await supabaseAdmin
      .from('instagram_posts')
      .update({
        content_draft: editedDraft,
        status: 'approved', // auto approve on edit
      })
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
