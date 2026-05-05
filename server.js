import express from 'express';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import Anthropic from '@anthropic-ai/sdk';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;
const DATA_DIR = join(__dirname, 'data');
const DATA_FILE = join(DATA_DIR, 'performance.json');

app.use(express.json());
app.use(express.static(join(__dirname, 'client', 'dist')));

if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });

function readData() {
  if (!existsSync(DATA_FILE)) {
    writeFileSync(DATA_FILE, '[]');
    return [];
  }
  try {
    return JSON.parse(readFileSync(DATA_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function writeData(data) {
  writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    anthropic: !!process.env.ANTHROPIC_API_KEY,
    asana: !!process.env.ASANA_ACCESS_TOKEN,
  });
});

app.get('/api/performance', (req, res) => {
  res.json(readData());
});

app.post('/api/performance', (req, res) => {
  const data = readData();
  const entry = {
    id: Date.now().toString(),
    createdAt: new Date().toISOString(),
    ...req.body,
  };
  data.unshift(entry);
  writeData(data);
  res.json(entry);
});

app.delete('/api/performance/:id', (req, res) => {
  const data = readData();
  writeData(data.filter((e) => e.id !== req.params.id));
  res.json({ success: true });
});

app.post('/api/suggestions', async (req, res) => {
  const { entry, asanaTasks = [] } = req.body;

  if (!process.env.ANTHROPIC_API_KEY) {
    return res.status(500).json({ error: 'ANTHROPIC_API_KEY not configured' });
  }

  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  const tasksContext = asanaTasks
    .slice(0, 8)
    .map((t) => `- ${t.name}${t.due_on ? ` (due ${t.due_on})` : ''}`)
    .join('\n');

  const prompt = `You are a senior content strategist for Rokt, the global leader in ecommerce, unlocking real-time relevance in the Transaction Moment.

Brand voice rules:
- Professional but engaging, data-driven, customer-obsessed
- Active voice always — no passive constructions
- No em dashes, no emojis
- Never use: "dive into", "unleash", "game-changing", "revolutionize", "cutting-edge", "delve", "landscape", "unlock"
- Audience is the hero, not Rokt — lead with their outcomes, not our features
- LinkedIn tone: professional, thought-provoking, grounded in data

CONTENT ENTRY:
Type: ${entry.contentType}
Title: ${entry.title}
${entry.url ? `URL: ${entry.url}` : ''}
Published: ${entry.publishDate || 'Not specified'}
Impressions: ${entry.impressions || 'N/A'}
Clicks: ${entry.clicks || 'N/A'}
CTR: ${entry.ctr ? entry.ctr + '%' : 'N/A'}
Engagement Rate: ${entry.engagementRate ? entry.engagementRate + '%' : 'N/A'}
${entry.spend ? `Spend: $${entry.spend}` : ''}
${entry.conversions ? `Conversions: ${entry.conversions}` : ''}
Notes: ${entry.additionalNotes || 'None'}

${tasksContext ? `UPCOMING ASANA TASKS (for cross-promotion context):\n${tasksContext}` : ''}

Return strictly valid JSON with no markdown fences and no commentary outside the JSON. Use this exact shape:
{
  "performanceSummary": "string",
  "linkedinPosts": [
    { "variant": "string", "hook": "string", "body": "string", "cta": "string" }
  ],
  "amReposts": [
    { "persona": "string", "intro": "string", "talkingPoints": ["string"], "suggestedCaption": "string" }
  ],
  "optimizationSuggestions": [
    { "area": "string", "insight": "string", "recommendation": "string" }
  ],
  "nextContentIdeas": [
    { "title": "string", "type": "string", "rationale": "string" }
  ]
}

Return exactly 3 linkedinPosts, 2 amReposts, 3 optimizationSuggestions, 2 nextContentIdeas.`;

  try {
    const message = await client.messages.create({
      model: 'claude-opus-4-6',
      max_tokens: 4096,
      system:
        'You are a senior content strategist for Rokt. Return strictly valid JSON only — no markdown fences, no text before or after the JSON object.',
      messages: [{ role: 'user', content: prompt }],
    });

    const text = message.content[0].text.trim();
    const cleaned = text
      .replace(/^```json\n?/, '')
      .replace(/^```\n?/, '')
      .replace(/\n?```$/, '')
      .trim();
    const suggestions = JSON.parse(cleaned);
    res.json(suggestions);
  } catch (err) {
    console.error('Suggestions error:', err);
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/asana/tasks', async (req, res) => {
  if (!process.env.ASANA_ACCESS_TOKEN) {
    return res.status(500).json({ error: 'ASANA_ACCESS_TOKEN not configured' });
  }

  const headers = {
    Authorization: `Bearer ${process.env.ASANA_ACCESS_TOKEN}`,
    Accept: 'application/json',
  };

  const fields = 'name,notes,due_on,assignee.name,completed,permalink_url';
  let url;

  if (process.env.ASANA_PROJECT_ID) {
    url = `https://app.asana.com/api/1.0/tasks?project=${process.env.ASANA_PROJECT_ID}&completed_since=now&opt_fields=${fields}`;
  } else if (process.env.ASANA_WORKSPACE_ID) {
    url = `https://app.asana.com/api/1.0/tasks?workspace=${process.env.ASANA_WORKSPACE_ID}&assignee=me&completed_since=now&opt_fields=${fields}`;
  } else {
    return res
      .status(400)
      .json({ error: 'Set ASANA_PROJECT_ID or ASANA_WORKSPACE_ID in .env' });
  }

  try {
    const response = await fetch(url, { headers });
    const data = await response.json();
    if (data.errors) {
      return res
        .status(400)
        .json({ error: data.errors[0]?.message || 'Asana API error' });
    }
    res.json((data.data || []).filter((t) => !t.completed));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('*', (req, res) => {
  const indexPath = join(__dirname, 'client', 'dist', 'index.html');
  if (existsSync(indexPath)) {
    res.sendFile(indexPath);
  } else {
    res.status(503).json({
      error: 'Client not built. Run: npm run setup',
    });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Rokt Performance Hub running at http://0.0.0.0:${PORT}`);
});
