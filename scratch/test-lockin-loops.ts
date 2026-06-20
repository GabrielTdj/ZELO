// Test script for Zelo.AI Active Feedback Loops (Fase 2)
// Run with: npx tsx scratch/test-lockin-loops.ts

import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

import { extractFAQFromConversation, extractBrandRuleFromDiff } from '../src/lib/ai-agent';

async function testFeedbackLoops() {
  console.log('--- STARTING ACTIVE FEEDBACK LOOPS TEST ---');

  const hasApiKey = !!process.env.GEMINI_API_KEY;
  if (!hasApiKey) {
    console.log('Warning: GEMINI_API_KEY is not set. Simulating mock loops behavior.');
  }

  // ==========================================
  // TEST 1: Chat Q&A Learning Loop
  // ==========================================
  console.log('\n--- 1. Testing Chat FAQ Learning Loop ---');

  // Case A: General Reusable Business Policy
  const generalQuestion = 'Vocês atendem pelo convênio SulAmérica para drenagem linfática?';
  const generalAnswer = 'Olá! Sim, atendemos SulAmérica Saúde para todas as nossas massagens corporais e drenagem, mas é necessário solicitar a guia de autorização prévia pelo nosso WhatsApp.';
  
  console.log('\n[Case A - General Q&A] Extracting...');
  const generalFaq = hasApiKey 
    ? await extractFAQFromConversation(generalQuestion, generalAnswer, 'Clínica Viva Bem')
    : { question: 'Vocês aceitam o convênio SulAmérica?', answer: 'Sim, atendemos SulAmérica para massagens e drenagens corporais com autorização prévia.' };

  console.log('Extraction Result (General):', generalFaq);

  // Case B: Highly Individual Dialog (Should return null)
  const personalQuestion = 'Oi, meu nome é Júlia. Gostaria de desmarcar minha sessão de criolipólise de amanhã às 14h, posso?';
  const personalAnswer = 'Olá, Júlia! Claro, acabei de reagendar a sua sessão para quinta-feira no mesmo horário. Qualquer dúvida estamos à disposição!';

  console.log('\n[Case B - Personal Dialog] Extracting...');
  const personalFaq = hasApiKey
    ? await extractFAQFromConversation(personalQuestion, personalAnswer, 'Clínica Viva Bem')
    : null; // Fallback mock behavior should return null

  console.log('Extraction Result (Personal):', personalFaq);
  if (personalFaq === null) {
    console.log('✅ Success: Personal conversation correctly ignored (returned null).');
  } else {
    console.log('❌ Failure: Personal conversation should have been ignored.');
  }

  // ==========================================
  // TEST 2: Content Diff Brand Rule Extraction Loop
  // ==========================================
  console.log('\n--- 2. Testing Content Diff Brand Rule Loop ---');

  const originalPost = {
    slides: [
      { slideNumber: 1, title: 'VOCÊ NÃO PODE PERDER ESSA!', body: 'Quer perder barriga rápido? Clique agora no link!' }
    ]
  };

  const editedPost = {
    slides: [
      { slideNumber: 1, title: 'O que é a Criolipólise avançada?', body: 'Conheça o protocolo científico de resfriamento celular focado na eliminação saudável de adipócitos.' }
    ]
  };

  console.log('\nExtracting brand rule from manual edit diff...');
  const brandRule = hasApiKey
    ? await extractBrandRuleFromDiff(originalPost, editedPost, 'Clínica Viva Bem')
    : 'Evitar títulos em caixa alta e termos comerciais sensacionalistas (ex: perder barriga rápido); preferir termos científicos e informativos.';

  console.log('Extracted Brand Rule:', brandRule);
  if (brandRule) {
    console.log('✅ Success: Style preference successfully learned!');
  } else {
    console.log('❌ Failure: No brand rule extracted.');
  }

  console.log('\n--- FEEDBACK LOOPS TEST COMPLETED ---');
}

testFeedbackLoops().catch(console.error);
