// gemini.js — Gemini API integration for TalentBridge AI

const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';
const MODEL = 'gemini-3.5-flash-lite';

let _apiKey = '';

export function setApiKey(key) {
  _apiKey = key.trim();
}

export function getApiKey() {
  return _apiKey;
}

async function callGemini(prompt, systemInstruction = '') {
  if (!_apiKey) throw new Error('API key not set');

  const body = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.3,
      maxOutputTokens: 8192,
      responseMimeType: 'application/json',
    },
  };

  if (systemInstruction) {
    body.system_instruction = { parts: [{ text: systemInstruction }] };
  }

  const res = await fetch(
    `${GEMINI_API_BASE}/${MODEL}:generateContent?key=${_apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }
  );

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `API error ${res.status}`);
  }

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';

  try {
    return JSON.parse(text);
  } catch {
    // Try to extract JSON from markdown code block
    const match = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (match) return JSON.parse(match[1]);
    throw new Error('Failed to parse Gemini response as JSON');
  }
}

/**
 * Analyse a single candidate CV against a job description.
 * Returns structured scoring + explanation data.
 */
export async function analyseCandidate(jobDescription, candidateName, cvText, candidateIndex) {
  const system = `You are an expert HR analyst and talent acquisition specialist.
Your task is to evaluate a candidate's CV against a job description objectively.
You MUST respond with valid JSON only — no markdown, no prose outside the JSON.
Focus strictly on job-relevant skills and qualifications. Do not consider personal details like name, gender, age, or nationality in your scoring.`;

  const prompt = `
JOB DESCRIPTION:
${jobDescription}

CANDIDATE CV (Candidate ${candidateIndex + 1}${candidateName ? ' — ' + candidateName : ''}):
${cvText}

Analyse this candidate and return a JSON object with EXACTLY this structure:
{
  "candidateName": "extracted full name or 'Candidate ${candidateIndex + 1}' if not found",
  "overallScore": <integer 0-100>,
  "recommendation": "Strong Match" | "Good Match" | "Partial Match" | "Poor Match",
  "summary": "<2-3 sentence executive summary of the candidate>",
  "strengths": [
    { "skill": "<skill or quality>", "evidence": "<brief evidence from CV>" }
  ],
  "gaps": [
    { "requirement": "<missing requirement from JD>", "severity": "Critical" | "Minor" }
  ],
  "scoring": {
    "skills": <integer 0-100>,
    "experience": <integer 0-100>,
    "education": <integer 0-100>,
    "cultureAndSoftSkills": <integer 0-100>
  },
  "yearsOfExperience": <number or null>,
  "keySkills": ["<skill1>", "<skill2>", "..."],
  "missingSkills": ["<missing1>", "<missing2>", "..."],
  "shortlistRecommended": <true | false>,
  "shortlistReason": "<1 sentence reason for shortlist decision>",
  "interviewQuestions": [
    "<suggested interview question 1>",
    "<suggested interview question 2>",
    "<suggested interview question 3>"
  ]
}

Scoring guide:
- 90-100: Exceptional — exceeds most requirements
- 75-89: Strong — meets most requirements well
- 60-74: Good — meets core requirements with some gaps
- 40-59: Partial — meets some requirements, notable gaps
- 0-39: Poor — significant mismatch with requirements

Strengths: list 3-6 specific strengths with evidence.
Gaps: list 0-5 gaps. If no significant gaps, return an empty array.
`;

  return callGemini(prompt, system);
}

/**
 * Generate an overall cohort summary comparing all candidates.
 */
export async function generateCohortSummary(jobDescription, candidates) {
  const system = `You are a senior HR consultant. Provide a strategic overview of a candidate pool for hiring managers.
Respond with valid JSON only.`;

  const candidateSummaries = candidates.map((c, i) =>
    `Candidate ${i + 1}: ${c.candidateName} — Score: ${c.overallScore}/100 — ${c.recommendation}`
  ).join('\n');

  const prompt = `
JOB DESCRIPTION:
${jobDescription}

CANDIDATE POOL RESULTS:
${candidateSummaries}

Generate a cohort summary as JSON with this structure:
{
  "totalCandidates": ${candidates.length},
  "shortlistedCount": <number recommended for shortlist>,
  "topPickName": "<name of top candidate>",
  "poolQuality": "Excellent" | "Good" | "Mixed" | "Weak",
  "poolInsight": "<2-3 sentence insight about the overall talent pool>",
  "hiringRisk": "Low" | "Medium" | "High",
  "hiringRiskReason": "<brief reason for risk level>",
  "nextSteps": ["<action 1>", "<action 2>", "<action 3>"]
}
`;

  return callGemini(prompt, system);
}

/**
 * Validate that an API key works by making a tiny test call.
 */
export async function validateApiKey(key) {
  const saved = _apiKey;
  _apiKey = key;
  try {
    const body = {
      contents: [{ role: 'user', parts: [{ text: 'Reply with exactly: {"ok":true}' }] }],
      generationConfig: { maxOutputTokens: 20, responseMimeType: 'application/json' },
    };
    const res = await fetch(`${GEMINI_API_BASE}/${MODEL}:generateContent?key=${key}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return res.ok;
  } catch {
    return false;
  } finally {
    _apiKey = saved;
  }
}
