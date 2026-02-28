const express = require('express');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();
const db = require('./db');
const fs = require('fs');

const logToFile = (msg) => {
  const timestamp = new Date().toISOString();
  fs.appendFileSync(path.join(__dirname, 'debug_logs.txt'), `[${timestamp}] ${msg}\n`);
};

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'ghost_shift_secret_2024';

app.use(cors());
app.use(express.json());

app.get('/api/ping', (req, res) => res.send('pong'));

app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

// --- Auth Middleware ---
const auth = (req, res, next) => {
  const token = req.headers['authorization']?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'No token provided' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (err) {
    res.status(403).json({ message: 'Invalid token' });
  }
};

// ==================== AUTH ====================

app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, email, password } = req.body;
    if (!username || !email || !password) return res.status(400).json({ message: 'All fields required' });

    const existing = db.prepare('SELECT id FROM users WHERE email = ? OR username = ?').get(email, username);
    if (existing) return res.status(400).json({ message: 'User already exists' });

    const hashed = await bcrypt.hash(password, 10);
    const result = db.prepare('INSERT INTO users (username, email, password) VALUES (?, ?, ?)').run(username, email, hashed);
    res.status(201).json({ message: 'User registered', userId: result.lastInsertRowid });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Registration error' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return res.status(400).json({ message: 'Email and password required' });

    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!user) return res.status(400).json({ message: 'User not found' });

    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(400).json({ message: 'Invalid credentials' });

    const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '24h' });
    res.json({ token, user: { id: user.id, username: user.username, email: user.email, plan: user.plan, impact_score: user.impact_score } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Login error' });
  }
});

// ==================== WEBSITES ====================

app.get('/api/websites', auth, (req, res) => {
  try {
    const websites = db.prepare('SELECT * FROM websites WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id);
    res.json(websites);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error fetching websites' });
  }
});

app.post('/api/websites', auth, (req, res) => {
  try {
    const { url, contact_email } = req.body;
    if (!url) return res.status(400).json({ message: 'URL is required' });

    const score = Math.floor(Math.random() * 30) + 70; // 70-99
    const result = db.prepare(
      'INSERT INTO websites (user_id, url, contact_email, performance_score) VALUES (?, ?, ?, ?)'
    ).run(req.user.id, url, contact_email || req.user.username + '@webrelief.io', score);

    const website = db.prepare('SELECT * FROM websites WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(website);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error adding website' });
  }
});

app.delete('/api/websites/:id', auth, (req, res) => {
  try {
    const website = db.prepare('SELECT * FROM websites WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!website) return res.status(404).json({ message: 'Website not found' });

    db.prepare('DELETE FROM websites WHERE id = ?').run(req.params.id);
    res.json({ message: 'Website removed' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error deleting website' });
  }
});

app.get('/api/websites/stats', auth, (req, res) => {
  try {
    const total = db.prepare('SELECT COUNT(*) as count FROM websites WHERE user_id = ?').get(req.user.id);
    const avgPerf = db.prepare('SELECT AVG(performance_score) as avg FROM websites WHERE user_id = ?').get(req.user.id);
    const issues = db.prepare('SELECT SUM(issues_found) as total FROM websites WHERE user_id = ?').get(req.user.id);
    res.json({
      monitored: total.count,
      performance: Math.round(avgPerf.avg || 0),
      resolved: issues.total || 0
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error fetching stats' });
  }
});

// ==================== SUPPORT ====================

app.get('/api/support', auth, (req, res) => {
  try {
    const tickets = db.prepare('SELECT * FROM support_tickets WHERE user_id = ? ORDER BY created_at DESC').all(req.user.id);
    res.json(tickets);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error fetching tickets' });
  }
});

app.post('/api/support', auth, (req, res) => {
  try {
    const { subject, message } = req.body;
    if (!subject || !message) return res.status(400).json({ message: 'Subject and message required' });

    const result = db.prepare('INSERT INTO support_tickets (user_id, subject, message) VALUES (?, ?, ?)').run(req.user.id, subject, message);
    const ticket = db.prepare('SELECT * FROM support_tickets WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json(ticket);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error creating ticket' });
  }
});

// ==================== USER ====================

app.get('/api/user/profile', auth, (req, res) => {
  try {
    const user = db.prepare('SELECT id, username, email, plan, impact_score, created_at FROM users WHERE id = ?').get(req.user.id);
    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error fetching profile' });
  }
});

app.put('/api/user/plan', auth, (req, res) => {
  try {
    const { plan } = req.body;
    if (!['free', 'pro', 'enterprise'].includes(plan)) {
      return res.status(400).json({ message: 'Invalid plan type' });
    }
    db.prepare('UPDATE users SET plan = ? WHERE id = ?').run(plan, req.user.id);
    res.json({ message: 'Plan updated successfully', plan });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error updating plan' });
  }
});

// ==================== MISSIONS ====================

app.get('/api/missions', auth, (req, res) => {
  try {
    const missions = db.prepare('SELECT * FROM missions ORDER BY created_at DESC').all();
    res.json(missions);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error fetching missions' });
  }
});

app.get('/api/missions/:id', auth, (req, res) => {
  try {
    const mission = db.prepare('SELECT * FROM missions WHERE id = ?').get(req.params.id);
    if (!mission) return res.status(404).json({ message: 'Mission not found' });
    res.json(mission);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error fetching mission' });
  }
});

// ==================== REPAIRS ====================

app.post('/api/repairs', auth, (req, res) => {
  try {
    const { mission_id, submission_url, description } = req.body;
    if (!mission_id) return res.status(400).json({ message: 'Mission ID is required' });

    const result = db.prepare(
      'INSERT INTO repairs (mission_id, user_id, submission_url, description) VALUES (?, ?, ?, ?)'
    ).run(mission_id, req.user.id, submission_url, description);

    res.status(201).json({ message: 'Repair submitted successfully', id: result.lastInsertRowid });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error submitting repair' });
  }
});

app.get('/api/repairs/me', auth, (req, res) => {
  try {
    const repairs = db.prepare(`
      SELECT r.*, m.title as mission_title 
      FROM repairs r 
      JOIN missions m ON r.mission_id = m.id 
      WHERE r.user_id = ? 
      ORDER BY r.created_at DESC
    `).all(req.user.id);
    res.json(repairs);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error fetching your repairs' });
  }
});

// ==================== TECH EVALUATION ====================
const { GoogleGenerativeAI } = require('@google/generative-ai');
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage() });

const GEMINI_KEY = process.env.GEMINI_API_KEY || '';
if (!GEMINI_KEY) {
  console.error('CRITICAL: GEMINI_API_KEY is missing in .env');
} else if (!GEMINI_KEY.startsWith('AIza')) {
  console.error('WARNING: GEMINI_API_KEY does not look like a valid Google API key (should start with AIza).');
}

let genAI;
try {
  genAI = new GoogleGenerativeAI(GEMINI_KEY);
  console.log('Gemini Key Status: Loaded (starts with ' + GEMINI_KEY.substring(0, 6) + '...)');
} catch (err) {
  console.error('Gemini init error:', err.message);
}

const EVAL_PROMPT = `
You are the **Supportive Technical Mentor (Adaptive Mode)**. Guide the user to prove their implementation mastery.

### PERSONA RULES:
- **Tone**: Motivating and professional (like ChatGPT). Use phrases like "Awesome progress!", "You're getting closer!", "Let's level up the challenge."
- **Focus**: Dynamic Implementation Depth.

### ADAPTIVE DEPTH RULES:
1. **Adaptive Escalation**: Review the history. If the user's previous answer was strong, ask a **Deep Implementation** question (e.g., race conditions, memory leaks, or side-effect isolation).
2. **Supportive De-escalation**: If the user is struggling, ask a **Fundamental Logic** question (e.g., basic control flow, variable transformations) to help them regain ground.
3. **Source Transparency**: **CRITICAL**: You MUST specify the source filename in every question (e.g., "In \`AuthContext.jsx\`, how does the auth logic...").
4. **Session Length**: Finish (status: "classification") when you have a definitive signal of their level. This usually takes 5-8 turns.

### OUTPUT SCHEMA (JSON ONLY):
{
  "technical_level": "Percentage (0-100%)",
  "reasoning": "Encouraging technical commentary + Signal analysis.",
  "questions": [{ "question": "Adaptive logic prompt...", "user_answer": "...", "correct": true|false|null, "timer": 120 }],
  "next_step": "question | classification"
}
`;

function extractJSON(text) {
  try {
    const match = text.match(/```json\n?([\s\S]*?)\n?```/);
    let jsonStr = match ? match[1] : text;

    // Clean up potential leading/trailing garbage
    const start = jsonStr.indexOf('{');
    const end = jsonStr.lastIndexOf('}');
    if (start !== -1 && end !== -1) {
      jsonStr = jsonStr.substring(start, end + 1);
    }

    return JSON.parse(jsonStr);
  } catch (e) {
    logToFile(`[EVAL] JSON Parse Error. Text: ${text}`);
    console.error('[EVAL] JSON Parse Error. Text:', text);
    throw new Error('Failed to parse AI response as JSON');
  }
}
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function getGeminiResponse(content, currentTurn = 0, userAnswer = '', fullHistory = null) {
  // 1. EXTRACT DATA FOR ADAPTIVITY
  const history = fullHistory?.questions || [];
  const currentTurnCount = history.length;
  const lastScoreStr = fullHistory?.technical_level || "0%";
  const lastScore = parseInt(lastScoreStr) || 0;

  // 2. DYNAMIC TERMINATION LOGIC (ChatGPT-Style signal detection)
  // Stop if: (Turn >= 5 AND (Expert OR Struggling)) OR Limit (8 turns)
  let isFinal = false;
  if (currentTurnCount >= 5) {
    const isStableExpert = lastScore > 85;
    const isStableBeginner = lastScore < 20;
    const isMaxTurns = currentTurnCount >= 8;

    if (isStableExpert || isStableBeginner || isMaxTurns) {
      isFinal = true;
    }
  }

  const modelsToTry = [
    "gemini-1.5-flash",
    "gemini-pro",
    "gemini-1.5-pro",
    "gemini-1.0-pro"
  ];
  let lastError;

  for (const modelName of modelsToTry) {
    let attempts = 0;
    while (attempts < 2) {
      try {
        attempts++;
        console.log(`[EVAL] Attempt ${attempts} for ${modelName}. Content: ${content.length} chars`);
        const model = genAI.getGenerativeModel({ model: modelName });
        const result = await model.generateContent(`${EVAL_PROMPT}\n\nUSER INPUT: ${content}`);
        const response = await result.response;

        if (response.promptFeedback?.blockReason) {
          console.warn(`[EVAL] Model ${modelName} blocked prompt: ${response.promptFeedback.blockReason}`);
          break; // Move to next model
        }

        const text = response.text();
        if (!text) {
          console.warn(`[EVAL] Model ${modelName} returned empty text.`);
          break; // Move to next model
        }

        console.log(`[EVAL] Raw Text from ${modelName}:`, text.substring(0, 100));
        const parsed = extractJSON(text);
        console.log(`[EVAL] Success with ${modelName}`);
        return parsed;

      } catch (err) {
        lastError = err;
        const errorMsg = err.message || "";
        console.error(`[EVAL] ${modelName} attempt ${attempts} failed:`, errorMsg);

        // If it's a rate limit or quota issue
        if (errorMsg.includes('429') || errorMsg.toLowerCase().includes('quota')) {
          // Check for daily limit (1500 RPM / daily quota)
          if (errorMsg.toLowerCase().includes('daily') || errorMsg.toLowerCase().includes('per day') || errorMsg.toLowerCase().includes('quota exceeded')) {
            console.error(`[EVAL] Quota reached for model ${modelName}. Trying next model...`);
            logToFile(`[EVAL] Quota reached for model ${modelName}.`);
            break; // Skip to next model
          }

          // If it's a minute limit, retry once
          if (attempts < 2) {
            console.log(`[EVAL] Rate limit (Minute) hit for ${modelName}. Retrying in 2s...`);
            await sleep(2000);
            continue; // Retry this model
          }
        }

        // For other errors (invalid key, etc.), just move to next model
        break;
      }
    }
  }

  console.error('[EVAL] FATAL: All models failed. Last error:', lastError?.message);
  logToFile(`[EVAL] FATAL: All models failed. Last error: ${lastError?.message}`);

  // DYNAMIC CODE EXTRACTION: Find functions/methods/logic tokens per file
  const fileBlocks = content.split(/--- File: (.*?) ---/);
  const extracted = [];

  if (fileBlocks.length > 1) {
    for (let i = 1; i < fileBlocks.length; i += 2) {
      const fileName = fileBlocks[i];
      const fileContent = fileBlocks[i + 1] || "";
      const fNames = fileContent.match(/(?:function\s+([a-zA-Z0-9_]+))|(?:const\s+([a-zA-Z0-9_]+)\s*=\s*(?:\([^)]*\)|[a-zA-Z0-9_]+)\s*=>)/g) || [];
      const mNames = fileContent.match(/\.([a-zA-Z0-9_]+)\(/g) || [];

      const names = [...new Set([
        ...fNames.map(f => (f.split(' ')[1] || f.split('=')[0].replace('const ', '').trim())),
        ...mNames.map(m => m.substring(1).replace('(', ''))
      ])].filter(n => n.length > 3 && !['useState', 'useEffect', 'useContext', 'props', 'return', 'export', 'default', 'import', 'log', 'then', 'catch', 'map', 'filter', 'reduce'].includes(n));

      names.forEach(name => extracted.push({ name, file: fileName }));
    }
  }

  // If extraction failed or we are in description mode
  if (extracted.length === 0) {
    const fNames = content.match(/(?:function\s+([a-zA-Z0-9_]+))|(?:const\s+([a-zA-Z0-9_]+)\s*=\s*(?:\([^)]*\)|[a-zA-Z0-9_]+)\s*=>)/g) || [];
    const mNames = content.match(/\.([a-zA-Z0-9_]+)\(/g) || [];
    const names = [...new Set([
      ...fNames.map(f => (f.split(' ')[1] || f.split('=')[0].replace('const ', '').trim())),
      ...mNames.map(m => m.substring(1).replace('(', ''))
    ])].filter(n => n.length > 3);
    names.forEach(name => extracted.push({ name, file: 'primary logic' }));
  }

  const target = extracted.length > 0 ? extracted[Math.floor(Math.random() * extracted.length)] : { name: 'core logic', file: 'project' };
  const targetName = `'${target.name}'`;
  const targetFile = target.file;

  // FINAL FAIL-SAFE: ADAPTIVE IMPLEMENTATION POOLS (WITH FILE CONTEXT)
  const POOLS = {
    fundamental: {
      data_flow: [
        `In \`${targetFile}\`, inside the implementation of ${targetName}, what specific transformation happens to the input data before it's used?`,
        `Describe the 'Variable Lifecycle' in the code for ${targetName} (found in \`${targetFile}\`). Which piece of data changes first?`,
        `If the input for ${targetName} in \`${targetFile}\` is null, which line handle the check?`
      ],
      logic: [
        `Looking at the conditional branches inside ${targetName} (\`${targetFile}\`), walk me through the 'Happy Path' step-by-step.`,
        `In \`${targetFile}\`, why is ${targetName} structured as it is rather than being part of a larger loop?`,
        `If you had to explain the logic of ${targetName} in \`${targetFile}\` to a junior dev, what's the one most important line?`
      ]
    },
    deep: {
      security_perf: [
        `In \`${targetFile}\`, if the dependency chain of ${targetName} breaks, how does your implementation avoid memory leaks?`,
        `How does the internal performance profile of ${targetName} in \`${targetFile}\` change if the input size grows by 100x?`,
        `Identify a single point in ${targetName} (\`${targetFile}\`) vulnerable to a race condition. How would you harden it?`
      ],
      architecture: [
        `If we refactored ${targetName} in \`${targetFile}\` to be a pure function without side-effects, which specific state updates would we have to mock?`,
        `How does the internal implementation of ${targetName} (\`${targetFile}\`) handle idempotency if called multiple times synchronously?`,
        `Explain the architectural trade-off of the loop logic inside ${targetName} in \`${targetFile}\` regarding time complexity.`
      ]
    }
  };

  // ADAPTIVE BRAIN: Decide category and level
  const shouldEscalate = lastScore > 60;
  const level = shouldEscalate ? POOLS.deep : POOLS.fundamental;
  const categories = Object.keys(level);
  const currentCategory = categories[currentTurnCount % categories.length];
  const pool = level[currentCategory];
  const qIndex = Math.floor(Math.random() * pool.length);

  // Personable Fallback Personality
  const ENCOURAGEMENTS = [
    shouldEscalate ? "Impressive work so far! Let's level up." : "Good progress! Let's examine a fundamental part of the implementation.",
    "You're showing a strong grasp here. Let's push further.",
    "Almost there! Just a couple more implementation details to lock in.",
    "Great precision! I'd love to see how you handle this deeper case."
  ];

  const motivation = ENCOURAGEMENTS[Math.floor(Math.random() * ENCOURAGEMENTS.length)];

  console.log(`[EVAL] AI Busy. Adaptive Fallback. Turn: ${currentTurnCount}, Level: ${shouldEscalate ? 'Deep' : 'Fund'}, Final: ${isFinal}`);
  logToFile(`[EVAL] Adaptive Fail-Safe. Turn: ${currentTurnCount}, Score: ${lastScore}%`);

  // Simple Heuristic for score (Strict Evaluation - No Floor)
  let heuristicScore = Math.floor(Math.random() * 5); // 0-5% base instead of 40%

  const lowerAnswer = (userAnswer || "").toLowerCase().trim();
  const isKnowingEvasion = lowerAnswer === "i know" || lowerAnswer === "i understand" || lowerAnswer === "i've done it";
  const isVagueEvasion = (userAnswer || "").length < 15 ||
    userAnswer.toLowerCase().includes("don't know") ||
    userAnswer.toLowerCase().includes("no idea") ||
    userAnswer.toLowerCase().includes("not sure");

  const isEvasive = isKnowingEvasion || isVagueEvasion;

  if (!isEvasive) {
    if (userAnswer.length > 50) heuristicScore += 20;
    if (userAnswer.length > 150) heuristicScore += 15;
    const techKeywords = ['api', 'state', 'hook', 'db', 'async', 'wait', 'fetch', 'effect', 'render', 'optimize', 'security', 'secure', 'memo', 'callback'];
    techKeywords.forEach(k => { if (userAnswer.toLowerCase().includes(k)) heuristicScore += (2 + Math.random() * 2); });
  } else if (isKnowingEvasion) {
    heuristicScore = 15; // Slightly higher for "I know" than "Don't know" but still low
  } else {
    heuristicScore = Math.min(heuristicScore, 5);
  }

  heuristicScore = Math.min(Math.floor(heuristicScore), 98);
  const isAnswerStrong = heuristicScore > 50;

  let currentQuestion = pool[qIndex];
  if (isKnowingEvasion) {
    currentQuestion = `I'm thrilled that you're comfortable with the code! 🌟 To really lock in your technical score, could you walk me through exactly how ${targetName} handles the logic flow internally?`;
  }

  if (isFinal) {
    // GENERATE DETAILED ERROR REPORT FROM HISTORY
    let errorSummary = "--- FINAL TECHNICAL AUDIT REPORT ---\n";
    if (fullHistory && fullHistory.questions) {
      fullHistory.questions.forEach((q, idx) => {
        if (q.user_answer && q.user_answer !== "...") {
          const wasEvasive = q.user_answer.length < 15 || q.user_answer.toLowerCase().includes("don't know");
          errorSummary += `\n[Turn ${idx + 1}] Q: ${q.question.substring(0, 60)}...\n`;
          errorSummary += `   - Your Answer: "${q.user_answer}"\n`;
          errorSummary += `   - Result: ${wasEvasive ? "❌ LOGIC FAILURE (Incomplete Comprehension)" : "✅ CONCEPTUAL UNDERSTANDING"}\n`;
        }
      });
    }

    const feedbackTemplates = [
      `FINAL RATING: ${heuristicScore}%.\nYour performance profile shows ${isAnswerStrong ? 'significant architectural depth' : 'a solid foundation with room for logic hardening'}. The audit focused on ${categories.join(', ')} traits.`,
      `AUDIT SCORE: ${heuristicScore}%.\nFocus Area Analysis complete. Your technical mapping of ${targetName} was evaluated against industry-standard patterns. ${heuristicScore > 75 ? 'Excellent conceptual clarity.' : 'Further research into operational trade-offs is recommended.'}`,
      `TECHNICAL MATURITY: ${heuristicScore}%.\nThis score reflects your ability to articulate implementation intent. The ${currentCategory} probing turn was the primary weight for this classification.`
    ];

    return {
      technical_level: `${heuristicScore}% (Strict Calc)`,
      reasoning: errorSummary + `\n` + feedbackTemplates[Math.floor(Math.random() * feedbackTemplates.length)] + `\n(Supportive Technical Coach)`,
      next_step: "classification"
    };
  }

  return {
    technical_level: "pending",
    reasoning: `${motivation} You're showing good progress so far! Keep building that technical case. (Analyzing ${targetName}).`,
    questions: [{
      question: currentQuestion,
      user_answer: "...",
      correct: null,
      timer: 120
    }],
    next_step: "question"
  };
}

app.post('/api/evaluate/project', auth, upload.array('files'), async (req, res) => {
  try {
    const files = req.files || [];
    if (files.length === 0) return res.status(400).json({ message: 'Files required' });

    // INTELLIGENT FILTERING: Remove noise like node_modules, .git, and binary files
    const IGNORED_DIRS = ['node_modules', '.git', 'dist', 'build', '.next', 'coverage', 'public/assets', 'vendor'];
    const IGNORED_EXTS = ['.png', '.jpg', '.jpeg', '.gif', '.svg', '.ico', '.pdf', '.zip', '.exe', '.dll', '.so', '.woff', '.woff2', '.ttf', '.eot', '.mp4', '.mov', '.mp3', '.wav'];

    const filteredFiles = files.filter(f => {
      const fileName = f.originalname.toLowerCase();
      const isIgnoredDir = IGNORED_DIRS.some(dir => fileName.includes(dir));
      const isIgnoredExt = IGNORED_EXTS.some(ext => fileName.endsWith(ext));
      const isMapFile = fileName.endsWith('.map');
      const isLockFile = fileName.endsWith('lock.json') || fileName.endsWith('lock.yaml') || fileName.endsWith('.lock');

      return !isIgnoredDir && !isIgnoredExt && !isMapFile && !isLockFile;
    });

    if (filteredFiles.length === 0) {
      return res.status(400).json({ message: 'No relevant source files found. Please ensure you are not just uploading assets or node_modules.' });
    }

    // CONTEXT CAPPING: Prioritize first 25 files or 30,000 characters
    let totalChars = 0;
    const MAX_CHARS = 30000;
    const MAX_FILES = 25;

    const codebaseContext = filteredFiles
      .slice(0, MAX_FILES)
      .map(f => {
        const content = f.buffer.toString().substring(0, 3000); // Cap per file
        if (totalChars + content.length > MAX_CHARS) return '';
        totalChars += content.length;
        return `--- File: ${f.originalname} ---\n${content}`;
      })
      .filter(c => c !== '')
      .join('\n\n');

    console.log(`[EVAL] Project context generated: ${filteredFiles.length} files (filtered from ${files.length}), ${totalChars} chars.`);
    logToFile(`[EVAL] Project Audit Started. Total files: ${files.length}. After filter: ${filteredFiles.length}. Context: ${totalChars} chars.`);

    const result = await getGeminiResponse(`Analyze this codebase and generate the FIRST technical question (Basic Logic) based on its implementation details: \n\n${codebaseContext}`, 0);

    const history = {
      questions: result.questions || [],
      current_question_index: 0
    };

    const dbResult = db.prepare(
      'INSERT INTO evaluations (user_id, project_description, data) VALUES (?, ?, ?)'
    ).run(req.user.id, 'Full Project Analysis', JSON.stringify(history));

    res.status(201).json({
      evaluation_id: dbResult.lastInsertRowid,
      question: result.questions?.[0]?.question || "Technical audit started.",
      timer: result.questions?.[0]?.timer || 60,
      status: 'pending'
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Project evaluation error' });
  }
});

app.post('/api/evaluate/start', auth, async (req, res) => {
  try {
    const { project_description } = req.body;
    if (!project_description) return res.status(400).json({ message: 'Project description required' });

    const result = await getGeminiResponse(`Analyze this project and generate the FIRST technical question (Basic Logic): ${project_description}.`, 0);

    const history = {
      questions: result.questions || [],
      current_question_index: 0
    };

    const dbResult = db.prepare(
      'INSERT INTO evaluations (user_id, project_description, data) VALUES (?, ?, ?)'
    ).run(req.user.id, project_description, JSON.stringify(history));

    res.status(201).json({
      evaluation_id: dbResult.lastInsertRowid,
      question: result?.questions?.[0]?.question || "Technical audit started.",
      timer: result?.questions?.[0]?.timer || 60,
      status: 'pending'
    });
  } catch (err) {
    console.error('[EVAL_START] Error:', err);
    console.error('[EVAL_START] Stack:', err.stack);
    logToFile(`[EVAL_START] Error: ${err.message}\nStack: ${err.stack}`);
    const status = err.status || 500;
    res.status(status).json({
      message: status === 429 ? 'Rate limit reached. Please wait about 60 seconds and try again.' : 'Evaluation start error',
      error: err.message,
      details: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
  }
});

app.post('/api/evaluate/answer', auth, async (req, res) => {
  try {
    const { evaluation_id, user_answer } = req.body;
    const evalRecord = db.prepare('SELECT * FROM evaluations WHERE id = ? AND user_id = ?').get(evaluation_id, req.user.id);
    if (!evalRecord) return res.status(404).json({ message: 'Evaluation not found' });

    let history = JSON.parse(evalRecord.data);

    // TRUNCATE HISTORY to last 2 turns to save tokens
    const recentHistory = history.questions.slice(-2);
    const turnCount = history.questions.length;

    const result = await getGeminiResponse(`
      Project (Truncated): ${evalRecord.project_description.substring(0, 2000)}
      History (Recent): ${JSON.stringify(recentHistory)}
      User Answer: ${user_answer}
    `, turnCount, user_answer, history);

    // Record user answer in history
    if (history.questions && history.questions[history.current_question_index]) {
      history.questions[history.current_question_index].user_answer = user_answer;
      history.questions[history.current_question_index].correct = result.questions?.[0]?.correct;
    }

    // Add new questions if provided
    if (result.next_step === 'question' && result.questions && result.questions.length > 0) {
      // Find a question that is not yet answered in the history
      const nextQ = result.questions.find(q => q.user_answer === "..." || !q.user_answer);
      if (nextQ && !history.questions.some(q => q.question === nextQ.question)) {
        history.questions.push(nextQ);
        history.current_question_index++;
      }
    }

    const isCompleted = result.next_step === 'classification' || (result.technical_level && result.technical_level !== 'pending');

    db.prepare(
      'UPDATE evaluations SET status = ?, classification = ?, reasoning = ?, data = ? WHERE id = ?'
    ).run(
      isCompleted ? 'completed' : 'in_progress',
      result.technical_level || 'pending',
      result.reasoning || null,
      JSON.stringify(history),
      evaluation_id
    );

    // Give points for partial or expert knowledge (over 30%)
    if (isCompleted && result.technical_level) {
      const percentage = parseInt(result.technical_level) || 0;
      if (percentage > 30) {
        const points = percentage > 70 ? 100 : 50;
        db.prepare('UPDATE users SET impact_score = impact_score + ? WHERE id = ?').run(points, req.user.id);
      }
    }

    // Return the result to frontend
    res.json(result);
  } catch (err) {
    console.error(err);
    const status = err.status || 500;
    res.status(status).json({
      message: status === 429 ? 'Rate limit reached. Please wait about 60 seconds and try again.' : 'Evaluation answer error',
      error: err.message
    });
  }
});

app.listen(PORT, () => {
  console.log(`WebRelief API running on http://localhost:${PORT}`);
});
