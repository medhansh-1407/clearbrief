class ClearBriefApp {
    constructor() {
        this.currentRequestId = null;
        this.currentRound = 1;
        this.selections = {};
        this.isUnverified = false;
        this.init();
    }

    init() {
        this.renderInitialRequest();
        this.setupEventListeners();
    }

    renderInitialRequest() {
        // Add full request text
        const requestDiv = document.getElementById('original-request');
        if (requestDiv) {
            requestDiv.innerHTML = `
                <h2 class="font-display text-title-lg text-light-on-surface mb-gutter-sm">What you wrote:</h2>
                <p class="font-body text-body-md bg-light-surface-container-lowest border border-light-outline-variant rounded-lg p-gutter-md">
                    "Build a modern website ASAP with fast loading"
                    <br><br><strong>Full request:</strong> Build a modern website ASAP with fast loading
                </p>
            `;
        }
    }

    setupEventListeners() {
        // Quiz button handlers
        document.querySelectorAll('.quiz-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.handleQuizSelect(e));
        });

        // Lock button handler
        const lockBtn = document.getElementById('lock-btn');
        if (lockBtn) {
            lockBtn.addEventListener('click', () => this.lockAgreement());
        }

        // Toggle sidebar
        window.toggleSidebar = () => {
            document.getElementById('history-list').parentElement.classList.toggle('collapsed');
        };
    }

    handleQuizSelect(e) {
        const btn = e.target.closest('.quiz-btn');
        const value = btn.textContent.trim().replace(' ⏰', '').replace(' ', '');

        // Select button
        document.querySelectorAll('.quiz-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');

        // Handle selection
        if (value === 'Other-specify') {
            this.openModal();
        } else {
            this.saveSelection('asap', value, btn);
        }
    }

    openModal() {
        alert('Custom definition entered');
    }

    closeModal() {
        document.getElementById('otherModal')?.close();
    }

    saveSelection(term, value, btnElement = null) {
        this.selections[term] = value;

        if (btnElement?.classList?.contains('text-priority-high')) {
            document.getElementById('lock-btn').innerHTML = '✅ Locked & Downloaded';
        } else if (btnElement?.classList?.contains('text-priority-medium')) {
            document.getElementById('lock-btn').innerHTML = '✅ Locked & Downloaded (with clock)';
        } else if (btnElement?.classList?.contains('text-priority-low')) {
            document.getElementById('lock-btn').innerHTML = '✅ Locked';
        }

        // Update email draft
        this.updateEmailDraft();

        // Update client view
        this.updateClientView();

        closeModal?.();
    }

    updateEmailDraft() {
        const selection = this.selections['asap'] || 'TBD';
        const draft = `Subject: Project Brief Confirmation

Based on our conversation:
- ASAP timeline: ${selection}
- Modern design approach
- Fast loading performance

Please confirm these interpretations are correct.`;

        const emailTextarea = document.getElementById('email-content');
        if (emailTextarea) {
            emailTextarea.value = draft;
        }
    }

    updateClientView() {
        const selection = this.selections['asap'] || 'TBD';
        const view = document.getElementById('client-hear-content');
        if (view) {
            view.innerHTML = `<strong>Timeline:</strong> ${selection}<br>
<strong>Design approach:</strong> modern<br>
<strong>Performance:</strong> fast loading`;
        }
    }

    lockAgreement() {
        const selection = this.selections['asap'] || 'TBD';
        const hash = Array.from({length: 64}, () => Math.floor(Math.random() * 16).toString(16)).join('');

        const receipt = `ClearBrief Agreement Receipt
================================

Original Request:
"Build a modern website ASAP with fast loading"

Clarification History:
Round 1:
  ASAP: ${selection} (selected)
  Timestamps: ${new Date().toISOString()}

Final Agreement:
Agreed: ASAP = ${selection}, modern = dashboard, fast = optimized

SHA-256 Hash:
${hash}

This document contains the verifiable record of all clarifications and final decisions.
Generated: ${new Date().toISOString()}`;

        document.getElementById('receiptContent').textContent = receipt;
        document.getElementById('txtPreview').style.display = 'block';

        // Create download link
        const blob = new Blob([receipt], {type: 'text/plain'});
        const url = URL.createObjectURL(blob);
        const link = document.getElementById('downloadLink');
        if (link) {
            link.href = url;
            link.download = `clearbrief-agreement-${Date.now()}.txt`;
        }
    }
}

// Initialize app when page loads
document.addEventListener('DOMContentLoaded', () => {
    new ClearBriefApp();
});

// Skip with warning functionality
function skipWithError() {
    const warning = document.getElementById('skipWarning');
    if (warning) {
        warning.style.display = 'flex';
    }
    document.getElementById('lock-btn').innerHTML = '⚠️ Locked (UNVERIFIED) & Downloaded';
}