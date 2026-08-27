// app.js — Main application logic for TalentBridge AI
import { setApiKey, getApiKey, analyseCandidate, generateCohortSummary, validateApiKey } from './gemini.js';
import { parseAllFiles } from './parser.js';

// ─── State ──────────────────────────────────────────────────────────────────
const state = {
  screen: 'landing',       // landing | setup | processing | results
  jobDescription: '',
  cvFiles: [],             // File objects
  parsedCVs: [],           // [{ name, text }]
  results: [],             // [{ candidateName, overallScore, ... }]
  cohortSummary: null,
  shortlist: new Set(),    // indices of shortlisted candidates
  activeDetail: null,      // index of candidate in detail modal
  processingStep: 0,
  processingTotal: 0,
};

// ─── Demo Data ───────────────────────────────────────────────────────────────
const DEMO_JD = `Senior Full-Stack Software Engineer

Company: TechNova Solutions
Location: Lagos, Nigeria (Hybrid)

About the Role:
We are looking for an experienced Senior Full-Stack Engineer to join our product team.
You will design, build, and maintain scalable web applications across the full stack.

Requirements:
- 5+ years of professional software development experience
- Strong proficiency in React.js and Node.js
- Experience with TypeScript
- Proficiency with relational databases (PostgreSQL, MySQL)
- Experience with RESTful API design and GraphQL
- Familiarity with cloud platforms (AWS, GCP, or Azure)
- Experience with Docker and CI/CD pipelines
- Strong understanding of software engineering principles (SOLID, DRY)
- Experience with Agile/Scrum methodologies
- Excellent problem-solving skills and attention to detail
- Strong communication skills

Nice to Have:
- Experience with microservices architecture
- Knowledge of Redis or other caching systems
- Contributions to open-source projects
- Experience with React Native

Responsibilities:
- Design and implement new product features end-to-end
- Collaborate with product and design teams
- Conduct code reviews and mentor junior engineers
- Participate in system design discussions
- Write unit and integration tests
- Maintain and improve CI/CD pipelines`;

const DEMO_CVS = [
  {
    name: 'Adebayo Okonkwo',
    text: `ADEBAYO OKONKWO
Lagos, Nigeria | adebayo.okonkwo@email.com | GitHub: github.com/adebayo-dev

PROFESSIONAL SUMMARY
Senior Software Engineer with 7 years of experience building scalable web applications.
Strong expertise in React.js, Node.js, and cloud infrastructure. Passionate about clean code and mentoring junior developers.

WORK EXPERIENCE

Senior Software Engineer — Paystack (2021–Present)
- Led development of a high-traffic payment dashboard serving 2M+ merchants using React.js and TypeScript
- Built and maintained RESTful APIs with Node.js/Express handling 50k+ daily transactions
- Migrated monolithic services to microservices architecture on AWS, reducing latency by 40%
- Mentored a team of 4 junior engineers, conducting weekly code reviews
- Implemented CI/CD pipelines using GitHub Actions and Docker

Software Engineer — Andela (2019–2021)
- Developed full-stack features for US-based clients using React.js, Node.js, and PostgreSQL
- Integrated GraphQL APIs for a SaaS product with 500k users
- Participated in daily Agile standups and bi-weekly sprint planning

Junior Developer — Interswitch (2018–2019)
- Built internal dashboards using React.js and REST APIs
- Wrote unit tests with Jest achieving 85% coverage

EDUCATION
B.Sc. Computer Science — University of Lagos (2018) — First Class Honours

SKILLS
React.js, TypeScript, Node.js, PostgreSQL, MySQL, GraphQL, REST APIs, AWS (EC2, S3, Lambda), Docker, Kubernetes, CI/CD, Redis, Git, Agile/Scrum, Jest, SOLID principles`
  },
  {
    name: 'Chisom Eze',
    text: `CHISOM EZE
Abuja, Nigeria | chisom.eze@email.com

PROFILE
Motivated Full-Stack Developer with 3 years of experience in web development.
Comfortable working with React and Node.js. Looking to grow in a senior role.

EXPERIENCE

Full-Stack Developer — Konga E-commerce (2023–Present)
- Built new product listing pages with React.js
- Developed Node.js endpoints for product search and filtering
- Worked with MySQL databases for product and order management
- Participated in Scrum ceremonies

Frontend Developer — Freelance (2022–2023)
- Created React.js websites for small businesses
- Integrated third-party payment APIs (Flutterwave, Paystack)
- Used Figma designs to build responsive UIs

EDUCATION
B.Sc. Information Technology — Covenant University (2022)

SKILLS
React.js, JavaScript, Node.js, MySQL, HTML/CSS, REST APIs, Git, Agile
Familiar with: TypeScript, AWS basics, Docker (beginner)`
  },
  {
    name: 'Emeka Nwosu',
    text: `EMEKA NWOSU
Port Harcourt, Nigeria | emeka.nwosu@techmail.com | LinkedIn: linkedin.com/in/emeka-nwosu

SUMMARY
Experienced software architect and full-stack engineer with 9 years of industry experience.
Proven track record delivering enterprise-grade solutions. Expert in cloud-native architecture, TypeScript ecosystems, and engineering leadership.

EXPERIENCE

Principal Engineer — Flutterwave (2020–Present)
- Architected a distributed payment processing system handling $2B+ annual transaction volume
- Led a squad of 8 engineers across Nigeria and Kenya
- Defined engineering standards and technical roadmap for the core platform
- Championed adoption of TypeScript across all frontend and backend services
- Designed GraphQL federation layer reducing API response times by 35%
- Managed GCP infrastructure using Terraform, Cloud Run, and BigQuery
- Built robust CI/CD pipelines with GitHub Actions, ArgoCD, and Docker

Senior Engineer — Standard Chartered (FinTech Division) (2018–2020)
- Delivered regulatory reporting system using Node.js, PostgreSQL, and React
- Integrated AWS services: Lambda, SQS, RDS for event-driven architecture
- Led code review culture improving production incident rate by 60%

Software Engineer — MTN Digital Services (2016–2018)
- Developed internal operational tools using React and Node.js
- Maintained PostgreSQL databases and wrote complex SQL queries

EDUCATION
M.Sc. Software Engineering — University of Port Harcourt (2016)
B.Sc. Computer Science — UNILAG (2014) — Second Class Upper

SKILLS
TypeScript, React.js, Node.js, GraphQL, REST APIs, PostgreSQL, MySQL, Redis, AWS, GCP (Cloud Run, BigQuery, Pub/Sub), Docker, Kubernetes, Terraform, ArgoCD, Microservices, CI/CD, Agile/Scrum, React Native (2 years), Open Source contributor (3 repos, 800+ GitHub stars)`
  },
  {
    name: 'Fatima Bello',
    text: `FATIMA BELLO
Kano, Nigeria | fatima.bello@gmail.com

OBJECTIVE
Fresh computer science graduate eager to start my career in software development.
Self-taught in web development with personal projects.

EDUCATION
B.Sc. Computer Science — Bayero University Kano (2025) — Second Class Lower

PROJECTS
Personal Portfolio Website — Built with HTML, CSS, JavaScript
Todo App — React.js CRUD application (personal project)
Weather App — Used a public API to show weather data

SKILLS
HTML, CSS, JavaScript, React.js (beginner), Python (basic), Git

EXTRA-CURRICULAR
- Member of BUK Coding Club 2023–2025
- Completed Udemy React course (certificate)
- Google Developer Student Club participant`
  },
  {
    name: 'Seun Adeyemi',
    text: `SEUN ADEYEMI
Lagos, Nigeria | seun.adeyemi@dev.com | Portfolio: seun.dev

ABOUT ME
Full-Stack Developer with 5 years of experience. I specialise in building React.js frontends and Node.js backends. I care deeply about code quality and developer experience.

WORK HISTORY

Mid-Senior Full-Stack Developer — Carbon (2022–Present)
- Built consumer-facing lending platform frontend with React.js and TypeScript
- Created Node.js microservices for loan origination, KYC, and notification services
- Used PostgreSQL as primary database with Redis for session caching
- Integrated AWS S3 for document storage and SES for email notifications
- Set up Docker-based development environment and GitHub Actions CI/CD
- Worked in 2-week Agile sprints with daily standups

Software Developer — Cowrywise (2020–2022)
- Developed investment features using React.js and Node.js
- Built RESTful APIs consumed by mobile apps (1M+ users)
- Wrote comprehensive test suites with Jest (90%+ coverage)
- Participated in system design reviews

Junior Developer — Startup (2019–2020)
- Built landing pages and admin dashboards

EDUCATION
B.Sc. Mathematics — Obafemi Awolowo University (2019)

SKILLS
React.js, TypeScript, Node.js, PostgreSQL, Redis, MySQL, REST APIs, AWS (S3, EC2, SES, Lambda), Docker, GitHub Actions, CI/CD, Jest, Agile/Scrum, Git
Learning: React Native, GraphQL`
  }
];

// ─── DOM Refs ─────────────────────────────────────────────────────────────────
const $ = id => document.getElementById(id);

// ─── Init ─────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initEventListeners();
  showScreen('landing');
});

function initEventListeners() {
  // Landing screen
  $('btn-get-started').addEventListener('click', () => showScreen('setup'));
  $('btn-demo').addEventListener('click', loadDemoData);

  // Setup screen
  $('api-key-input').addEventListener('input', onApiKeyChange);
  $('btn-validate-key').addEventListener('click', validateKey);
  $('cv-upload-area').addEventListener('click', () => $('cv-file-input').click());
  $('cv-upload-area').addEventListener('dragover', onDragOver);
  $('cv-upload-area').addEventListener('dragleave', onDragLeave);
  $('cv-upload-area').addEventListener('drop', onDrop);
  $('cv-file-input').addEventListener('change', onFileSelect);
  $('jd-textarea').addEventListener('input', onJdChange);
  $('btn-analyse').addEventListener('click', startAnalysis);
  $('btn-load-demo').addEventListener('click', loadDemoData);

  // Results screen
  $('btn-back-to-setup').addEventListener('click', () => showScreen('setup'));
  $('btn-shortlist').addEventListener('click', showShortlistView);
  $('filter-select').addEventListener('change', renderCandidateCards);

  // Modal
  $('modal-overlay').addEventListener('click', e => {
    if (e.target === $('modal-overlay')) closeModal();
  });
  $('modal-close').addEventListener('click', closeModal);

  // Shortlist view
  $('btn-back-to-results').addEventListener('click', hideShortlistView);
  $('btn-print-shortlist').addEventListener('click', () => window.print());
}

// ─── Screen Management ────────────────────────────────────────────────────────
function showScreen(name) {
  state.screen = name;
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const el = $(`screen-${name}`);
  if (el) el.classList.add('active');
}

// ─── Demo Data ────────────────────────────────────────────────────────────────
function loadDemoData() {
  // Populate JD
  $('jd-textarea').value = DEMO_JD;
  state.jobDescription = DEMO_JD;

  // Populate CVs (as text files)
  const demoFiles = DEMO_CVS.map(cv => {
    const blob = new Blob([cv.text], { type: 'text/plain' });
    return new File([blob], `${cv.name.replace(/\s+/g, '_')}.txt`, { type: 'text/plain' });
  });

  state.cvFiles = demoFiles;
  renderFileList();
  updateAnalyseButton();
  showScreen('setup');

  // Show demo badge
  showToast('📋 Demo data loaded! Add your Gemini API key to run the analysis.', 'info');
}

// ─── API Key ──────────────────────────────────────────────────────────────────
function onApiKeyChange() {
  const key = $('api-key-input').value.trim();
  $('btn-validate-key').disabled = !key;
  $('key-status').textContent = '';
  $('key-status').className = 'key-status';
  updateAnalyseButton();
}

async function validateKey() {
  const key = $('api-key-input').value.trim();
  if (!key) return;

  const btn = $('btn-validate-key');
  btn.textContent = 'Validating...';
  btn.disabled = true;

  const valid = await validateApiKey(key);

  if (valid) {
    setApiKey(key);
    $('key-status').textContent = '✓ Key validated successfully';
    $('key-status').className = 'key-status valid';
    btn.textContent = '✓ Validated';
    btn.classList.add('btn-success');
  } else {
    $('key-status').textContent = '✗ Invalid key — check and try again';
    $('key-status').className = 'key-status invalid';
    btn.textContent = 'Validate Key';
    btn.disabled = false;
  }

  updateAnalyseButton();
}

// ─── File Handling ────────────────────────────────────────────────────────────
function onDragOver(e) {
  e.preventDefault();
  $('cv-upload-area').classList.add('drag-over');
}

function onDragLeave() {
  $('cv-upload-area').classList.remove('drag-over');
}

function onDrop(e) {
  e.preventDefault();
  $('cv-upload-area').classList.remove('drag-over');
  const files = Array.from(e.dataTransfer.files).filter(isValidFile);
  addFiles(files);
}

function onFileSelect(e) {
  const files = Array.from(e.target.files).filter(isValidFile);
  addFiles(files);
  e.target.value = '';
}

function isValidFile(f) {
  return f.type === 'application/pdf' ||
    f.type === 'text/plain' ||
    f.name.endsWith('.pdf') ||
    f.name.endsWith('.txt');
}

function addFiles(newFiles) {
  // Deduplicate by name
  const existing = new Set(state.cvFiles.map(f => f.name));
  const unique = newFiles.filter(f => !existing.has(f.name));
  state.cvFiles.push(...unique);
  renderFileList();
  updateAnalyseButton();
}

function renderFileList() {
  const list = $('file-list');
  const count = $('file-count');

  count.textContent = `${state.cvFiles.length} CV${state.cvFiles.length !== 1 ? 's' : ''} uploaded`;

  if (state.cvFiles.length === 0) {
    list.innerHTML = '';
    return;
  }

  list.innerHTML = state.cvFiles.map((f, i) => `
    <div class="file-item" data-index="${i}">
      <div class="file-icon">${f.name.endsWith('.pdf') ? '📄' : '📝'}</div>
      <div class="file-info">
        <div class="file-name">${f.name}</div>
        <div class="file-size">${formatBytes(f.size)}</div>
      </div>
      <button class="file-remove" onclick="window.removeFile(${i})">×</button>
    </div>
  `).join('');
}

window.removeFile = function(index) {
  state.cvFiles.splice(index, 1);
  renderFileList();
  updateAnalyseButton();
};

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function onJdChange() {
  state.jobDescription = $('jd-textarea').value;
  updateAnalyseButton();
}

function updateAnalyseButton() {
  const btn = $('btn-analyse');
  const hasJd = $('jd-textarea').value.trim().length > 50;
  const hasCVs = state.cvFiles.length > 0;
  const hasKey = getApiKey() || $('api-key-input').value.trim().length > 10;
  btn.disabled = !(hasJd && hasCVs && hasKey);

  const hint = $('analyse-hint');
  const missing = [];
  if (!hasKey) missing.push('API key');
  if (!hasJd) missing.push('job description');
  if (!hasCVs) missing.push('at least one CV');
  hint.textContent = missing.length ? `Missing: ${missing.join(', ')}` : 'Ready to analyse!';
  hint.style.color = missing.length ? 'var(--text-muted)' : 'var(--accent-green)';
}

// ─── Analysis ─────────────────────────────────────────────────────────────────
async function startAnalysis() {
  // Set API key if not yet validated
  const rawKey = $('api-key-input').value.trim();
  if (rawKey && !getApiKey()) setApiKey(rawKey);

  state.jobDescription = $('jd-textarea').value;
  state.results = [];
  state.shortlist = new Set();

  showScreen('processing');

  // Parse CVs
  setProcessingStatus('Extracting text from CVs...', 0, state.cvFiles.length + 1);
  try {
    state.parsedCVs = await parseAllFiles(state.cvFiles);
  } catch (err) {
    showToast('Failed to parse CV files: ' + err.message, 'error');
    showScreen('setup');
    return;
  }

  // Analyse each candidate
  for (let i = 0; i < state.parsedCVs.length; i++) {
    const cv = state.parsedCVs[i];
    setProcessingStatus(`Analysing candidate ${i + 1} of ${state.parsedCVs.length}: ${cv.name}...`, i + 1, state.parsedCVs.length + 1);
    addProcessingLog(`🔍 Reviewing CV: ${cv.name}`);

    try {
      const result = await analyseCandidate(state.jobDescription, cv.name, cv.text, i);
      result._fileIndex = i;
      state.results.push(result);
      addProcessingLog(`✅ Scored ${result.candidateName}: ${result.overallScore}/100 — ${result.recommendation}`);
    } catch (err) {
      addProcessingLog(`❌ Failed to analyse ${cv.name}: ${err.message}`);
      console.error(err);
    }
  }

  // Generate cohort summary
  setProcessingStatus('Generating talent pool insights...', state.parsedCVs.length + 1, state.parsedCVs.length + 1);
  addProcessingLog('🧠 Generating cohort summary...');

  try {
    state.cohortSummary = await generateCohortSummary(state.jobDescription, state.results);
    addProcessingLog('✅ Analysis complete!');
  } catch (err) {
    console.error('Cohort summary failed:', err);
    state.cohortSummary = null;
  }

  // Sort by score descending
  state.results.sort((a, b) => b.overallScore - a.overallScore);

  // Auto-shortlist recommended candidates
  state.results.forEach((r, i) => {
    if (r.shortlistRecommended) state.shortlist.add(i);
  });

  // Show results
  setTimeout(() => {
    renderResults();
    showScreen('results');
  }, 800);
}

function setProcessingStatus(message, current, total) {
  $('processing-status').textContent = message;
  const pct = total > 0 ? Math.round((current / total) * 100) : 0;
  $('processing-bar-fill').style.width = `${pct}%`;
  $('processing-pct').textContent = `${pct}%`;
}

function addProcessingLog(message) {
  const log = $('processing-log');
  const line = document.createElement('div');
  line.className = 'log-line';
  line.textContent = message;
  log.appendChild(line);
  log.scrollTop = log.scrollHeight;
}

// ─── Results Rendering ────────────────────────────────────────────────────────
function renderResults() {
  renderCohortSummary();
  renderCandidateCards();
  updateShortlistBadge();
}

function renderCohortSummary() {
  const cs = state.cohortSummary;
  if (!cs) {
    $('cohort-summary').style.display = 'none';
    return;
  }

  $('cohort-summary').style.display = '';
  $('cohort-total').textContent = cs.totalCandidates;
  $('cohort-shortlisted').textContent = cs.shortlistedCount;
  $('cohort-top-pick').textContent = cs.topPickName;
  $('cohort-quality').textContent = cs.poolQuality;
  $('cohort-quality').className = `cohort-badge badge-${cs.poolQuality.toLowerCase()}`;
  $('cohort-insight').textContent = cs.poolInsight;
  $('cohort-risk').textContent = cs.hiringRisk;
  $('cohort-risk').className = `risk-badge risk-${cs.hiringRisk.toLowerCase()}`;
  $('cohort-risk-reason').textContent = cs.hiringRiskReason;

  const nextSteps = $('cohort-next-steps');
  nextSteps.innerHTML = (cs.nextSteps || []).map(s => `<li>${s}</li>`).join('');
}

function renderCandidateCards() {
  const filter = $('filter-select').value;
  const container = $('candidate-cards');

  let filtered = state.results.map((r, i) => ({ ...r, _rank: i + 1, _index: i }));

  if (filter === 'shortlisted') filtered = filtered.filter(r => state.shortlist.has(r._index));
  if (filter === 'strong') filtered = filtered.filter(r => r.overallScore >= 75);
  if (filter === 'poor') filtered = filtered.filter(r => r.overallScore < 60);

  container.innerHTML = filtered.map(r => buildCandidateCard(r)).join('');
  $('results-count').textContent = `${filtered.length} candidate${filtered.length !== 1 ? 's' : ''}`;
}

function buildCandidateCard(r) {
  const rank = r._rank;
  const idx = r._index;
  const isShortlisted = state.shortlist.has(idx);
  const scoreColor = getScoreColor(r.overallScore);
  const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `#${rank}`;

  return `
    <div class="candidate-card ${isShortlisted ? 'shortlisted' : ''}" data-index="${idx}">
      <div class="card-header">
        <div class="card-rank">${medal}</div>
        <div class="card-identity">
          <h3 class="card-name">${r.candidateName}</h3>
          <span class="card-recommendation badge-${r.recommendation.toLowerCase().replace(/\s+/g, '-')}">${r.recommendation}</span>
        </div>
        <div class="card-score-circle" style="--score-color: ${scoreColor}">
          <svg viewBox="0 0 36 36" class="score-svg">
            <path class="score-bg" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"/>
            <path class="score-fill" stroke="${scoreColor}" stroke-dasharray="${r.overallScore}, 100" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"/>
          </svg>
          <div class="score-text">${r.overallScore}</div>
        </div>
      </div>

      <p class="card-summary">${r.summary}</p>

      <div class="card-criteria">
        ${buildMiniBar('Skills', r.scoring?.skills)}
        ${buildMiniBar('Experience', r.scoring?.experience)}
        ${buildMiniBar('Education', r.scoring?.education)}
        ${buildMiniBar('Soft Skills', r.scoring?.cultureAndSoftSkills)}
      </div>

      <div class="card-skills">
        ${(r.keySkills || []).slice(0, 5).map(s => `<span class="skill-tag">${s}</span>`).join('')}
        ${(r.keySkills || []).length > 5 ? `<span class="skill-tag more">+${r.keySkills.length - 5} more</span>` : ''}
      </div>

      ${r.gaps && r.gaps.length > 0 ? `
      <div class="card-gaps">
        <span class="gaps-label">⚠ Gaps:</span>
        ${r.gaps.slice(0, 2).map(g => `<span class="gap-tag ${g.severity === 'Critical' ? 'critical' : ''}">${g.requirement}</span>`).join('')}
        ${r.gaps.length > 2 ? `<span class="gap-tag">+${r.gaps.length - 2} more</span>` : ''}
      </div>` : ''}

      <div class="card-actions">
        <button class="btn-view-detail" onclick="window.openDetail(${idx})">View Full Profile</button>
        <button class="btn-shortlist-toggle ${isShortlisted ? 'shortlisted' : ''}" onclick="window.toggleShortlist(${idx})">
          ${isShortlisted ? '★ Shortlisted' : '☆ Add to Shortlist'}
        </button>
      </div>
    </div>
  `;
}

function buildMiniBar(label, value) {
  const v = value ?? 0;
  return `
    <div class="mini-bar-row">
      <span class="mini-bar-label">${label}</span>
      <div class="mini-bar-track">
        <div class="mini-bar-fill" style="width: ${v}%; background: ${getScoreColor(v)}"></div>
      </div>
      <span class="mini-bar-value">${v}</span>
    </div>
  `;
}

function getScoreColor(score) {
  if (score >= 80) return '#22c55e';
  if (score >= 65) return '#84cc16';
  if (score >= 50) return '#eab308';
  if (score >= 35) return '#f97316';
  return '#ef4444';
}

// ─── Shortlist ─────────────────────────────────────────────────────────────────
window.toggleShortlist = function(index) {
  if (state.shortlist.has(index)) {
    state.shortlist.delete(index);
  } else {
    state.shortlist.add(index);
  }
  renderCandidateCards();
  updateShortlistBadge();
};

function updateShortlistBadge() {
  $('shortlist-count').textContent = state.shortlist.size;
}

function showShortlistView() {
  const container = $('shortlist-candidates');
  const shortlisted = state.results
    .map((r, i) => ({ ...r, _index: i }))
    .filter(r => state.shortlist.has(r._index));

  if (shortlisted.length === 0) {
    showToast('No candidates in shortlist yet. Toggle ☆ on candidate cards to add.', 'info');
    return;
  }

  container.innerHTML = shortlisted.map((r, rank) => buildShortlistEntry(r, rank + 1)).join('');
  $('shortlist-view').classList.add('active');
}

function buildShortlistEntry(r, rank) {
  return `
    <div class="shortlist-entry">
      <div class="sl-rank">#${rank}</div>
      <div class="sl-body">
        <div class="sl-header">
          <h3>${r.candidateName}</h3>
          <div class="sl-score" style="color: ${getScoreColor(r.overallScore)}">${r.overallScore}/100</div>
        </div>
        <p>${r.summary}</p>
        <div class="sl-strengths">
          <strong>Key Strengths:</strong>
          <ul>${(r.strengths || []).slice(0, 3).map(s => `<li><strong>${s.skill}:</strong> ${s.evidence}</li>`).join('')}</ul>
        </div>
        ${r.gaps && r.gaps.length > 0 ? `
        <div class="sl-gaps">
          <strong>Gaps to address:</strong>
          <ul>${r.gaps.map(g => `<li class="${g.severity === 'Critical' ? 'critical' : ''}">${g.requirement} (${g.severity})</li>`).join('')}</ul>
        </div>` : ''}
        <div class="sl-recommendation">${r.shortlistReason}</div>
        <div class="sl-questions">
          <strong>Suggested Interview Questions:</strong>
          <ol>${(r.interviewQuestions || []).map(q => `<li>${q}</li>`).join('')}</ol>
        </div>
      </div>
    </div>
  `;
}

function hideShortlistView() {
  $('shortlist-view').classList.remove('active');
}

// ─── Candidate Detail Modal ────────────────────────────────────────────────────
window.openDetail = function(index) {
  const r = state.results[index];
  if (!r) return;

  state.activeDetail = index;
  const modal = $('modal-body');

  modal.innerHTML = `
    <div class="detail-header">
      <div class="detail-identity">
        <h2>${r.candidateName}</h2>
        <span class="card-recommendation badge-${r.recommendation.toLowerCase().replace(/\s+/g, '-')}">${r.recommendation}</span>
      </div>
      <div class="detail-score-block">
        <div class="detail-score" style="color: ${getScoreColor(r.overallScore)}">${r.overallScore}<span>/100</span></div>
        <div class="detail-score-label">Overall Score</div>
      </div>
    </div>

    <p class="detail-summary">${r.summary}</p>

    <div class="detail-grid">
      <div class="detail-section">
        <h4>📊 Scoring Breakdown</h4>
        <div class="scoring-bars">
          ${buildDetailBar('Technical Skills', r.scoring?.skills)}
          ${buildDetailBar('Experience', r.scoring?.experience)}
          ${buildDetailBar('Education', r.scoring?.education)}
          ${buildDetailBar('Soft Skills', r.scoring?.cultureAndSoftSkills)}
        </div>
      </div>

      <div class="detail-section">
        <h4>ℹ️ Key Facts</h4>
        <div class="detail-facts">
          <div class="fact-row"><span>Experience</span><strong>${r.yearsOfExperience != null ? r.yearsOfExperience + ' years' : 'Not specified'}</strong></div>
          <div class="fact-row"><span>Shortlist</span><strong style="color: ${r.shortlistRecommended ? '#22c55e' : '#ef4444'}">${r.shortlistRecommended ? '✓ Recommended' : '✗ Not recommended'}</strong></div>
        </div>
        <p class="shortlist-reason">${r.shortlistReason}</p>
      </div>
    </div>

    <div class="detail-section">
      <h4>✅ Strengths</h4>
      <div class="strengths-list">
        ${(r.strengths || []).map(s => `
          <div class="strength-item">
            <div class="strength-skill">${s.skill}</div>
            <div class="strength-evidence">${s.evidence}</div>
          </div>
        `).join('')}
      </div>
    </div>

    ${r.gaps && r.gaps.length > 0 ? `
    <div class="detail-section">
      <h4>⚠️ Gaps & Missing Requirements</h4>
      <div class="gaps-list">
        ${r.gaps.map(g => `
          <div class="gap-item ${g.severity === 'Critical' ? 'critical' : ''}">
            <span class="gap-severity">${g.severity}</span>
            <span class="gap-req">${g.requirement}</span>
          </div>
        `).join('')}
      </div>
    </div>` : `<div class="detail-section no-gaps">✅ No significant gaps identified</div>`}

    <div class="detail-section">
      <h4>🏷️ All Skills</h4>
      <div class="detail-skills">
        ${(r.keySkills || []).map(s => `<span class="skill-tag">${s}</span>`).join('')}
      </div>
      ${r.missingSkills && r.missingSkills.length > 0 ? `
      <div class="missing-skills">
        <span class="missing-label">Missing:</span>
        ${r.missingSkills.map(s => `<span class="skill-tag missing">${s}</span>`).join('')}
      </div>` : ''}
    </div>

    <div class="detail-section">
      <h4>❓ Suggested Interview Questions</h4>
      <ol class="interview-questions">
        ${(r.interviewQuestions || []).map(q => `<li>${q}</li>`).join('')}
      </ol>
    </div>

    <div class="detail-actions">
      <button class="btn-shortlist-toggle ${state.shortlist.has(index) ? 'shortlisted' : ''}" onclick="window.toggleShortlistFromModal(${index})">
        ${state.shortlist.has(index) ? '★ Remove from Shortlist' : '☆ Add to Shortlist'}
      </button>
    </div>
  `;

  $('modal-overlay').classList.add('active');
};

window.toggleShortlistFromModal = function(index) {
  window.toggleShortlist(index);
  // Update button in modal
  const btn = document.querySelector('.detail-actions .btn-shortlist-toggle');
  if (btn) {
    btn.textContent = state.shortlist.has(index) ? '★ Remove from Shortlist' : '☆ Add to Shortlist';
    btn.classList.toggle('shortlisted', state.shortlist.has(index));
  }
};

function buildDetailBar(label, value) {
  const v = value ?? 0;
  return `
    <div class="detail-bar-row">
      <div class="detail-bar-label">${label}</div>
      <div class="detail-bar-track">
        <div class="detail-bar-fill" style="width: ${v}%; background: ${getScoreColor(v)}"></div>
      </div>
      <div class="detail-bar-value" style="color: ${getScoreColor(v)}">${v}</div>
    </div>
  `;
}

function closeModal() {
  $('modal-overlay').classList.remove('active');
  state.activeDetail = null;
}

// ─── Toast ────────────────────────────────────────────────────────────────────
function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  document.body.appendChild(toast);
  setTimeout(() => toast.classList.add('show'), 10);
  setTimeout(() => {
    toast.classList.remove('show');
    setTimeout(() => toast.remove(), 400);
  }, 4000);
}
