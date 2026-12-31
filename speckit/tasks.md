# ClearBrief Phased Tasks

## Phase 1: Critical (Foundational)

### Task 1.1: Database Schema
Create SQLite database with tables:
- accounts/users
- team_members
- requests (with composite_key)
- discussions
- agreements
- user_keywords

### Task 1.2: Composite Key System
Implement SHA256 deduplication:
- composite_key = SHA256(request + sender + timestamp + source)
- Collision handling logic

### Task 1.3: Rule-Based Parser
Build deterministic parser:
- Detect 5 core terms (ASAP, modern, simple, fast, mobile)
- Fuzzy matching (Levenshtein < 2)
- ASAP priority coloring logic

### Task 1.4: User Authentication
Implement account system:
- Account creation
- Login/registration API
- Session management

### Task 1.5: Per-User History
Build keyword storage:
- Save user-defined terms
- History lookup
- NO cross-user sharing

## Phase 2: High / MVP

### Task 2.1: Quiz Interface
Create forced-choice UI:
- 3 preset options + 4th "Other - specify"
- Button-based interaction
- Visual feedback

### Task 2.2: Email Generation
Build draft system:
- Generate from confirmed selections
- Show conversation history sidebar
- Editable output

### Task 2.3: TXT Receipt System
Implement accountability:
- SHA256 hash generation
- Human-readable summary
- TXT file download

### Task 2.4: Team Collaboration
Build team features:
- Account invites
- Shared project context
- Member attribution badges

### Task 2.5: File Upload
Implement document support:
- .txt, .md, .png, .jpg, .pdf
- Local storage
- Path persistence

## Phase 3: Persistence & Polish

### Task 3.1: Cross-Device Storage
Implement account-based sync:
- Database-backed storage
- No client-only IndexedDB

### Task 3.2: Skip Warning System
Build quiz bypass:
- Warning modal
- Unverified flag
- Pre-fill defaults

### Task 3.3: Multi-Round Tracking
Implement evolution view:
- Round-by-round storage
- Non-repeating terms
- Override capability

## Phase 4: Verification Suite

### Task 4.1: End-to-End Tests
Full integration tests:
- Verify all workflows
- Database integrity
- API responses

### Task 4.2: Critical Scenario Tests
Test 6 scenarios:
1. Collision prevention
2. Fuzzy parser
3. User history isolation
4. Multi-round overrides
5. TXT receipt integrity
6. Team collaboration

## Completion Criteria
- All Phase 1-3 tasks completed
- All Phase 4 tests passing
- Ready for hackathon submission
