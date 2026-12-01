import crypto from 'node:crypto';
import { expect, test } from '@playwright/test';
import { NextRequest } from 'next/server';
import { GET as lpReviewGET, POST as lpReviewPOST } from '../../src/app/api/landing-page/review/route';
import { supabaseAdmin } from '../../src/lib/supabase-admin';

test.describe('Landing Page review & tenant isolation', () => {
  test('rejects anonymous, cross-tenant A->B, non-admin approval, and incomplete evidence', async () => {
    const anonGet = await lpReviewGET(new NextRequest('http://local/api/landing-page/review?clientId=mock-client-123', {
      headers: { 'x-zelo-test-user-id': '' },
    }));
    expect(anonGet.status).toBe(401);

    const anonPost = await lpReviewPOST(new NextRequest('http://local/api/landing-page/review', {
      method: 'POST',
      headers: { 'x-zelo-test-user-id': '' },
      body: JSON.stringify({ clientId: 'mock-client-123', action: 'submit_evidence' }),
    }));
    expect(anonPost.status).toBe(401);

    const crossTenant = await lpReviewPOST(new NextRequest('http://local/api/landing-page/review', {
      method: 'POST',
      headers: { 'x-zelo-test-user-id': 'mock-user-123' },
      body: JSON.stringify({ clientId: 'other-tenant-b', action: 'submit_evidence' }),
    }));
    expect(crossTenant.status).toBe(404);

    // Ensure LP draft exists for mock-client-123 and client has LP unlocked
    await supabaseAdmin.from('clients').update({ active_tier: 'premium', has_lp_addon: true }).eq('id', 'mock-client-123');
    const lpId = crypto.randomUUID();
    await supabaseAdmin.from('landing_pages').insert({
      id: lpId,
      client_id: 'mock-client-123',
      headline: 'Rascunho auditado',
      subheadline: 'Texto neutro',
      sections: {},
      cta_destination: 'whatsapp',
      is_published: false,
      claim_review_status: 'pending',
    });

    const missingEvidence = await lpReviewPOST(new NextRequest('http://local/api/landing-page/review', {
      method: 'POST',
      headers: { 'x-zelo-test-user-id': 'mock-user-google' },
      body: JSON.stringify({
        clientId: 'mock-client-123',
        action: 'submit_evidence',
        claimEvidence: { source: 'CRM interno' },
      }),
    }));
    expect(missingEvidence.status).toBe(400);

    const ownerApprove = await lpReviewPOST(new NextRequest('http://local/api/landing-page/review', {
      method: 'POST',
      headers: { 'x-zelo-test-user-id': 'mock-user-google' },
      body: JSON.stringify({
        clientId: 'mock-client-123',
        action: 'approve',
      }),
    }));
    expect(ownerApprove.status).toBe(403);
  });

  test('allows evidence submission and admin approval/rejection/unpublish', async () => {
    await supabaseAdmin.from('clients').update({ active_tier: 'premium', has_lp_addon: true }).eq('id', 'mock-client-123');

    const evidence = {
      source: 'Relatório Supabase local',
      period: 'Nov 2026',
      sample: '32 agendamentos',
      method: 'Contagem direta sem dedução externa',
      authorization: 'Autorizado pelo proprietário',
    };

    const submitRes = await lpReviewPOST(new NextRequest('http://local/api/landing-page/review', {
      method: 'POST',
      headers: { 'x-zelo-test-user-id': 'mock-user-google' },
      body: JSON.stringify({
        clientId: 'mock-client-123',
        action: 'submit_evidence',
        claimEvidence: evidence,
      }),
    }));
    expect(submitRes.status).toBe(200);
    const submitJson = await submitRes.json();
    expect(submitJson.landingPage.claim_review_status).toBe('pending');
    expect(submitJson.landingPage.is_published).toBe(false);

    const approveRes = await lpReviewPOST(new NextRequest('http://local/api/landing-page/review', {
      method: 'POST',
      headers: { 'x-zelo-test-user-id': 'mock-user-123' },
      body: JSON.stringify({
        clientId: 'mock-client-123',
        action: 'approve',
      }),
    }));
    expect(approveRes.status).toBe(200);
    const approveJson = await approveRes.json();
    expect(approveJson.landingPage.claim_review_status).toBe('approved');
    expect(approveJson.landingPage.is_published).toBe(true);
    expect(approveJson.publicPath).toContain('/lp/');

    const rejectRes = await lpReviewPOST(new NextRequest('http://local/api/landing-page/review', {
      method: 'POST',
      headers: { 'x-zelo-test-user-id': 'mock-user-123' },
      body: JSON.stringify({
        clientId: 'mock-client-123',
        action: 'reject',
      }),
    }));
    expect(rejectRes.status).toBe(200);
    const rejectJson = await rejectRes.json();
    expect(rejectJson.landingPage.claim_review_status).toBe('rejected');
    expect(rejectJson.landingPage.is_published).toBe(false);
  });
});
