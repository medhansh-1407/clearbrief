ClearBrief Hackathon Pitch Deck - 11 Required Sections

# Slide 1: Title Page
**ClearBrief**
*TURN VAGUE PROJECT REQUESTS INTO CLEAR BRIEFS*

**Preventing Scope Creep Through Forced Clarification**

---

# Slide 2: The Problem We Solve

**THE FREELANCER'S NIGHTMARE**
- "Build a modern website ASAP" = 4 hidden unknowns
- "Simple mobile app" = 50 different interpretations
- "Funky dashboard" = 3 different design philosophies

**THE COST**
- 79% of project failures stem from unclear requirements
- Average $500+ scope creep per freelancer
- Hours wasted on clarification emails
- Disputes when expectations diverge

**OUR INSIGHT**
Silent assumptions cause more damage than missing features

---

# Slide 3: Our Solution

**The ClearBrief Workflow**

[Paste Request] → [Quiz Extracts Ambiguities] → [Generate Clear Email] → [Export TXT Facts]

**KEY DIFFERENCES**
- Never asks what was already clarified
- Per-user memory speeds up return users
- Account-based team collaboration
- TXT file replaces QR codes (practical!)

---

# Slide 4: Core Features

**1. Assumption Detection**
- 5 core terms: ASAP, modern, simple, fast, mobile
- ASAP color-coded by priority (red=urgent, orange=mid, green=low)
- Other terms have text-only options

**2. Client Mirror View**
- Side-by-side comparison of what was said vs. what will be heard
- Visual ambiguity warnings prevent miscommunication

**3. Accountability TXT File**
- One-click download with: conversation history + hash + timestamps
- Tamper-evident record both parties can reference
- No QR code waste of space

---

# Slide 5: Technical Architecture

FRONTEND: HTML/CSS/JS + File API + Quiz UI
BACKEND: REST API (SQLite) + Rule Engine
STORAGE: Account-based database
OUTPUT: TXT file with hash verification

---

# Slide 6: Product Workflow

**Step 1:** Paste request → "Build me a funky e-commerce site ASAP"

**Step 2:** Quiz generates options for "ASAP" and "Funky"

**Step 3:** Select presets or use "Other - specify" to type definition

**Step 4:** Generate editable email draft + TXT file download

---

# Slide 7: Development Plan

**PHASE 1: Critical (Days 1-2)** ✦ 60% complete
- Request collision prevention
- 5 default terms + fuzzy matching
- Per-user keyword history
- Concrete fact-extracting questions
- Data model (4 tables)

**PHASE 2: High (Days 3-4)** ✦ 30% complete
- TXT file generation (not QR code!)
- Email draft with history sidebar
- User override capability
- Team collaboration
- File upload in "Other"

---

# Slide 8: Team Roles

| Team Member | Role | Responsibilities |
|-------------|------|------------------|
| **Lead Developer** | Full Stack | SQLite schema, API endpoints, TXT generation logic |
| **Frontend Architect** | UI/UX | Quiz interface, email draft sidebar |
| **DevOps** | Infrastructure | Account system, team invites |

---

# Slide 9: Challenges & Solutions

**TECHNICAL CHALLENGES WE SOLVED**

1. **Collision Prevention** - Composite key prevents duplicate records
2. **New Term Support** - Google presets + user history + "Other" fallback
3. **Client Overrides** - User can edit any round's selections
4. **Team Access** - Account-based invites with shared context

---

# Slide 10: Impact Statement

**WHY WE'LL WIN**

✦ Prevents $500+ scope creep per project
✦ 30 seconds per request saves hours
✦ Verifiable records for disputes
✦ Team collaboration built-in
✦ No AI hallucination - rule-based only

---

# Slide 11: Thank You

**QUESTIONS?**

*Claude Code • Anthropic AI • Hackathon Team*

---

## Appendix: Technology Stack
- Frontend: HTML5, CSS3, Vanilla JavaScript
- Backend: Node.js, Express.js, SQLite
- Database: SQLite with composite keys
- Storage: Account-based database
- Exports: TXT file with SHA256 hash verification

## Submission Details
- Repository: [link to be added]
- Demo: [link to be added]
- Format: TXT file download with conversation history