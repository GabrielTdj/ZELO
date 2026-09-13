import { test, expect, request as playwrightRequest } from '@playwright/test';

const clientId = 'mock-client-123';

test.describe('Content Generation, Update & Render', () => {
  test('Test 5.1: Call content generation for target client and verify status 200', async ({ request }) => {
    const res = await request.post('/api/content/generate', {
      data: { clientId, postType: 'carousel' }
    });

    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.post).toBeTruthy();
  });

  test('Test 5.2: Verify output JSON contains slides array, caption, and draft/review status', async ({ request }) => {
    const res = await request.post('/api/content/generate', {
      data: { clientId, postType: 'carousel' }
    });

    const body = await res.json();
    const post = body.post;
    expect(post).toBeTruthy();

    const draft = post.content_draft;
    expect(Array.isArray(draft.slides)).toBe(true);
    expect(typeof draft.caption).toBe('string');
    expect(['draft', 'manual_review', 'approved']).toContain(post.status);
  });

  test('Test 5.3: Verify score evaluation metadata is returned', async ({ request }) => {
    const res = await request.post('/api/content/generate', {
      data: { clientId, postType: 'carousel' }
    });

    const body = await res.json();
    const review = body.review;
    expect(typeof review.score).toBe('number');
    expect(typeof review.feedback).toBe('string');
  });

  test('Test 5.4: Verify post is stored in database', async ({ request }) => {
    const res = await request.post('/api/content/generate', {
      data: { clientId, postType: 'carousel' }
    });

    const body = await res.json();
    const post = body.post;
    expect(post?.id).toBeTruthy();

    const dbRes = await request.get('/api/mock-db?table=instagram_posts');
    const dbData = await dbRes.json();
    const storedPosts = dbData.data || [];

    const found = storedPosts.find((p: any) => p.id === post.id);
    expect(found).toBeTruthy();
  });

  test('Test 5.5: Call generation with missing or invalid client ID and verify 400 or 404', async ({ request }) => {
    const resMissing = await request.post('/api/content/generate', {
      data: { postType: 'carousel' }
    });
    expect(resMissing.status()).toBe(400);

    const resInvalid = await request.post('/api/content/generate', {
      data: { clientId: 'non-existent-client-id', postType: 'carousel' }
    });
    expect(resInvalid.status()).toBe(404);
  });

  test('Test 6.1: Update draft content and verify success status', async ({ request }) => {
    const editedDraft = {
      slides: [
        { slideNumber: 1, title: 'Título Editado', body: 'Conteúdo Editado' }
      ],
      caption: 'Legenda editada pelo cliente.'
    };

    const res = await request.post('/api/content/update', {
      data: { postId: 'mock-post-1', editedDraft },
      timeout: 60000
    });

    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
    expect(body.post.content_draft.caption).toBe('Legenda editada pelo cliente.');
  });

  test('Test 6.2: A local edit does not invent or activate a brand rule without real AI evidence', async ({ request }) => {
    const clientRes = await request.get('/api/mock-db?table=clients');
    const clientData = await clientRes.json();
    const clients = clientData.data || [];
    if (clients.length > 0) {
      clients[0].feedback_rules = [];
      await request.post('/api/mock-db', {
        data: { table: 'clients', data: clients }
      });
    }
    await request.post('/api/mock-db', { data: { table: 'memory_review_queue', data: [] } });

    const editedDraft = {
      slides: [
        { slideNumber: 1, title: 'Título Diferente', body: 'Corpo Diferente' }
      ],
      caption: 'Legenda com regras alteradas.'
    };

    const res = await request.post('/api/content/update', {
      data: { postId: 'mock-post-1', editedDraft },
      timeout: 60000
    });


    const body = await res.json();
    expect(body.newRuleExtracted).toBeNull();

    const checkRes = await request.get('/api/mock-db?table=memory_review_queue');
    const checkData = await checkRes.json();
    const candidates = checkData.data || [];
    expect(candidates.some((candidate: any) => candidate.candidate_type === 'tone_rule')).toBe(false);
    const refreshedClients = (await (await request.get('/api/mock-db?table=clients')).json()).data || [];
    expect(refreshedClients[0].feedback_rules).toEqual([]);
  });

  test('Test 6.3: Render slide image and verify image/png header', async ({ request }) => {
    const res = await request.get('/api/content/render?postId=mock-post-1&slideIndex=0', {
      headers: { Accept: 'image/png' }
    });

    expect(res.status()).toBe(200);
    const contentType = res.headers()['content-type'];
    expect(contentType).toContain('image/png');
    expect(res.headers()['cache-control']).toBe('private, no-store');
    expect(res.headers()['x-zelo-render-status']).toBe('simulated');
  });

  test('Test 6.3.1: Render never shares an authorized image or error response through cache', async ({ request, baseURL }) => {
    const originalProfiles = (await (await request.get('/api/mock-db?table=user_profiles')).json()).data;
    const originalPosts = (await (await request.get('/api/mock-db?table=instagram_posts')).json()).data;
    const ownerPost = originalPosts.find((post: any) => post.id === 'mock-post-1');
    const ownerPostWithImage = {
      ...ownerPost,
      content_draft: {
        ...ownerPost.content_draft,
        rendered_slides: ['iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='],
      },
    };

    await request.post('/api/mock-db', { data: { table: 'user_profiles', data: [...originalProfiles, {
      id: 'mock-user-render-tenant-b', client_id: 'mock-client-render-tenant-b', role: 'user',
    }] } });
    await request.post('/api/mock-db', { data: { table: 'instagram_posts', data: originalPosts.map((post: any) => post.id === ownerPost.id ? ownerPostWithImage : post) } });

    const tenantB = await playwrightRequest.newContext({
      baseURL,
      extraHTTPHeaders: { 'x-zelo-test-user-id': 'mock-user-render-tenant-b' },
    });
    const anonymous = await playwrightRequest.newContext({
      baseURL,
      extraHTTPHeaders: {},
      storageState: { cookies: [], origins: [] },
    });
    try {
      const owner = await request.get('/api/content/render?postId=mock-post-1&slideIndex=0');
      expect(owner.status()).toBe(200);
      expect(owner.headers()['cache-control']).toBe('private, no-store');
      expect(owner.headers()['content-type']).toContain('image/png');

      const crossTenant = await tenantB.get('/api/content/render?postId=mock-post-1&slideIndex=0');
      expect(crossTenant.status()).toBe(404);
      expect(crossTenant.headers()['cache-control']).toBe('private, no-store');

      const unauthenticated = await anonymous.get('/api/content/render?postId=mock-post-1&slideIndex=0');
      expect(unauthenticated.status()).toBe(401);
      expect(unauthenticated.headers()['cache-control']).toBe('private, no-store');
    } finally {
      await tenantB.dispose();
      await anonymous.dispose();
      await request.post('/api/mock-db', { data: { table: 'user_profiles', data: originalProfiles } });
      await request.post('/api/mock-db', { data: { table: 'instagram_posts', data: originalPosts } });
    }
  });

  test('Test 6.4: An explicit simulation is identified and is never cached as rendered output', async ({ request }) => {
    const postsRes = await request.get('/api/mock-db?table=instagram_posts');
    const postsData = await postsRes.json();
    const posts = postsData.data || [];
    const post = posts.find((p: any) => p.id === 'mock-post-1');
    if (post && post.content_draft) {
      post.content_draft.rendered_slides = null;
      await request.post('/api/mock-db', {
        data: { table: 'instagram_posts', data: posts }
      });
    }

    const res = await request.get('/api/content/render?postId=mock-post-1&slideIndex=0');
    expect(res.status()).toBe(200);
    expect(res.headers()['x-zelo-render-status']).toBe('simulated');

    const verifyRes = await request.get('/api/mock-db?table=instagram_posts');
    const verifyData = await verifyRes.json();
    const verifiedPosts = verifyData.data || [];
    const verifiedPost = verifiedPosts.find((p: any) => p.id === 'mock-post-1');
    expect(verifiedPost?.content_draft?.rendered_slides).toBeNull();
  });

  test('Test 6.5: Verify invalid rendering request parameters return 400 or 404', async ({ request }) => {
    const resMissing = await request.get('/api/content/render?slideIndex=0');
    expect(resMissing.status()).toBe(400);

    const resInvalidPost = await request.get('/api/content/render?postId=invalid-post-id&slideIndex=0');
    expect(resInvalidPost.status()).toBe(404);

    const resOutOfBounds = await request.get('/api/content/render?postId=mock-post-1&slideIndex=99');
    expect(resOutOfBounds.status()).toBe(400);
  });
});
