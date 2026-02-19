/**
 * AI Resume Builder - Application Logic
 * Handles Routing, State Management, Autosave, Template Selection, Color Customization, ATS Scoring, and Live Preview.
 */

// ——— State ———
let STATE = {
    template: 'classic',
    color: '#2e7d32', // Default Forest Green
    resumeData: {
        personal: { name: '', email: '', phone: '', location: '', linkedin: '', github: '', portfolio: '' },
        summary: '',
        education: [],
        experience: [],
        projects: [],
        skills: { technical: [], soft: [], tools: [] }
    }
};

const ROUTES = {
    'home': 'page-home',
    'builder': 'page-builder',
    'preview': 'page-preview',
    'proof': 'page-proof'
};

// ——— DOM Elements ———
const els = {
    navLinks: document.querySelectorAll('.kn-nav__link'),
    pages: document.querySelectorAll('.kn-page'),
    inputs: {
        personal: document.querySelectorAll('#page-builder .kn-input[id^="input-"]'),
        summary: document.getElementById('input-summary')
    },
    lists: {
        experience: document.getElementById('experience-list'),
        education: document.getElementById('education-list'),
        projects: document.getElementById('projects-list')
    },
    buttons: {
        loadSample: document.getElementById('btn-load-sample'),
        addExp: document.getElementById('btn-add-exp'),
        addEdu: document.getElementById('btn-add-edu'),
        addProj: document.getElementById('btn-add-proj'),
        copyProof: document.getElementById('btn-copy-proof')
    },
    preview: document.getElementById('resume-preview'),
    previewFull: document.getElementById('resume-preview-full')
};

// ——— Init ———
function init() {
    loadData(); // Load from localStorage

    // Apply Saved Color
    document.documentElement.style.setProperty('--accent-color', STATE.color || '#2e7d32');

    // Event Listeners
    window.addEventListener('hashchange', handleRoute);

    // Personal Inputs
    document.querySelectorAll('#page-builder input[id^="input-"], #input-summary').forEach(input => {
        input.addEventListener('input', handleInput);
    });

    // Skills - Tag Inputs
    ['technical', 'soft', 'tools'].forEach(cat => {
        const input = document.getElementById(`input-skill-${cat}`);
        if (input) {
            input.addEventListener('keydown', (e) => handleTagInput(e, cat));
        }
    });

    const suggestBtn = document.getElementById('btn-suggest-skills');
    if (suggestBtn) suggestBtn.addEventListener('click', suggestSkills);

    // Buttons
    if (els.buttons.loadSample) els.buttons.loadSample.addEventListener('click', loadSampleData);
    if (els.buttons.addExp) els.buttons.addExp.addEventListener('click', () => addDynamicItem('experience'));
    if (els.buttons.addEdu) els.buttons.addEdu.addEventListener('click', () => addDynamicItem('education'));
    if (els.buttons.addProj) els.buttons.addProj.addEventListener('click', () => addDynamicItem('projects'));
    if (els.buttons.copyProof) els.buttons.copyProof.addEventListener('click', copyFinalSubmission);

    // Inputs for Proof Logic
    const proofInputs = ['proof-lovable', 'proof-github', 'proof-deploy'];
    proofInputs.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('input', updateShippedStatus);
    });

    // Export Actions
    const btnCopyText = document.getElementById('btn-copy-text');
    if (btnCopyText) btnCopyText.addEventListener('click', copyResumeAsText);

    // PDF Download Toast
    const btnDownload = document.getElementById('btn-download-pdf');
    if (btnDownload) {
        btnDownload.addEventListener('click', () => {
            const toast = document.createElement('div');
            toast.style.position = 'fixed';
            toast.style.bottom = '20px';
            toast.style.right = '20px';
            toast.style.background = '#333';
            toast.style.color = '#fff';
            toast.style.padding = '10px 20px';
            toast.style.borderRadius = '4px';
            toast.style.zIndex = '9999';
            toast.innerHTML = '✅ PDF export ready! Check your downloads.';
            document.body.appendChild(toast);
            setTimeout(() => toast.remove(), 3000);
            setTimeout(() => window.print(), 500);
        });
    }

    // Template Picker
    document.querySelectorAll('.kn-template-option').forEach(opt => {
        opt.addEventListener('click', handleTemplateSwitch);
    });

    // Color Picker
    document.querySelectorAll('.kn-color-swatch').forEach(btn => {
        btn.addEventListener('click', handleColorSwitch);
    });

    // Initial Load
    handleRoute();
    updateThemeUI();
    renderPreview();
    renderATS();

    // Check if we are on proof page to render init
    if (window.location.hash === '#/proof') renderProof();
}

// ——— Autosave & Persistence ———
function saveData() {
    localStorage.setItem('resumeBuilderData', JSON.stringify(STATE));
}

function loadData() {
    const stored = localStorage.getItem('resumeBuilderData');
    if (stored) {
        try {
            const parsed = JSON.parse(stored);
            STATE = {
                template: parsed.template || 'classic',
                color: parsed.color || '#2e7d32',
                resumeData: {
                    ...STATE.resumeData,
                    ...parsed.resumeData,
                    personal: { ...STATE.resumeData.personal, ...(parsed.resumeData?.personal || {}) },
                    skills: (typeof parsed.resumeData?.skills === 'string')
                        ? { technical: parsed.resumeData.skills.split(',').filter(s => s.trim()), soft: [], tools: [] }
                        : { ...STATE.resumeData.skills, ...(parsed.resumeData?.skills || {}) }
                }
            };
            syncUI();

            // Restore Proof Inputs if any
            const proofStorage = JSON.parse(localStorage.getItem('rb_final_submission') || '{}');
            const l = document.getElementById('proof-lovable');
            const g = document.getElementById('proof-github');
            const d = document.getElementById('proof-deploy');
            if (l) l.value = proofStorage.lovable || '';
            if (g) g.value = proofStorage.github || '';
            if (d) d.value = proofStorage.deploy || '';

        } catch (e) {
            console.error("Failed to load save data", e);
        }
    }
}

// ... existing syncUI ...

// ——— Routing ———
function handleRoute() {
    const hash = window.location.hash.slice(1) || '/';
    const routeName = hash === '/' ? 'home' : hash.substring(1);

    els.navLinks.forEach(link => {
        link.classList.toggle('kn-nav__link--active', link.getAttribute('data-route') === routeName);
    });

    const targetId = ROUTES[routeName] || 'page-home';
    els.pages.forEach(page => {
        page.hidden = page.id !== targetId;
    });

    if (routeName === 'preview') {
        if (els.previewFull && els.preview) {
            els.previewFull.innerHTML = els.preview.innerHTML;
            els.previewFull.className = els.preview.className + ' kn-resume-sheet--full';
        }
    }

    if (routeName === 'proof') {
        renderProof();
    }
}

// ... existing logic ...

// ——— Proof System Logic ———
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

// Replicated from Build Track for visualization
const BUILD_STEPS = [
    "Problem Statement",
    "Market Research",
    "System Architecture",
    "High-Level Design (HLD)",
    "Low-Level Design (LLD)",
    "Core Build",
    "Testing & QA",
    "Deployment & Launch"
];

function renderProof() {
    // 1. Render Steps
    const stepList = document.getElementById('proof-step-list');
    if (stepList) {
        stepList.innerHTML = '';
        let completedCount = 0;
        BUILD_STEPS.forEach((title, i) => {
            // Check cross-app persistence if possible, otherwise assume we just show the list
            // NOTE: Since index.html and this share origin, we can read 'rb_step_X_artifact'
            const artifact = localStorage.getItem(`rb_step_${i + 1}_artifact`);
            if (artifact) completedCount++;

            const li = document.createElement('li');
            li.className = artifact ? 'completed' : '';
            li.innerHTML = `<span>${i + 1}. ${title}</span><span>${artifact ? '✅' : '⚪'}</span>`;
            stepList.appendChild(li);
        });
    }

    // 2. Render Checklist
    const checklist = document.getElementById('proof-checklist');
    if (checklist && checklist.children.length === 0) {
        // Only render if empty to avoid wiping state on re-render
        const savedChecks = JSON.parse(localStorage.getItem('rb_proof_checklist_state') || '[]');

        CHECKLIST_ITEMS.forEach((item, index) => {
            const li = document.createElement('li');
            const isChecked = savedChecks.includes(index);
            li.innerHTML = `
                <input type="checkbox" id="check-${index}" ${isChecked ? 'checked' : ''}>
                <label for="check-${index}">${item}</label>
            `;
            const box = li.querySelector('input');
            box.addEventListener('change', () => {
                toggleChecklistItem(index, box.checked);
                updateShippedStatus();
            });
            checklist.appendChild(li);
        });
    }

    updateShippedStatus();
}

function toggleChecklistItem(index, isChecked) {
    const savedChecks = JSON.parse(localStorage.getItem('rb_proof_checklist_state') || '[]');
    let newChecks;
    if (isChecked) {
        if (!savedChecks.includes(index)) newChecks = [...savedChecks, index];
        else newChecks = savedChecks;
    } else {
        newChecks = savedChecks.filter(i => i !== index);
    }
    localStorage.setItem('rb_proof_checklist_state', JSON.stringify(newChecks));
}

function updateShippedStatus() {
    // 1. Check Steps
    const stepsDone = BUILD_STEPS.every((_, i) => localStorage.getItem(`rb_step_${i + 1}_artifact`));

    // 2. Check Links
    const l = document.getElementById('proof-lovable')?.value || '';
    const g = document.getElementById('proof-github')?.value || '';
    const d = document.getElementById('proof-deploy')?.value || '';

    const isValidURL = (s) => { try { new URL(s); return true; } catch { return false; } };
    const linksValid = isValidURL(l) && isValidURL(g) && isValidURL(d);

    // Save Links
    localStorage.setItem('rb_final_submission', JSON.stringify({ lovable: l, github: g, deploy: d }));

    // 3. Check Checklist
    const savedChecks = JSON.parse(localStorage.getItem('rb_proof_checklist_state') || '[]');
    const checklistDone = savedChecks.length === CHECKLIST_ITEMS.length;

    const shippedMsg = document.getElementById('shipped-message');
    if (shippedMsg) {
        if (stepsDone && linksValid && checklistDone) {
            shippedMsg.hidden = false;
        } else {
            shippedMsg.hidden = true;
        }
    }
}

function copyFinalSubmission() {
    updateShippedStatus(); // Ensure state is fresh

    const l = document.getElementById('proof-lovable')?.value || 'N/A';
    const g = document.getElementById('proof-github')?.value || 'N/A';
    const d = document.getElementById('proof-deploy')?.value || 'N/A';

    const lines = [
        "------------------------------------------",
        "AI Resume Builder — Final Submission",
        "",
        `Lovable Project: ${l}`,
        `GitHub Repository: ${g}`,
        `Live Deployment: ${d}`,
        "",
        "Core Capabilities:",
        "- Structured resume builder",
        "- Deterministic ATS scoring",
        "- Template switching",
        "- PDF export with clean formatting",
        "- Persistence + validation checklist",
        "------------------------------------------"
    ];

    const text = lines.join('\n');
    navigator.clipboard.writeText(text);

    const btn = document.getElementById('btn-copy-proof');
    if (btn) {
        const original = btn.innerText;
        btn.innerText = "Copied!";
        setTimeout(() => btn.innerText = original, 2000);
    }
}


// ——— Logic ———
function handleInput(e) {
    const id = e.target.id;
    const val = e.target.value;

    if (id.startsWith('input-')) {
        const field = id.replace('input-', '');
        if (['name', 'email', 'phone', 'location', 'linkedin', 'github', 'portfolio'].includes(field)) {
            STATE.resumeData.personal[field] = val;
        } else if (field === 'summary') {
            STATE.resumeData.summary = val;
        }
    }

    saveData();
    renderPreview();
    renderATS();
}

// ——— Theme Switching (Template & Color) ———
function handleTemplateSwitch(e) {
    const opt = e.currentTarget;
    if (!opt) return;

    const template = opt.dataset.template;
    STATE.template = template;
    saveData();
    updateThemeUI();
    renderPreview();
}

function handleColorSwitch(e) {
    const btn = e.currentTarget;
    if (!btn) return;

    const color = btn.dataset.color;
    STATE.color = color;
    document.documentElement.style.setProperty('--accent-color', color);

    saveData();
    updateThemeUI();
    renderPreview();
}

function updateThemeUI() {
    document.querySelectorAll('.kn-template-option').forEach(opt => {
        opt.classList.toggle('active', opt.dataset.template === STATE.template);
    });

    document.querySelectorAll('.kn-color-swatch').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.color === STATE.color);
    });
}

// ——— Skills & Tags Logic ———
function handleTagInput(e, category) {
    if (e.key === 'Enter') {
        e.preventDefault();
        const val = e.target.value.trim();
        if (val) {
            if (!STATE.resumeData.skills[category]) STATE.resumeData.skills[category] = [];

            if (!STATE.resumeData.skills[category].includes(val)) {
                STATE.resumeData.skills[category].push(val);
                saveData();
                renderTags();
                renderPreview();
                renderATS();
            }
            e.target.value = '';
        }
    }
}

function removeTag(category, index) {
    if (STATE.resumeData.skills[category]) {
        STATE.resumeData.skills[category].splice(index, 1);
        saveData();
        renderTags();
        renderPreview();
        renderATS();
    }
}

function renderTags() {
    ['technical', 'soft', 'tools'].forEach(cat => {
        const container = document.getElementById(`tag-container-${cat}`);
        const input = document.getElementById(`input-skill-${cat}`);
        const countSpan = document.getElementById(`count-${cat}`);

        if (!container || !input) return;

        Array.from(container.getElementsByClassName('kn-tag')).forEach(el => el.remove());

        const skills = STATE.resumeData.skills[cat] || [];
        if (countSpan) countSpan.innerText = `(${skills.length})`;

        skills.forEach((skill, index) => {
            const tag = document.createElement('span');
            tag.className = 'kn-tag';
            tag.innerHTML = `${skill} <span class="kn-tag-remove" onclick="removeTag('${cat}', ${index})">&times;</span>`;
            container.insertBefore(tag, input);
        });
    });
}

function suggestSkills() {
    const suggestions = {
        technical: ['JavaScript', 'React', 'Node.js', 'Python', 'SQL', 'Git', 'HTML5', 'CSS3'],
        soft: ['Communication', 'Teamwork', 'Problem Solving', 'Leadership'],
        tools: ['VS Code', 'Jira', 'Figma', 'Docker']
    };

    const btn = document.getElementById('btn-suggest-skills');
    if (!btn) return;
    const originalText = btn.innerText;
    btn.innerText = 'Thinking...';
    btn.disabled = true;

    setTimeout(() => {
        let added = false;
        ['technical', 'soft', 'tools'].forEach(cat => {
            if (!STATE.resumeData.skills[cat]) STATE.resumeData.skills[cat] = [];

            suggestions[cat].forEach(s => {
                if (!STATE.resumeData.skills[cat].includes(s)) {
                    STATE.resumeData.skills[cat].push(s);
                    added = true;
                }
            });
        });

        if (added) {
            saveData();
            renderTags();
            renderPreview();
            renderATS();
        }

        btn.innerText = originalText;
        btn.disabled = false;
    }, 800);
}

function renderProjectTags(container, tags) {
    if (!container) return;
    Array.from(container.getElementsByClassName('kn-tag')).forEach(el => el.remove());
    const input = container.querySelector('input');
    if (!input) return;

    (tags || []).forEach(tag => {
        const span = document.createElement('span');
        span.className = 'kn-tag';
        span.innerHTML = `${tag} <span class="kn-tag-remove">&times;</span>`;
        const closeBtn = span.querySelector('.kn-tag-remove');
        closeBtn.onclick = () => {
            span.remove();
            updateDynamicData('projects');
        };
        container.insertBefore(span, input);
    });
}

// ——— Dynamic Lists ———
function addDynamicItem(type, data = null) {
    const list = els.lists[type];
    if (!list) return;

    const div = document.createElement('div');
    div.className = `kn-dynamic-item ${type === 'projects' ? 'kn-card' : ''}`;
    div.innerHTML = getDynamicItemHTML(type);
    list.appendChild(div);

    const inputs = div.querySelectorAll('[data-key]');

    if (data) {
        inputs.forEach(input => {
            if (data[input.dataset.key]) input.value = data[input.dataset.key];
        });

        if (type === 'projects') {
            if (data.name) {
                const titleEl = div.querySelector('.kn-card-title');
                if (titleEl) titleEl.innerText = data.name;
            }
            if (data.techStack) {
                const container = div.querySelector('.kn-tag-container-project');
                renderProjectTags(container, data.techStack);
            }
        }
    }

    inputs.forEach(input => {
        input.addEventListener('input', (e) => {
            updateDynamicData(type);
            if (type === 'projects' && input.dataset.key === 'name') {
                const titleEl = div.querySelector('.kn-card-title');
                if (titleEl) titleEl.innerText = input.value || 'New Project';
            }
            if (input.maxLength > 0) {
                const counter = input.nextElementSibling;
                if (counter && counter.classList.contains('kn-char-counter')) {
                    counter.innerText = `${input.value.length}/${input.maxLength}`;
                }
            }
        });
    });

    if (type === 'projects') {
        const tagInput = div.querySelector('.kn-tag-input-project');
        const tagContainer = div.querySelector('.kn-tag-container-project');

        if (tagInput && tagContainer) {
            tagInput.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    const val = e.target.value.trim();
                    if (val) {
                        const span = document.createElement('span');
                        span.className = 'kn-tag';
                        span.innerHTML = `${val} <span class="kn-tag-remove">&times;</span>`;
                        span.querySelector('.kn-tag-remove').onclick = () => {
                            span.remove();
                            updateDynamicData(type);
                        };
                        tagContainer.insertBefore(span, tagInput);
                        e.target.value = '';
                        updateDynamicData(type);
                    }
                }
            });
        }
    }

    if (!data) updateDynamicData(type);
}

function getDynamicItemHTML(type) {
    if (type === 'experience') {
        return `
            <div class="kn-form-row">
                <input type="text" class="kn-input" data-key="role" placeholder="Role / Title">
                <input type="text" class="kn-input" data-key="company" placeholder="Company">
            </div>
            <div class="kn-form-row">
                <input type="text" class="kn-input" data-key="duration" placeholder="Duration (e.g. 2020 - Present)">
            </div>
            <textarea class="kn-textarea" data-key="details" rows="3" placeholder="Job details..."></textarea>
            <button type="button" class="kn-btn kn-btn--danger kn-btn--sm" onclick="this.parentElement.remove(); updateDynamicData('${type}')">Remove</button>
        `;
    } else if (type === 'education') {
        return `
            <div class="kn-form-row">
                <input type="text" class="kn-input" data-key="degree" placeholder="Degree">
                <input type="text" class="kn-input" data-key="school" placeholder="School / University">
            </div>
            <div class="kn-form-row">
                <input type="text" class="kn-input" data-key="year" placeholder="Year">
            </div>
             <button type="button" class="kn-btn kn-btn--danger kn-btn--sm" onclick="this.parentElement.remove(); updateDynamicData('${type}')">Remove</button>
         `;
    } else if (type === 'projects') {
        return `
            <div class="kn-card-header" onclick="this.parentElement.classList.toggle('collapsed')">
                <span class="kn-card-title">New Project</span>
                <span class="kn-chevron">▼</span>
            </div>
            <div class="kn-card-body">
                <div class="kn-form-row">
                    <input type="text" class="kn-input" data-key="name" placeholder="Project Title">
                </div>
                <div class="kn-form-row">
                    <input type="text" class="kn-input" data-key="link" placeholder="Live URL">
                    <input type="text" class="kn-input" data-key="github" placeholder="GitHub URL">
                </div>
                <div class="kn-form-group">
                    <label class="kn-label--sm">Tech Stack</label>
                    <div class="kn-tag-container kn-tag-container-project">
                        <input type="text" class="kn-input kn-tag-input-project" placeholder="Type & Enter">
                    </div>
                </div>
                <div class="kn-form-group">
                     <textarea class="kn-textarea" data-key="desc" rows="3" maxlength="200" placeholder="Description (Max 200 chars)"></textarea>
                     <div class="kn-char-counter">0/200</div>
                </div>
                <button type="button" class="kn-btn kn-btn--danger kn-btn--sm" onclick="this.closest('.kn-dynamic-item').remove(); updateDynamicData('${type}')">Delete Project</button>
            </div>
        `;
    }
}

function updateDynamicData(type) {
    const list = els.lists[type];
    if (!list) return;
    const items = [];
    list.querySelectorAll('.kn-dynamic-item').forEach(item => {
        const obj = {};
        item.querySelectorAll('[data-key]').forEach(input => {
            obj[input.dataset.key] = input.value;
        });

        if (type === 'projects') {
            obj.techStack = [];
            item.querySelectorAll('.kn-tag').forEach(t => {
                const clone = t.cloneNode(true);
                if (clone.querySelector('.kn-tag-remove')) clone.querySelector('.kn-tag-remove').remove();
                obj.techStack.push(clone.innerText.trim());
            });
        }

        items.push(obj);
    });
    STATE.resumeData[type] = items;
    saveData();
    renderPreview();
    renderATS();
}


// ——— Rendering ———
function renderPreview() {
    const d = STATE.resumeData;
    if (!d) return;

    const p = d.personal;
    const template = STATE.template || 'classic';
    els.preview.className = `kn-resume-sheet kn-template-${template}`;

    const contactHTML = `
        <div class="resume-contact">
            ${[p.email, p.phone, p.location].filter(Boolean).join(' | ')}
        </div>
        <div class="resume-contact">
            ${[p.linkedin, p.github, p.portfolio].filter(Boolean).join(' | ')}
        </div>
    `;

    const contactHTMLVertical = `
        <div class="resume-contact-block">
             ${[p.email, p.phone, p.location, p.linkedin, p.github, p.portfolio].filter(Boolean).map(x => `<div>${x}</div>`).join('')}
        </div>
    `;

    let skillsHTML = '';
    if (d.skills) {
        if (typeof d.skills === 'object' && !Array.isArray(d.skills)) {
            const tech = d.skills.technical || [];
            const soft = d.skills.soft || [];
            const tools = d.skills.tools || [];

            if (tech.length || soft.length || tools.length) {
                skillsHTML += `<section class="resume-section"><div class="resume-section-title">Skills</div>`;
                if (tech.length) skillsHTML += `<div class="resume-item"><strong>Technical:</strong> ${tech.join(', ')}</div>`;
                if (tools.length) skillsHTML += `<div class="resume-item"><strong>Tools:</strong> ${tools.join(', ')}</div>`;
                if (soft.length) skillsHTML += `<div class="resume-item"><strong>Soft Skills:</strong> ${soft.join(', ')}</div>`;
                skillsHTML += `</section>`;
            }
        } else if (typeof d.skills === 'string' && d.skills.trim()) {
            skillsHTML += `
               <section class="resume-section">
                <div class="resume-section-title">Skills</div>
                <div class="resume-item">${d.skills}</div>
              </section>
              `;
        }
    }

    let expHTML = '';
    if (d.experience && d.experience.length) {
        expHTML += `<section class="resume-section"><div class="resume-section-title">Experience</div>`;
        d.experience.forEach(exp => {
            expHTML += `
            <div class="resume-item">
              <div class="resume-item-header">
                <span>${exp.role || 'Role'}</span>
                <span>${exp.duration || ''}</span>
              </div>
              <div class="resume-item-sub">${exp.company || 'Company'}</div>
              <div class="resume-list">${(exp.details || '').replace(/\n/g, '<br>')}</div>
            </div>`;
        });
        expHTML += `</section>`;
    }

    let eduHTML = '';
    if (d.education && d.education.length) {
        eduHTML += `<section class="resume-section"><div class="resume-section-title">Education</div>`;
        d.education.forEach(edu => {
            eduHTML += `
            <div class="resume-item">
                <div class="resume-item-header">
                    <span>${edu.school || 'School'}</span>
                    <span>${edu.year || ''}</span>
                </div>
                <div class="resume-item-sub">${edu.degree || 'Degree'}</div>
            </div>`;
        });
        eduHTML += `</section>`;
    }

    let projHTML = '';
    if (d.projects && d.projects.length) {
        projHTML += `<section class="resume-section"><div class="resume-section-title">Projects</div>`;
        d.projects.forEach(proj => {
            const stack = proj.techStack || [];
            const techStackHTML = stack.length
                ? `<div style="font-size: 0.85em; color: #555; margin-top:2px;"><em>Stack: ${stack.join(', ')}</em></div>`
                : '';

            const links = [];
            if (proj.link) links.push(`<a href="${proj.link}" target="_blank" style="color:black;">[Live]</a>`);
            if (proj.github) links.push(`<a href="${proj.github}" target="_blank" style="color:black;">[GitHub]</a>`);

            projHTML += `
            <div class="resume-item">
                <div class="resume-item-header">
                    <span>${proj.name || 'Project'}</span>
                    <span style="font-size:0.8em; font-weight:normal;">${links.join(' ')}</span>
                </div>
                ${techStackHTML}
                <div class="resume-item">${proj.desc || ''}</div>
            </div>`;
        });
        projHTML += `</section>`;
    }

    let html = '';

    if (template === 'modern') {
        html = `
        <div class="resume-sidebar">
            <h1 class="resume-name">${p.name || 'Your Name'}</h1>
            ${contactHTMLVertical}
            <div style="margin-top:30px">
                ${skillsHTML}
            </div>
        </div>
        <div class="resume-main">
            ${d.summary ? `<section class="resume-section"><div class="resume-section-title">Summary</div><div class="resume-item">${d.summary}</div></section>` : ''}
            ${expHTML}
            ${projHTML}
            ${eduHTML}
        </div>
        `;
    } else {
        html = `
        <header class="resume-header">
          <h1 class="resume-name">${p.name || 'Your Name'}</h1>
          ${contactHTML}
        </header>
        ${d.summary ? `<section class="resume-section"><div class="resume-section-title">Summary</div><div class="resume-item">${d.summary}</div></section>` : ''}
        ${skillsHTML}
        ${expHTML}
        ${projHTML}
        ${eduHTML}
        `;
    }

    els.preview.innerHTML = html;
}

// ——— ATS Scoring System ———
function calculateATS() {
    let score = 0;
    const suggestions = [];
    const d = STATE.resumeData;
    const p = d.personal || {};

    // 1. Name (+10)
    if (p.name && p.name.trim().length > 0) score += 10;
    else suggestions.push("Add your full name (+10)");

    // 2. Email (+10)
    if (p.email && p.email.trim().length > 0) score += 10;
    else suggestions.push("Add your email address (+10)");

    // 3. Summary > 50 chars (+10)
    if ((d.summary || '').trim().length > 50) score += 10;
    else suggestions.push("Write a longer professional summary (> 50 chars) (+10)");

    // 4. Experience >= 1 with bullets (+15)
    let hasExp = false;
    if (d.experience && d.experience.length > 0) {
        if (d.experience.some(exp => exp.details && exp.details.trim().length > 0)) {
            score += 15;
            hasExp = true;
        }
    }
    if (!hasExp) suggestions.push("Add at least 1 work experience with details (+15)");

    // 5. Education >= 1 (+10)
    if (d.education && d.education.length > 0) score += 10;
    else suggestions.push("Add your education background (+10)");

    // 6. Skills >= 5 (+10)
    let skillCount = (d.skills.technical?.length || 0) + (d.skills.soft?.length || 0) + (d.skills.tools?.length || 0);
    if (skillCount >= 5) score += 10;
    else suggestions.push(`Add more skills (target 5+). Current: ${skillCount} (+10)`);

    // 7. Projects >= 1 (+10)
    if (d.projects && d.projects.length > 0) score += 10;
    else suggestions.push("Add at least 1 project (+10)");

    // 8. Phone (+5)
    if (p.phone && p.phone.trim().length > 0) score += 5;
    else suggestions.push("Add phone number (+5)");

    // 9. LinkedIn (+5)
    if (p.linkedin && p.linkedin.trim().length > 0) score += 5;
    else suggestions.push("Add LinkedIn profile (+5)");

    // 10. GitHub (+5)
    if (p.github && p.github.trim().length > 0) score += 5;
    else suggestions.push("Add GitHub profile (+5)");

    // Summary Action Verbs (+10) logic can be added here if checking specifically

    return { score: Math.min(100, score), suggestions };
}

function renderATS() {
    const { score, suggestions } = calculateATS();

    const scoreVal = document.getElementById('ats-score-value');
    if (scoreVal) scoreVal.innerText = score;

    const circle = document.getElementById('ats-circle');
    let color = '#f44336';
    let statusText = 'Needs Work';
    let statusClass = 'text-red';

    if (score >= 71) {
        color = '#2e7d32';
        statusText = 'Strong Resume';
        statusClass = 'text-green';
    } else if (score >= 41) {
        color = '#ff9800';
        statusText = 'Getting There';
        statusClass = 'text-amber';
    }

    if (circle) circle.style.background = `conic-gradient(${color} ${score * 3.6}deg, #eee 0deg)`;

    const statusEl = document.getElementById('ats-score-status');
    if (statusEl) {
        statusEl.innerText = statusText;
        statusEl.className = `kn-ats-status ${statusClass}`;
    }

    const list = document.getElementById('ats-suggestions');
    if (list) {
        list.innerHTML = '';
        if (suggestions.length === 0) list.innerHTML = '<li style="color:#2e7d32; border:none;">🎉 Excellent! No missing items found.</li>';
        else {
            suggestions.forEach(s => {
                const li = document.createElement('li');
                li.innerText = s;
                list.appendChild(li);
            });
        }
    }
}

// ——— Export ———
function copyResumeAsText() {
    const d = STATE.resumeData;
    const p = d.personal;

    let text = `${p.name.toUpperCase()}\n`;
    text += `${[p.email, p.phone, p.location].filter(Boolean).join(' | ')}\n`;
    text += `${[p.linkedin, p.github, p.portfolio].filter(Boolean).join(' | ')}\n\n`;

    if (d.summary) text += `SUMMARY\n--------------------------------\n${d.summary}\n\n`;

    if (d.skills) {
        let skillText = '';
        if (d.skills.technical?.length) skillText += `Technical: ${d.skills.technical.join(', ')}\n`;
        if (d.skills.tools?.length) skillText += `Tools: ${d.skills.tools.join(', ')}\n`;
        if (d.skills.soft?.length) skillText += `Soft Skills: ${d.skills.soft.join(', ')}\n`;
        if (skillText) text += `SKILLS\n--------------------------------\n${skillText}\n\n`;
    }

    if (d.experience.length) {
        text += `EXPERIENCE\n--------------------------------\n`;
        d.experience.forEach(exp => {
            text += `${exp.role} | ${exp.company}\n${exp.duration}\n${exp.details}\n\n`;
        });
    }

    if (d.education.length) {
        text += `EDUCATION\n--------------------------------\n`;
        d.education.forEach(edu => {
            text += `${edu.school} | ${edu.degree}\n${edu.year}\n\n`;
        });
    }

    if (d.projects.length) {
        text += `PROJECTS\n--------------------------------\n`;
        d.projects.forEach(proj => {
            text += `${proj.name}\n${proj.desc}\n\n`;
        });
    }

    navigator.clipboard.writeText(text).then(() => alert("Resume copied to clipboard!")).catch(err => console.error(err));
}

function loadSampleData() {
    STATE.resumeData = {
        personal: { name: 'Alex Johnson', email: 'alex.j@example.com', phone: '123-456-7890', location: 'San Francisco, CA', linkedin: 'linkedin.com/in/alexj', github: 'github.com/alexj', portfolio: 'alexj.dev' },
        summary: 'Experienced Full Stack Developer with a passion for building scalable web applications. Proven track record of delivering high-quality software solutions.',
        skills: { technical: ['JavaScript', 'React', 'Node.js', 'SQL'], soft: ['Leadership', 'Problem Solving'], tools: ['AWS', 'Docker'] },
        experience: [{ role: 'Senior Developer', company: 'Tech Corp', duration: '2021 - Present', details: '• Led a team of 5 developers.\n• Improved API latency by 40%.' }],
        education: [{ degree: 'B.S. Computer Science', school: 'University of Tech', year: '2019' }],
        projects: [{ name: 'AI Resume Builder', link: 'https://builder.link', github: 'https://github.com/alexj/builder', desc: 'A web app to generate resumes using AI.', techStack: ['JavaScript', 'API'] }]
    };
    saveData();
    updateThemeUI();
    syncUI();
    renderPreview();
    renderATS();
}



init();
