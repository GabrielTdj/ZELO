import { test, expect } from '@playwright/test';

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

  test('Test 6.2: Verify update extracts brand rules from text revisions', async ({ request }) => {
    const clientRes = await request.get('/api/mock-db?table=clients');
    const clientData = await clientRes.json();
    const clients = clientData.data || [];
    if (clients.length > 0) {
      clients[0].feedback_rules = [];
      await request.post('/api/mock-db', {
        data: { table: 'clients', data: clients }
      });
    }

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
    expect(body.newRuleExtracted).toBeTruthy();

    const checkRes = await request.get('/api/mock-db?table=clients');
    const checkData = await checkRes.json();
    const updatedClients = checkData.data || [];

    const updatedRules = updatedClients[0]?.feedback_rules || [];
    const hasExtractedRule = updatedRules.some((r: string) => r.includes('Regra de Estilo:'));
    expect(hasExtractedRule).toBe(true);
  });

  test('Test 6.3: Render slide image and verify image/png header', async ({ request }) => {
    const res = await request.get('/api/content/render?postId=mock-post-1&slideIndex=0', {
      headers: { Accept: 'image/png' }
    });

    expect(res.status()).toBe(200);
    const contentType = res.headers()['content-type'];
    expect(contentType).toContain('image/png');
  });

  test('Test 6.4: Render slide with cache-miss to check on-the-fly Puppeteer page generation', async ({ request }) => {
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

    const verifyRes = await request.get('/api/mock-db?table=instagram_posts');
    const verifyData = await verifyRes.json();
    const verifiedPosts = verifyData.data || [];
    const verifiedPost = verifiedPosts.find((p: any) => p.id === 'mock-post-1');
    expect(verifiedPost?.content_draft?.rendered_slides?.length).toBeGreaterThan(0);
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
