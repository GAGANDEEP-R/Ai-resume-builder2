/**
 * AI Resume Builder — Build Track Logic
 * Handles routing, step management, artifact collection, and proof generation.
 */

// ——— Data ———
const STEPS = [
    {
        id: '01-problem',
        title: 'Problem Statement',
        desc: 'Define the core problem this AI Resume Builder solves.',
        prompt: `Act as a Product Manager.
Define the Problem Statement for an AI Resume Builder.
Focus on:
1. ATS rejection rates due to formatting
2. Difficulty tailoring resumes for every job
3. Generic content that fails to highlight specific skills

Output a clear, concise Problem Statement and 3 Key Pain Points.
Format as Markdown.`
    },
    {
        id: '02-market',
        title: 'Market Research',
        desc: 'Analyze competitors and identify the gap.',
        prompt: `Act as a Market Researcher.
Analyze 3 competitors in the AI Resume Builder space (e.g., Rezi, Teal, Kickresume).
Identify:
1. One major strength of each
2. One major weakness of each
3. The "Gap" our AI Resume Builder will fill (e.g., "Real-time ATS scoring with live preview").`
    },
    {
        id: '03-architecture',
        title: 'System Architecture',
        desc: 'Outline the tech stack and data flow.',
        prompt: `Act as a System Architect.
Design the High-Level Architecture for a web-based AI Resume Builder.
Stack: React (Frontend), Node.js (Backend), OpenAI API (AI).
Components:
1. User Auth (Google/Email)
2. Resume Form (Personal, Exp, Edu)
3. AI Generation Service
4. PDF Generation Service
5. Database (PostgreSQL)

Output a text-based diagram (Mermaid JS compatible) of how these connect.`
    },
    {
        id: '04-hld',
        title: 'High-Level Design (HLD)',
        desc: 'Define the core modules and their interactions.',
        prompt: `Act as an Engineering Lead.
Create the High-Level Design (HLD) for the AI Resume Building Engine.
Define the API endpoints needed:
1. POST /resume/generate
2. POST /resume/optimize
3. GET /resume/:id/export

Explain the data payload for the 'generate' endpoint (JSON structure).`
    },
    {
        id: '05-lld',
        title: 'Low-Level Design (LLD)',
        desc: 'Detail the component logic and database schema.',
        prompt: `Act as a Senior Developer.
Create the Low-Level Design (LLD) for the "Resume Form" component.
1. List the React components needed (e.g., PersonalInfo, ExperienceList).
2. Define the State Management strategy (Context API or Redux).
3. Database Schema: specific fields for the 'Experience' table (id, role, company, start_date, etc.).`
    },
    {
        id: '06-build',
        title: 'Core Build',
        desc: 'Implement the MVP features.',
        prompt: `Act as a Full Stack Developer.
Write the code to integrate OpenAI API for resume content generation.
Input: User's raw experience points (bullet points).
Task: Rewrite them to be "Action-Oriented" and "Quantifiable".
Output: A JavaScript function 'optimizeExperience(rawPoints)' that calls the API and returns the improved text.`
    },
    {
        id: '07-test',
        title: 'Testing & QA',
        desc: 'Verify the system works as expected.',
        prompt: `Act as a QA Engineer.
Write a Test Plan for the AI Resume Builder.
Scenarios:
1. User successfully generates a resume.
2. AI service returns an error (graceful degradation).
3. PDF export formatting check.
4. Mobile responsiveness of the editor.

List 5 specific Test Cases with Steps and Expected Results.`
    },
    {
        id: '08-ship',
        title: 'Deployment & Launch',
        desc: 'Prepare for production deployment.',
        prompt: `Act as a DevOps Engineer.
Create a Deployment Checklist for Vercel (Frontend) and Render (Backend).
Items:
1. Environment Variables configuration.
2. Build Command check.
3. Domain DNS setup.
4. SSL Certificate verification.
5. Smoke Test after deploy.`
    }
];

// ——— State ———
const CHECKLIST_ITEMS = [
    "Structured Resume Builder (Personal, Exp, Edu, Projects)",
    "Deterministic ATS Scoring System (0-100)",
    "Template Switching (Classic, Modern, Minimal)",
    "PDF Export with Clean Formatting",
    "Data Persistence (LocalStorage)",
    "Validation Logic (Required Fields)",
    "Real-time Live Preview",
    "Mobile Responsiveness",
    "Color Theme Customization",
    "Zero Console Errors on Load"
];

// ——— State ———
let currentStepIndex = 0;
const STORAGE_PREFIX = 'rb_step_';

// ——— DOM Elements ———
const els = {
    stepIndicator: document.getElementById('step-indicator'),
    statusBadge: document.getElementById('status-badge'),
    contextHeader: document.getElementById('context-header'),
    stepTitle: document.getElementById('step-title'),
    stepDesc: document.getElementById('step-desc'),
    workspaceRow: document.getElementById('workspace-row'), // For toggling visibility
    workspaceContent: document.getElementById('workspace-content'),
    promptText: document.getElementById('prompt-text'),
    btnCopy: document.getElementById('btn-copy'),
    btnWorked: document.getElementById('btn-worked'),
    btnError: document.getElementById('btn-error'),
    btnScreenshot: document.getElementById('btn-screenshot'),
    artifactContainer: document.getElementById('artifact-container'),
    artifactInput: document.getElementById('artifact-input'),
    btnSaveArtifact: document.getElementById('btn-save-artifact'),
    btnPrev: document.getElementById('btn-prev'),
    btnNext: document.getElementById('btn-next'),
    footerStatus: document.getElementById('footer-status'),
    proofPage: document.getElementById('proof-page'),
    proofStepList: document.getElementById('proof-step-list'),
    proofChecklist: document.getElementById('proof-checklist'),
    proofLovable: document.getElementById('proof-lovable-link'),
    proofGithub: document.getElementById('proof-github-link'),
    proofDeploy: document.getElementById('proof-deploy-link'),
    btnCopySubmission: document.getElementById('btn-copy-submission'),
    shippedMessage: document.getElementById('shipped-message')
};

// ——— Init ———
function init() {
    window.addEventListener('hashchange', handleRoute);

    // Event Listeners
    els.btnCopy.addEventListener('click', copyPrompt);
    els.btnWorked.addEventListener('click', showArtifactInput);
    els.btnError.addEventListener('click', showArtifactInput);
    els.btnScreenshot.addEventListener('click', showArtifactInput);
    els.btnSaveArtifact.addEventListener('click', saveArtifact);
    els.btnPrev.addEventListener('click', () => navigate(currentStepIndex - 1));
    els.btnNext.addEventListener('click', () => navigate(currentStepIndex + 1));
    els.btnCopySubmission.addEventListener('click', copyFinalSubmission);

    // Proof Page Persistence Listeners
    els.proofLovable.addEventListener('input', (e) => handleProofInput('lovable', e.target.value));
    els.proofGithub.addEventListener('input', (e) => handleProofInput('github', e.target.value));
    els.proofDeploy.addEventListener('input', (e) => handleProofInput('deploy', e.target.value));

    handleRoute(); // Initial load
}

// ——— Routing ———
function handleRoute() {
    const hash = window.location.hash.slice(1);

    // 1. Check for Proof Page
    if (hash === '/rb/proof') {
        if (!areAllStepsComplete()) {
            const firstIncomplete = getFirstIncompleteStepIndex();
            navigate(firstIncomplete);
            return;
        }
        showProofPage();
        return;
    }

    // 2. Check for Specific Step
    const stepMatch = STEPS.find(s => `/rb/${s.id}` === hash);
    if (stepMatch) {
        const targetIndex = STEPS.indexOf(stepMatch);
        if (!canAccessStep(targetIndex)) {
            const allowedIndex = getFirstIncompleteStepIndex();
            if (targetIndex !== allowedIndex) {
                navigate(allowedIndex);
                return;
            }
        }
        currentStepIndex = targetIndex;
        renderStep(currentStepIndex);
    } else {
        const firstIncomplete = getFirstIncompleteStepIndex();
        navigate(firstIncomplete);
    }
}

function navigate(index) {
    if (index >= 0 && index < STEPS.length) {
        window.location.hash = `/rb/${STEPS[index].id}`;
    } else if (index === STEPS.length) {
        window.location.hash = '/rb/proof';
    }
}

// ——— Guard Logic ———
function isStepComplete(index) {
    return !!localStorage.getItem(`${STORAGE_PREFIX}${index + 1}_artifact`);
}

function canAccessStep(index) {
    if (index === 0) return true;
    return isStepComplete(index - 1);
}

function getFirstIncompleteStepIndex() {
    for (let i = 0; i < STEPS.length; i++) {
        if (!isStepComplete(i)) return i;
    }
    return STEPS.length;
}

function areAllStepsComplete() {
    return STEPS.every((_, i) => isStepComplete(i));
}

// ——— Render Steps ———
function renderStep(index) {
    const step = STEPS[index];
    els.stepIndicator.innerText = `Project 3 — Step ${index + 1} of ${STEPS.length}`;
    els.stepTitle.innerText = step.title;
    els.stepDesc.innerText = step.desc;
    els.promptText.value = step.prompt;

    els.artifactContainer.hidden = true;
    els.artifactInput.value = '';
    els.workspaceContent.innerHTML = `<h3>${step.title}</h3><p>Use the prompt on the right to generate content.</p>`;

    const savedArtifact = localStorage.getItem(`${STORAGE_PREFIX}${index + 1}_artifact`);
    if (savedArtifact) {
        els.statusBadge.innerText = 'Completed';
        els.statusBadge.className = 'kn-badge kn-badge--success';
        els.btnNext.disabled = false;
        els.artifactContainer.hidden = false;
        els.artifactInput.value = savedArtifact;
    } else {
        els.statusBadge.innerText = 'In Progress';
        els.statusBadge.className = 'kn-badge kn-badge--in-progress';
        els.btnNext.disabled = true;
    }

    els.btnPrev.disabled = index === 0;
    els.workspaceRow.hidden = false;
    els.proofPage.hidden = true;
    els.contextHeader.hidden = false;

    updateFooter();
}

// ——— Proof Page Logic ———
function showProofPage() {
    els.workspaceRow.hidden = true;
    els.contextHeader.hidden = true;
    els.proofPage.hidden = false;
    els.stepIndicator.innerText = "Project 3 — Proof";

    // Load saved proof data
    els.proofLovable.value = localStorage.getItem('rb_proof_lovable') || '';
    els.proofGithub.value = localStorage.getItem('rb_proof_github') || '';
    els.proofDeploy.value = localStorage.getItem('rb_proof_deploy') || '';

    renderProofList();
    renderChecklist();
    updateShippingStatus(); // Initial Logic Check
    updateFooter();
}

function renderProofList() {
    els.proofStepList.innerHTML = '';
    STEPS.forEach((step, i) => {
        const artifact = localStorage.getItem(`${STORAGE_PREFIX}${i + 1}_artifact`);
        const li = document.createElement('li');
        li.className = artifact ? 'completed' : 'pending';
        li.innerHTML = `<span>${i + 1}. ${step.title}</span><span>${artifact ? '✅' : '⚪'}</span>`;
        els.proofStepList.appendChild(li);
    });
}

function renderChecklist() {
    els.proofChecklist.innerHTML = '';

    const savedChecks = JSON.parse(localStorage.getItem('rb_proof_checklist') || '[]');

    CHECKLIST_ITEMS.forEach((item, index) => {
        const li = document.createElement('li');
        const isChecked = savedChecks.includes(index);

        li.innerHTML = `
            <input type="checkbox" id="check-${index}" ${isChecked ? 'checked' : ''}>
            <label for="check-${index}">${item}</label>
        `;

        const checkbox = li.querySelector('input');
        checkbox.addEventListener('change', () => toggleChecklistItem(index, checkbox.checked));

        els.proofChecklist.appendChild(li);
    });
}

function toggleChecklistItem(index, isChecked) {
    const savedChecks = JSON.parse(localStorage.getItem('rb_proof_checklist') || '[]');
    let newChecks;

    if (isChecked) {
        if (!savedChecks.includes(index)) newChecks = [...savedChecks, index];
        else newChecks = savedChecks;
    } else {
        newChecks = savedChecks.filter(i => i !== index);
    }

    localStorage.setItem('rb_proof_checklist', JSON.stringify(newChecks));
    updateShippingStatus();
}

function handleProofInput(key, value) {
    localStorage.setItem(`rb_proof_${key}`, value);
    updateShippingStatus();
}

function isValidURL(string) {
    try {
        new URL(string);
        return true;
    } catch (_) {
        return false;
    }
}

function getShippingState() {
    const stepsDone = areAllStepsComplete();

    const l = localStorage.getItem('rb_proof_lovable') || '';
    const g = localStorage.getItem('rb_proof_github') || '';
    const d = localStorage.getItem('rb_proof_deploy') || '';
    const linksValid = isValidURL(l) && isValidURL(g) && isValidURL(d);

    const savedChecks = JSON.parse(localStorage.getItem('rb_proof_checklist') || '[]');
    const allChecksPassed = savedChecks.length === CHECKLIST_ITEMS.length;

    return { stepsDone, linksValid, allChecksPassed };
}

function updateShippingStatus() {
    const { stepsDone, linksValid, allChecksPassed } = getShippingState();
    const isShipped = stepsDone && linksValid && allChecksPassed;

    if (isShipped) {
        els.statusBadge.innerText = 'Shipped';
        els.statusBadge.className = 'kn-badge kn-badge--success';
        els.shippedMessage.hidden = false;

        // Save final submission ready state? Not strictly needed but good for persistence
        localStorage.setItem('rb_is_shipped', 'true');
    } else {
        els.statusBadge.innerText = 'In Progress';
        els.statusBadge.className = 'kn-badge kn-badge--neutral'; // Or in-progress
        els.shippedMessage.hidden = true;
        localStorage.removeItem('rb_is_shipped');
    }
}

// ——— Shared Logic ———
function showArtifactInput() {
    els.artifactContainer.hidden = false;
    els.artifactInput.focus();
}

function saveArtifact() {
    const val = els.artifactInput.value.trim();
    if (!val) { alert("Please enter a value."); return; }

    const key = `${STORAGE_PREFIX}${currentStepIndex + 1}_artifact`;
    localStorage.setItem(key, val);

    els.btnNext.disabled = false;
    els.statusBadge.innerText = 'Completed';
    els.statusBadge.className = 'kn-badge kn-badge--success';
    updateFooter();
}

function copyPrompt() {
    navigator.clipboard.writeText(els.promptText.value);
    const originalText = els.btnCopy.innerText;
    els.btnCopy.innerText = "Copied!";
    setTimeout(() => els.btnCopy.innerText = originalText, 2000);
}

function updateFooter() {
    let completed = 0;
    STEPS.forEach((step, i) => {
        if (localStorage.getItem(`${STORAGE_PREFIX}${i + 1}_artifact`)) completed++;
    });
    els.footerStatus.innerText = `${completed}/${STEPS.length} Steps Completed`;
}

function copyFinalSubmission() {
    // Collect Data
    const lovable = els.proofLovable.value || '';
    const github = els.proofGithub.value || '';
    const deploy = els.proofDeploy.value || '';

    // Validate again for the clipboard action (optional, but good UX)
    if (!areAllStepsComplete()) { alert("Please complete all steps first."); return; }

    // Construct Text
    const lines = [
        "------------------------------------------",
        "AI Resume Builder — Final Submission",
        "",
        `Lovable Project: ${lovable}`,
        `GitHub Repository: ${github}`,
        `Live Deployment: ${deploy}`,
        "",
        "Core Capabilities:",
        "- Structured resume builder",
        "- Deterministic ATS scoring",
        "- Template switching",
        "- PDF export with clean formatting",
        "- Persistence + validation checklist",
        "------------------------------------------"
    ];

    const finalString = lines.join('\n');
    navigator.clipboard.writeText(finalString);

    els.btnCopySubmission.innerText = "Copied!";
    setTimeout(() => els.btnCopySubmission.innerText = "Copy Final Submission", 3000);
}

// Start
init();
