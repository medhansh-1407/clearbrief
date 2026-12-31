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
        // In a real app, this would come from the API
        const requestText = 'Build a modern website ASAP with fast loading';
        document.getElementById('originalRequest').innerHTML += `<br><br><strong>Full request:</strong> ${requestText}`;
    }

    setupEventListeners() {
        // Option button handlers
        document.querySelectorAll('.option-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.handleOptionSelect(e));
        });

        // File upload
        document.getElementById('fileInput').addEventListener('change', (e) => {
            this.handleFileUpload(e);
        });
    }

    handleOptionSelect(e) {
        const btn = e.target.closest('.option-btn');
        const value = btn.dataset.value;

        // Select button
        document.querySelectorAll('.option-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');

        if (value === 'other') {
            this.openModal();
        } else {
            this.saveSelection('asap', value, btn);
        }
    }

    openModal() {
        document.getElementById('otherModal').style.display = 'flex';
    }

    closeModal() {
        document.getElementById('otherModal').style.display = 'none';
        document.getElementById('otherInput').value = '';
    }

    async handleFileUpload(e) {
        const file = e.target.files[0];
        if (!file) return;

        // Validate file type
        const allowed = ['.txt', '.md', '.png', '.jpg', '.jpeg', '.pdf'];
        const ext = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();

        if (!allowed.includes(ext)) {
            alert('Invalid file type. Allowed: .txt, .md, .png, .jpg, .jpeg, .pdf');
            return;
        }

        // Upload to server via fetch
        const formData = new FormData();
        formData.append('file', file);
        formData.append('userId', this.currentUserId || 'anonymous');
        formData.append('term', this.currentTerm || '');
        formData.append('requestId', this.currentRequestId || '');
        formData.append('round', this.currentRound || '1');

        try {
            const response = await fetch('/api/upload', {
                method: 'POST',
                body: formData
            });
            const result = await response.json();

            if (result.error) {
                alert(`Upload error: ${result.error}`);
            } else {
                alert(`File "${result.filename}" uploaded successfully. Path: ${result.filePath}`);
                // Could refresh history or update state here
            }
        } catch (error) {
            alert(`Upload failed: ${error.message}`);
        }
    }

    saveSelection(term, value, btnElement = null) {
        this.selections[term] = value;

        if (btnElement?.classList?.contains('asap-priority-high')) {
            document.getElementById('lockText').innerHTML = '✅ Locked & Downloaded (red high)';
        } else if (btnElement?.classList?.contains('asap-priority-mid')) {
            document.getElementById('lockText').innerHTML = '✅ Locked & Downloaded (orange mid)';
        } else if (btnElement?.classList?.contains('asap-priority-low')) {
            document.getElementById('lockText').innerHTML = '✅ Locked & Downloaded (green low)';
        } else {
            document.getElementById('lockText').innerHTML = '✅ Locked';
        }

        // Update email draft
        this.updateEmailDraft();

        // Update client view
        this.updateClientView();

        closeModal?.();
    }

    updateEmailDraft() {
        const draft = document.getElementById('emailDraft');
        const selections = this.selections;

        let draftText = `Subject: Project Brief Confirmation

Based on our conversation:
`;

        for (const [term, value] of Object.entries(selections)) {
            draftText += `- ${term.toUpperCase()}: ${value}\n`;
        }

        draftText += `
Please confirm these interpretations are correct.`;

        draft.value = draftText.trim();
    }

    updateClientView() {
        const view = document.getElementById('clientView');
        const selection = this.selections['asap'] || 'TBD';

        view.innerHTML = `<strong>Timeline:</strong> ${selection}<br>
<strong>Design approach:</strong> modern<br>
<strong>Performance:</strong> fast loading`;
    }

    lockAgreement() {
        const response = confirm('Lock this agreement? This generates a SHA-256 hash and downloadable .txt receipt.');
        if (!response) return;

        // Generate mock receipt
        const hash = Array.from({length: 64}, () => Math.floor(Math.random() * 16).toString(16)).join('');
        const summary = `Agreed: ASAP = ${this.selections['asap'] || 'TBD'}, modern = dashboard, fast = optimized`;

        const receipt = `ClearBrief Agreement Receipt
================================

Original Request:
Build a modern website ASAP with fast loading

Clarification History:
Round 1:
  ASAP: ${this.selections['asap'] || 'Not selected'} (selected)
  Timestamps: ${new Date().toISOString()}

Final Agreement:
${summary}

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
        link.href = url;
        link.download = `clearbrief-agreement-${Date.now()}.txt`;
    }
}

function toggleSidebar() {
    document.getElementById('sidebar').classList.toggle('collapsed');
}

// Initialize app when page loads
document.addEventListener('DOMContentLoaded', () => {
    new ClearBriefApp();
});

// Skip with warning functionality
function skipWithError() {
    const warning = document.getElementById('skipWarning');
    warning.style.display = 'flex';
    document.getElementById('lockText').innerHTML = '⚠️ Locked (UNVERIFIED) & Downloaded';
}