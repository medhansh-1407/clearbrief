# issues.md - LLM Council High-Priority Scenarios

## High-Priority Scenarios (From LLM Council - Phase 2: MVP Functionality - 3-4 days)

These 3 scenarios were given high priority by the LLM Council and are critical for the MVP build:

### 1. Hash-Based Accountability
- SHA256 hash generated on agreement lock
- Human-readable summary: "Agreed: 10-day timeline, analytics dashboard, confirmed on [date]"
- QR code links to verification page showing original text, selections, agreement date
- Purpose: Allows users to prove what was agreed in case of later disputes

### 2. Email Draft Generation & Dispute Tracking
- Each email draft stored in `discussions` table with `round` numbering
- Diff view across rounds: "Round 1: 10 days | Round 2: 3 weeks | Final agreement: 2 weeks"
- Accountability logger compares original request → final agreement
- Purpose: Tracks how requirements evolved across multiple clarification rounds; provides evidence of what was agreed at each stage

### 3. File Attachment Handling
- File API for .txt/.md files in browser
- Optional mammoth.js for .docx extraction
- PDF guidance: "Please paste text content" (no direct PDF parsing in MVP)
- File uploads from quiz "Other" option stored in user's per-user history (not cross-user)
- Purpose: Allows users to upload supporting documents, reference files, or term definitions; stored per-user for context

---

## Scenario Priorities (From LLM Council)
- **High Priority** (3 scenarios): Hash-Based Accountability, Email Draft Generation & Dispute Tracking, File Attachment Handling — to be implemented in Phase 2 (3-4 days)
- **Medium Priority** (3 scenarios): Cross-Device Data Persistence, Quiz Skippable but Flagged, Multi-Round Discussion Tracking — Phase 3 (5-6 days)
- **Lower Priority** (3 scenarios): Team Collaboration, Regional/Language Variations, Trivial Request Handling — Phase 4 (optional)

## File Status
- **High-priority scenarios (3)**: Documented in this file for Phase 2 implementation
- **Medium-priority scenarios (3)**: Documented separately for future phases
- **Lower-priority scenarios (3)**: Documented separately for optional future enhancements

---
**Note**: These 3 high-priority scenarios were specified by the LLM Council and are the focus for the MVP build window (3-4 days implementation).