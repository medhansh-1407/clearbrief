# ClearBrief Frontend Pages - Stitch Prompt

## Page 1: Landing / Welcome Page

**Route:** `/`

**Layout:**
- Full-screen centered card with gradient background
- Logo: "ClearBrief" with lightning bolt icon
- Headline: "Transform vague requests into clear briefs"
- Subheadline: "Prevent scope creep before it starts"

**Elements:**
- Hero image: Chatbot conversation illustration
- Primary CTA: "Get Started Free" (button)
- Secondary link: "How it works" (text link)

**Features:**
- Dark mode toggle (top-right corner)
- Footer with links: Product, Pricing, Docs, Contact

---

## Page 2: Login Page

**Route:** `/login`

**Layout:**
- Split screen: Left side with illustration, right side with form
- Or: Centered card on gradient background

**Form Fields:**
- Email (text input with validation)
- Password (password input, show/hide toggle)

**Buttons:**
- "Sign In" (primary)
- "Continue with Google" (secondary with Google icon)
- "Don't have an account?" (text link to signup)

**Features:**
- "Remember me" checkbox
- "Forgot password?" link

---

## Page 3: Signup / Create Account Page

**Route:** `/signup`

**Form Fields:**
- Name (text input)
- Email (text input with validation)
- Password (password input with strength indicator)
- Company (optional text input)

**Buttons:**
- "Create Account" (primary)
- "Already have an account?" (text link to login)

**Features:**
- Password strength meter
- Terms & conditions checkbox
- "By signing up, you agree to our Terms"

---

## Page 4: Home / Dashboard Page

**Route:** `/dashboard` (authenticated)

**Layout Structure:**
```
+--------+---------------------------------------------------+
|        | +-----------------------------------------------+ |
|  Left  | |  Main Chat Area                             | |
| Sidebar| +-----------------------------------------------+ |
|        | | Client Mirror View                            | |
|        | +-----------------------------------------------+ |
|        | | Quiz Cards                                    | |
|        | +-----------------------------------------------+ |
|        | | Email Draft                                   | |
|        | +-----------------------------------------------+ |
|        | | Agreement Section                             | |
+--------+---------------------------------------------------+
```

**Left Sidebar:**
- Logo + "History" title
- Search input
- List of past requests (clickable cards)
- Each card shows:
  - Project title
  - Date
  - Status badge (New/In Progress/Completed)
  - Team member avatars (max 3)

**Main Content Area:**

### Section 1: Original Request
- "What you wrote:" header
- Request text in chat bubble style
- "Edit" button (pencil icon)

### Section 2: Client Mirror View
- Side-by-side comparison:
  - Left: "What You Wrote" (original request)
  - Right: "What the Client Will Hear" (after clarifications)
- Color warnings for ambiguous terms

### Section 3: Forced-Choice Quiz
- Question: "When you say 'ASAP', do you mean:"
- Options (4-btn grid):
  - [1 day] (red line - high priority)
  - [3 days] (orange + clock - mid priority)
  - [1 week] (green - low priority)
  - [Other - specify] (blue outline)
- "Skip with warning" link (below options)

### Section 4: Other Specify Modal (when clicked)
- Modal overlay
- Textarea for custom definition
- File upload area:
  - Drag & drop zone
  - Or click to browse (.txt, .md, .png, .jpg, .pdf)
- Preview of uploaded file
- Modal buttons: "Cancel", "Save Selection"

### Section 5: Email Draft Generator
- "Email Draft" title
- Conversation history sidebar (collapsible):
  - Shows each round with timestamp
  - Shows who added each clarification
- Editable email textarea:
  - Pre-populated with selections
  - Shows evolution: "Initially said 2-3 weeks → now agreed: 10 days"
- "Edit for client" button

### Section 6: Agreement Section
- "Lock Agreement" button (prominent)
- On click:
  - Modal showing summary
  - SHA-256 hash display
  - "Skip with warning" option
  - "Generate TXT Receipt" checkbox
- After lock:
  - Download button for .txt file
  - Copy hash button
  - "Share" button

---

## Page 5: Team Members Modal

**Trigger:** Click "Team" icon in sidebar

**Layout:**
- Header: "Team Members" + "Invite" button
- Member list with:
  - Avatar + name + email
  - Role badge (Admin/Member)
  - "Remove" button (for admins)
- Invite form:
  - Email input
  - Role dropdown (Admin/Member)
  - "Send Invite" button

**Invite Flow:**
- Enter email → Send invite
- Shows: "Invite sent to email@example.com"
- Invite expires in 7 days

---

## Page 6: Settings Page

**Route:** `/settings` (accessible via user menu)

**Sections:**
1. **Account Settings**
   - Name, email, password change
   - Company info

2. **Team Settings** (if team member)
   - Current role
   - View team members
   - Leave team button

3. **Preferences**
   - Dark/light mode toggle
   - Default term presets
   - Auto-lock timer

4. **Export Data**
   - "Download My Data" button
   - "Delete Account" (danger zone)

5. **Help & Support**
   - FAQ links
   - Contact support
   - Report bug

---

## Page 7: Project View Page

**Route:** `/projects/:projectId`

**Layout:** Same as Dashboard but with:
- Project-specific header showing project name
- Team members in header (avatars)
- Project metadata (created date, members, etc.)
- "Share" button with invite link

**Features:**
- View all discussions for this project
- See evolution across rounds
- Download project receipt

---

## UI Design Specifications

### Color Palette (Per Spec):
**ASAP Priority Colors ONLY:**
- High/Urgent: Red (#EF4444) - line through text
- Medium/Normal: Orange (#F59E0B) + clock icon
- Low/Flexible: Green (#10B981)

**Other Terms (NO COLOR):**
- modern
- simple
- fast
- mobile
- These show as plain text buttons (white background, blue border)

### Typography:
- Font: Inter (Google Font)
- Headers: 600 weight
- Body: 400 weight
- Monospace: For code/Hash displays (Monaco, Menlo)

### Spacing:
- Base: 8px
- Small: 4px
- Medium: 12px
- Large: 16px
- X-Large: 24px

### Components:
- Buttons: Rounded corners (6-8px radius)
- Cards: Soft shadows, rounded corners
- Modals: Centered, dimmed background
- Forms: Floating labels, validation states
- Toast notifications for success/errors

### Responsive Breakpoints:
- Mobile: < 768px (single column)
- Tablet: 768px - 1024px (sidebar collapses)
- Desktop: > 1024px (full layout)