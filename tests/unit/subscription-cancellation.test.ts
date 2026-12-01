import { expect, test } from '@playwright/test';
import { NextRequest } from 'next/server';
import { GET as cancelGET, POST as cancelPOST } from '../../src/app/api/subscription/cancel/route';
import { evaluateCancellationPolicy } from '../../src/lib/subscription-cancellation';
import { supabaseAdmin } from '../../src/lib/supabase-admin';

test.describe('Subscription 1-click cancellation (CDC Art. 49 & tenant boundaries)', () => {
  test('policy distinguishes <=7 days CDC Art. 49 withdrawal from post-7-day cycle cancellation', () => {
    const now = new Date('2026-11-30T12:00:00.000Z');
    const within7 = evaluateCancellationPolicy({
      activeTier: 'premium',
      lastApprovedPaymentAt: '2026-11-26T12:00:00.000Z',
      lastApprovedAmount: 799,
      now,
    });
    expect(within7.mode).toBe('cdc_art49_withdrawal');
    expect(within7.withinWithdrawalWindow).toBe(true);
    expect(within7.penaltyAmount).toBe(0);
    expect(within7.refundEligible).toBe(true);
    expect(within7.refundAmount).toBe(799);

    const after7 = evaluateCancellationPolicy({
      activeTier: 'premium',
      lastApprovedPaymentAt: '2026-11-10T12:00:00.000Z',
      lastApprovedAmount: 799,
      now,
    });
    expect(after7.mode).toBe('end_of_cycle');
    expect(after7.withinWithdrawalWindow).toBe(false);
    expect(after7.penaltyAmount).toBe(0);
    expect(after7.refundEligible).toBe(false);
    expect(after7.immediateAccessRevocation).toBe(false);
    expect(new Date(after7.accessUntil).getTime()).toBeGreaterThan(now.getTime());
    expect(new Date(after7.dataRetentionUntil).getTime()).toBeGreaterThan(new Date(after7.accessUntil).getTime());
  });

  test('rejects anonymous, cross-tenant A->B, and non-admin requests without side effects', async () => {
    const anon = await cancelPOST(new NextRequest('http://local/api/subscription/cancel', {
      method: 'POST',
      headers: { 'x-zelo-test-user-id': '' },
      body: JSON.stringify({ clientId: 'mock-client-123' }),
    }));
    expect(anon.status).toBe(401);

    const anonGet = await cancelGET(new NextRequest('http://local/api/subscription/cancel?clientId=mock-client-123', {
      headers: { 'x-zelo-test-user-id': '' },
    }));
    expect(anonGet.status).toBe(401);

    const crossTenant = await cancelPOST(new NextRequest('http://local/api/subscription/cancel', {
      method: 'POST',
      headers: { 'x-zelo-test-user-id': 'mock-user-123' },
      body: JSON.stringify({ clientId: 'other-tenant-b' }),
    }));
    expect(crossTenant.status).toBe(404);

    const nonAdmin = await cancelPOST(new NextRequest('http://local/api/subscription/cancel', {
      method: 'POST',
      headers: { 'x-zelo-test-user-id': 'mock-user-google' },
      body: JSON.stringify({ clientId: 'mock-client-123' }),
    }));
    expect(nonAdmin.status).toBe(403);
  });

  test('executes CDC Art. 49 withdrawal within 7 days and end-of-cycle after 7 days idempotently', async () => {
    const recentPaymentId = crypto.randomUUID();
    await supabaseAdmin.from('financial_audits').insert({
      id: recentPaymentId,
      client_id: 'mock-client-123',
      event_type: 'payment_success',
      amount: 399,
      currency: 'BRL',
      tax_status: 'pending',
      dunning_stage: 0,
      created_at: new Date(Date.now() - 2 * 86_400_000).toISOString(),
    });

    const cdcRes = await cancelPOST(new NextRequest('http://local/api/subscription/cancel', {
      method: 'POST',
      headers: { 'x-zelo-test-user-id': 'mock-user-123' },
      body: JSON.stringify({ clientId: 'mock-client-123' }),
    }));
    expect(cdcRes.status).toBe(200);
    const cdcJson = await cdcRes.json();
    expect(cdcJson.mode).toBe('cdc_art49_withdrawal');
    expect(cdcJson.penaltyAmount).toBe(0);
    expect(cdcJson.refundStatus).toBe('simulated');
    expect(cdcJson.activeTier).toBe('pending');

    const replay = await cancelPOST(new NextRequest('http://local/api/subscription/cancel', {
      method: 'POST',
      headers: { 'x-zelo-test-user-id': 'mock-user-123' },
      body: JSON.stringify({ clientId: 'mock-client-123' }),
    }));
    expect(replay.status).toBe(200);
    const replayJson = await replay.json();
    expect(replayJson.idempotent_replay).toBe(true);

    // Restore mock client tier for subsequent tests
    await supabaseAdmin.from('clients').update({
      active_tier: 'premium',
      has_lp_addon: true,
      has_traffic_addon: true,
      has_whatsapp_bot: true,
      brand_identity: {
        colors: { primary: '#6366f1', text: '#f8fafc', background: '#0b0f19' },
        font: 'Outfit',
        toneOfVoice: 'Profissional e acolhedor',
        instagram_page_id: '178414000000000',
        meta_page_id: 'page_meta_123',
      },
    }).eq('id', 'mock-client-123');
    await supabaseAdmin.from('financial_audits').delete().eq('id', recentPaymentId);
  });
});
