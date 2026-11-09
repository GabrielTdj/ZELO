import { runGrowthAdsFunnelAgent } from '../src/lib/growth-ads-agent';

async function testGrowthAdsFunnelAgent() {
  console.log('--- TESTING GROWTH ADS & FUNNEL AGENT (AGENTE 2) ---');

  const mockClientId = 'mock-client-123';
  const result = await runGrowthAdsFunnelAgent(mockClientId);

  console.log('Analysis Result Summary:');
  console.log('Success:', result.success);
  console.log('Client ID:', result.client_id);
  console.log('Conversion Rates:', JSON.stringify(result.conversion_rates, null, 2));
  console.log('Funnel Bottlenecks:', JSON.stringify(result.funnel_bottlenecks, null, 2));
  console.log('Top Performing UTMs:', JSON.stringify(result.top_performing_utms, null, 2));
  console.log('New Ad Copies:', JSON.stringify(result.new_ad_copies, null, 2));
  console.log('Budget Allocation Recommendations:', JSON.stringify(result.budget_allocation_recommendations, null, 2));
  console.log('Learning Registered:', result.learning_registered);

  // Verification Assertions
  if (!result.success) throw new Error('Result success is false');
  if (!result.conversion_rates) throw new Error('Missing conversion_rates');
  if (result.conversion_rates.captured_to_qualified === undefined) throw new Error('Missing captured_to_qualified');
  if (result.conversion_rates.qualified_to_scheduled === undefined) throw new Error('Missing qualified_to_scheduled');
  if (!Array.isArray(result.funnel_bottlenecks)) throw new Error('funnel_bottlenecks is not array');
  if (!Array.isArray(result.top_performing_utms)) throw new Error('top_performing_utms is not array');
  if (result.new_ad_copies.headlines.length !== 3) throw new Error(`Expected 3 headlines, got ${result.new_ad_copies.headlines.length}`);
  if (result.new_ad_copies.descriptions.length !== 2) throw new Error(`Expected 2 descriptions, got ${result.new_ad_copies.descriptions.length}`);
  if (!result.new_ad_copies.positioning.includes('próxima ação')) throw new Error('Positioning mismatch');
  if (result.new_ad_copies.roi_comparison.zelo_cost !== 'not_calculated') throw new Error('Unverified ROI claim was emitted');
  if (result.new_ad_copies.evidence_status !== 'simulated') throw new Error('Draft evidence status mismatch');

  console.log('✅ ALL GROWTH ADS & FUNNEL AGENT ASSERTIONS PASSED SUCCESSFULLY!');
}

testGrowthAdsFunnelAgent().catch((err) => {
  console.error('❌ Growth Ads Agent Test Failed:', err);
  process.exit(1);
});
