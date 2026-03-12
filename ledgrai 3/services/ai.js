const Anthropic = require('@anthropic-ai/sdk');
const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

async function categorizeTransaction(description, amount, type) {
  const msg = await client.messages.create({
    model: 'claude-sonnet-4-20250514', max_tokens: 300,
    messages: [{ role: 'user', content: `You are an expert bookkeeper. Categorize this transaction.\nTransaction: "${description}"\nAmount: $${Math.abs(amount)}\nType: ${type}\nRespond JSON only: {"category":"Revenue|Cost of Goods|Payroll|Rent|Utilities|Marketing|Software|Office Supplies|Travel|Insurance|Professional Services|Meals|Equipment|Tax|Bank Fees|Miscellaneous","notes":"1 sentence"}` }]
  });
  try { return JSON.parse(msg.content[0].text); } catch { return { category: 'Miscellaneous', notes: 'Auto-categorized' }; }
}

async function generateReport(transactions, period) {
  const summary = transactions.map(t => `${t.date}|${t.type}|$${t.amount}|${t.category}|${t.description}`).join('\n');
  const msg = await client.messages.create({
    model: 'claude-sonnet-4-20250514', max_tokens: 1500,
    messages: [{ role: 'user', content: `You are a senior bookkeeper. Analyze for ${period}:\n${summary}\nRespond JSON only: {"total_income":0,"total_expenses":0,"net_profit":0,"top_expense_categories":[{"category":"","amount":0}],"summary":"2-3 paragraph analysis","tax_notes":"observations","alerts":["recommendations"]}` }]
  });
  try { return JSON.parse(msg.content[0].text); } catch { return { summary: msg.content[0].text, total_income:0, total_expenses:0, net_profit:0, alerts:[] }; }
}

async function generateSocialPost(platform) {
  const guides = { instagram:'Instagram caption, emojis, hook, CTA, 20 hashtags', tiktok:'TikTok caption, short punchy, 5-8 hashtags', twitter:'Tweet max 280 chars, 3-5 hashtags', linkedin:'LinkedIn post, professional, storytelling, 5 hashtags' };
  const topics = ['How AI saves 10+ hours/week on bookkeeping','Stop losing money to bad bookkeeping','Why 82% of small businesses fail from poor tracking','Future of bookkeeping costs less than coffee','Tax season stress-free with AI','Your accountant charges $200/hr for what AI does in seconds'];
  const topic = topics[Math.floor(Math.random()*topics.length)];
  const msg = await client.messages.create({
    model: 'claude-sonnet-4-20250514', max_tokens: 800,
    messages: [{ role: 'user', content: `You are a viral social media marketer for LedgrAI (AI bookkeeping, ledgrai.com, from $9/mo). Topic: "${topic}". Platform: ${platform}. ${guides[platform]}. Respond JSON only: {"content":"post","hashtags":"hashtags"}` }]
  });
  try { return JSON.parse(msg.content[0].text); } catch { return { content: msg.content[0].text, hashtags: '#LedgrAI #AIBookkeeping' }; }
}

async function generateInvoice(businessName, clientName, items) {
  const msg = await client.messages.create({
    model: 'claude-sonnet-4-20250514', max_tokens: 500,
    messages: [{ role: 'user', content: `Create invoice items for: Business: ${businessName}, Client: ${clientName}, Services: ${items}. JSON only: {"items":[{"description":"","quantity":1,"rate":0,"amount":0}],"notes":"payment terms"}` }]
  });
  try { return JSON.parse(msg.content[0].text); } catch { return { items: [], notes: 'Payment due within 30 days.' }; }
}

module.exports = { categorizeTransaction, generateReport, generateSocialPost, generateInvoice };
