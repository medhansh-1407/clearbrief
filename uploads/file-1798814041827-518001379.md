# Claude.md - ClearBrief Project

## Project Overview
ClearBrief is a web tool where users paste project requests and receive a draft brief that surfaces assumptions, shows client interpretations, and creates immutable accountability records. It prevents scope creep by forcing clarification before work begins.

## Problem Solved
Freelancers and small teams receive vague project requests (e.g., "Build a modern website ASAP") that lead to silent assumptions, scope creep, and disputes. ClearBrief makes these ambiguities explicit, allows client collaboration on the draft, and creates a tamper-proof record of what was agreed.

## Core Features (Integrated 3 Concepts)

1. **Assumption Detection** - Rule-based parser identifies vague terms (ASAP, modern, simple, fast, mobile) and presents them as forced-choice questions with 3 preset interpretations + "Other - specify" option. ASAP includes priority coloring (green/orange/red). modern/simple have NO coloring (text only).

2. **Client Mirror View** - Side-by-side comparison of what was written vs. what the client will hear, with color-coded ambiguity warnings

3. **Accountability Logger** - Cryptographic hash of final agreement tracks all discrepancies from original request; generates tamper-proof receipt for dispute protection

## Implementation Phases & Priorities

### Phase 1: Critical (Foundational - 1-2 days)
- **Request Collision Prevention**: Composite key = SHA256(request_text + sender_info + timestamp_rounded_to_minute + source_type). Prevents identical text from different senders creating duplicate records. Different senders → separate records (same project, same timing, same sender → merged).
- **Parser Coverage Expansion**: 5 hardcoded default terms: ASAP, modern, simple, fast, mobile. ASAP includes priority coloring (low→green, mid→orange+clock, high→red line). modern/simple → NO coloring (text only). Fuzzy matching (Levenshtein distance < 2) on default terms. "Other - specify" 4th option in quiz for new terms.
- **Per-User Keyword History**: Database stores **only this user's** previously added terms and meanings (e.g., "funky" → "colorful design"). No cross-user sharing (avoids context confusion). First time user sees new term → "Other - specify" → meaning stored in their history.
  - **Preset Source Options** (Critical Phase): When user clicks "Other - specify" for a completely new term, backend can generate preset Options A/B/C from one or more sources:
    - **Google Custom Search JSON API** (configured): Triggers search with queries based on term context (e.g., "funky mobile app design" vs "funky website examples"). Top 3 search result themes generated as preset Options A/B/C. User can click A/B/C (stored in their history) or click "Other - specify" [D] to type their own meaning. If Google API fails/quota exhausted → fallback to other source or pure "Other - specify".
    - **Embedded Knowledge Base** (static JSON): Pre-defined dictionary of common ambiguous terms and their frequent interpretations. Used as fallback when Google API unavailable or for terms not in KB. Meanings extracted from KB meanins list → generated as preset Options A/B/C + "Other - specify" [D].
    - **AI Model Analysis** (optional): Backend LLM (e.g., Claude, GPT-4) analyzes term in context and suggests 3 likely meanings as presets A/B/C. User can accept or type own meaning. Used when configured; otherwise skipped.
    - **User's Own History** (always available): System checks this user's per-user keyword history first. If user previously added meaning for this term → their stored preset appears as Option A (no "Other" needed). If no prior entry → one of above sources (Google/KB/AI) used, or pure "Other - specify".
  - Next time same user uses app → that term appears as preset (their personal library, no "Other" needed).
- **Concrete Fact-Extracting Questions**: Button options 1-3 + "Other - specify" (4th). Guided categories, not open-ended "what does this mean to you." Examples: "When you say 'ASAP', do you mean: [1 day] [3 days] [1 week] [Other - specify]?" User just clicks. If "Other" clicked → text input + optional file upload appears.
- **File Upload in Quiz "Other"**: When user clicks "Other - specify" → two options: [A] Type text description [B] Upload file (.txt, .md, .png, .jpg, .pdf) to define term visually. Stored with user's per-user history.
- **Data Model**: requests table with `composite_key` UNIQUE column; discussions table with `round` integer, `user_selections` JSONB, `ai_interpretation` text, `file_upload_path` text; agreements table with `hash` char(64), `discrepancies` JSONB; user_keywords table with `user_id`, `term`, `meaning`, `source`, UNIQUE(user_id, term).

### Phase 2: High (MVP Functionality - 3-4 days)
- **Hash-Based Accountability**: SHA256 hash generated on agreement lock + human-readable summary: "Agreed: 10-day timeline, analytics dashboard, confirmed on [date]". **TXT file generation**: User downloads TXT file containing full conversation history, all rounds with selections, final terms, timestamps, and hash value. **No QR code** - TXT file serves as verification record that user can save/archive.
- **Email Draft Generation with Conversation History**: Each email draft shows **conversation history sidebar** with previous rounds. **Never re-show what was already clarified** - if "funky" was defined in Round 1, don't ask again. Email shows evolution: "Initially said 2-3 weeks → now agreed: 10 days". **User can override existing selections** - e.g., if system shows "10 days" but user wants "2 weeks", they type and save. **Client can edit email** → system shows "Client sees this change as: [perception view]".
- **File Attachment Handling (Phase 2)**: File API for .txt/.md in browser; optional mammoth.js for .docx extraction; PDF guidance: "Please paste text content". File uploads from quiz "Other" option stored in user's per-user history.
- **Team Collaboration**: Account-based access with multi-user support. Users can invite teammates via email invite. Shared project context with composite key grouping. Each team member can view full conversation history, add new terms to shared dictionary, and see other members' selections. Team member indicator shows who added each clarification.

### Phase 3: Medium (Usability & Persistence - 5-6 days)
- **Cross-Device Data Persistence**: Account-based storage only. User creates account → all conversation history, keywords, and agreements stored in central database tied to account. No client-side IndexedDB sync - data available anywhere user logs in. Simpler implementation, better security, no device sync complexity.
- **Quiz Skippable but Flagged**: "Skip with warning" option; final agreement marked "unverified" with warning icon; pre-fill with common interpretations as defaults; show: "This takes 30s but prevents $500 in rework later".
- **Multi-Round Discussion Tracking**: Each clarification round stored with timestamp and selections; accountability logger shows evolution: "You initially said X, now agreed on Y"; diff view across all rounds.

### Phase 4: Lower (Optional)
- **Regional/Language Variations**: Configurable terms list (user-editable via settings); default terms cover most common tech/freelance scenarios; users can add industry-specific ambiguous terms.
- **Trivial Request Handling**: Detect low-ambiguity requests (e.g., "Hello"); show: "This request seems complete - no ambiguities detected"; option to manually add terms or skip with warning.

## Conflict Resolution
Composite key prevents identical-text collisions from different senders: `SHA256(request_text + sender_info + timestamp_round + source_type)`. Same-client, same-request discussions merge context; different senders create separate records with unique composite keys.

## Technical Stack
- **Frontend**: HTML/CSS/JS with File API, IndexedDB (via idb library), localStorage fallback
- **Backend**: REST API (SQLite for MVP, PostgreSQL optional); rule-based parsing (no LLM dependency)
- **Persistence**: Local-first IndexedDB with optional cloud sync; conversations stored as JSON: `{request, discussions[rounds], agreement}`
- **Styling**: ChatGPT-like design; input bar at bottom; sidebar for conversation history; modal quiz flow

## MVP Scope (Round 2 - The Build)
- Single-page app with input bar at bottom
- 5 default ambiguity terms + "Other - specify" option
- ASAP priority coloring (green/orange/red line); modern/simple/fast/mobile → text only, NO coloring
- 3 preset interpretations per default term + "Other - specify" text input
- Per-user keyword history (stores only this user's terms and meanings)
- Email draft generation from confirmed selections
- SHA256 hash + TXT file generation (not QR code)
- Conversation history sidebar with expandable cards showing round history
- File upload in quiz "Other" option (.txt, .md, .png, .jpg, .pdf)
- No other file attachments in MVP (guidance for later)
- **Team Collaboration** included in MVP (account-based access)

## Key Design Decisions
- **Rule-based, no LLM** - No hallucination, deterministic, predictable behavior
- **Composite key** (SHA256: text+sender+timestamp+source) prevents request collisions
- **Human-readable hash summary** IS the verification (no need for users to understand SHA256)
- **TXT file generation** IS the verification (no QR code needed)
- **Forced-confirmation workflow** - Core USP: makes client answer before work begins
- **ASAP priority coloring only** - Green (low), Orange+clock (mid), Red line (high). modern/simple explicitly have NO coloring per request.
- **Per-user history, not cross-user** - Each user's term meanings stored separately; avoids context confusion ("funky" means different things to different people)
- **Concrete button options** - Maximize preset clicks, minimize "Other" requirement
- **Account-based team collaboration** - Multi-user support via account invites

## API Endpoints
- `POST /api/requests` - Store original request with composite key
- `GET /api/requests/{id}/quiz` - Generate ambiguity quiz (rule-based)
- `POST /api/discussions` - Record each clarification round
- `POST /api/agreements` - Hash and lock final version
- `GET /api/agreements/{id}/diff` - Show what changed from original request
- `GET /api/users/{id}/keywords` - Get user's per-user term history
- `POST /api/keywords` - Add new term meaning to user's personal dictionary
- `POST /api/accounts` - Create user account
- `POST /api/auth/invite` - Send team invite
- `POST /api/auth/join` - Accept team invite

## Real-World Scenario Coverage
| Scenario | How It's Handled |
|----------|-----------------|
| Different senders, same text | Composite key: different senders → separate records (same sender, same minute → merged) |
| Missing ambiguous terms | 5 defaults + fuzzy matching + "Other - specify" 4th option |
| Cross-device data loss | Account-based access → data available anywhere user logs in |
| Quiz bypass by user | "Skip with warning" + "unverified" flag + pre-filled defaults |
| Client disputes hash | TXT file download contains full conversation facts + hash value |
| Client replies differently | Draft versions stored per round; diff view shows evolution |
| File uploads from quiz "Other" | .txt, .md, .png, .jpg, .pdf stored in user's per-user history |
| New terms not in defaults | "Other - specify" → stored in user's per-user history → reused on next exposure |
| ASAP priority coloring | Green/orange/red line only; modern/simple → NO coloring (text only) |
| Term meaning resolution | System keeps "Other" available indefinitely; no expiry on user's stored meanings |
| User overrides previous selections | User can edit any round's selections; system shows evolution: "Initially X → Changed to Y" |
| Client edits email | System shows "Client perceives this change as: [perception view]" |
| Team collaboration | Account-based invites; shared context; team member indicators |
| Multiple clarifications | Multi-round tracking with diff view; never re-show what was already clarified |

## USP Statement
**"Forced-Confirmation Workflow that Prevents Silent Assumptions"** - Most AI brief tools GUESS and HALLUCINATE answers. ClearBrief SURFACES ambiguities and MANDATES confirmation before work begins. This directly addresses the PDF's core problem: "Those details should be clarified before work begins, not silently invented by a tool."

## Development Status
- **Claude.md** updated with all Critical + High priority implementations including TXT file, email history, overrides, and team collaboration
- **Priority phases** defined for 24-hour hackathon build window
- **MVP scope** defined: core assumption detection + quiz with per-user history + TXT file + team collaboration in first 2 days