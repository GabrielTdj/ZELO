// Test script for AI post generation and review harness
// Run with: npx tsx scratch/test-ai-generation.ts

import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' }); // Load Next.js local env variables

import { generatePost, reviewPost } from '../src/lib/ai-agent';

async function testPipeline() {
  console.log('--- STARTING AI PIPELINE TEST ---');
  
  const mockClient = {
    name: 'Clinica Derme Estética',
    brand_description: 'Clínica de estética avançada focada em tratamentos de pele não invasivos. Tom de voz empático, sofisticado e científico.',
    brand_identity: {
      colors: {
        primary: '#ec4899',
        text: '#ffffff',
        background: '#0f172a'
      }
    },
    feedback_rules: [
      'Não usar jargões excessivamente formais.',
      'Sempre incluir um CTA incentivando a agendar avaliação no link da bio.'
    ]
  };

  console.log('\n1. Generating Post Copy...');
  const post = await generatePost(mockClient, 'carousel');
  console.log('Generated Post Content Draft:');
  console.log(JSON.stringify(post, null, 2));

  console.log('\n2. Running Review Harness...');
  const review = await reviewPost(post, mockClient);
  console.log('Review Results:');
  console.log(JSON.stringify(review, null, 2));

  console.log('\n3. Decision Logic:');
  if (review.score >= 80) {
    console.log('✅ APPROVED (Score >= 80). Ready for publishing!');
  } else {
    console.log('❌ REJECTED (Score < 80). Needs revision feedback.');
  }

  console.log('\n--- AI PIPELINE TEST COMPLETED ---');
}

testPipeline().catch(console.error);
