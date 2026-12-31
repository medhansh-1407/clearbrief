# Stitch Frontend API Compatibility Layer

This document describes how to wire the Stitch React frontend to the Express backend.

## Frontend to Backend Mapping

### Authentication
**Frontend:** Firebase Auth (Google, Email)
**Backend:** Express session-based auth

**Changes Needed:**
1. Replace `auth.ts` with Express-compatible auth service
2. Use `/api/accounts` for signup
3. Create `/api/auth/login` and `/api/auth/logout` endpoints

### Projects Data
**Frontend:** Firestore collection `workspaces/{workspaceId}/projects`
**Backend:** Express `/api/requests` + project data stored in SQLite

**Mapping:**
```
GET /api/projects?workspace={workspaceId}
  → Maps to: GET /api/requests (filtered by user)

POST /api/projects
  → Maps to: POST /api/requests

PUT /api/projects/{projectId}
  → Maps to: PATCH /api/requests/{id}
```

### Team Members
**Frontend:** Firestore collection `workspaces/{workspaceId}/members`
**Backend:** `team_members` table

**Mapping:**
```
GET /api/workspaces/{workspaceId}/members
  → Maps to: GET /api/team-members?workspaceId={workspaceId}

POST /api/workspaces/{workspaceId}/members
  → Maps to: POST /api/auth/invite
```

### Project Rounds (Discussions)
**Frontend:** Firestore collection `workspaces/{workspaceId}/projects/{projectId}/rounds`
**Backend:** `discussions` table

**Mapping:**
```
GET /api/projects/{projectId}/rounds
  → Maps to: GET /api/discussions/{projectId}?rounds=true

POST /api/projects/{projectId}/rounds
  → Maps to: POST /api/discussions/{projectId}
```

### Agreements (Lock)
**Frontend:** Firestore update with `locked: true`
**Backend:** `/api/agreements`

**Mapping:**
```
POST /api/agreements (locks project)
  → Uses: POST /api/agreements with request_id

GET /api/agreements/{id}/receipt.txt
  → Direct mapping
```

### File Uploads
**Frontend:** Web Upload API → Storage
**Backend:** `/api/upload`

**Mapping:**
```
multipart/form-data upload to /api/upload
  → Returns: { filePath: "/uploads/filename.txt" }
```

## API Endpoint Reference

| Firestore Path | HTTP Method | Express Route | Action |
|---------------|-------------|---------------|--------|
| users/{uid} | GET | /api/users/{id} | Get user profile |
| users/{uid} | UPDATE | /api/users/{id} | Update profile |
| workspaces/{id} | GET | /api/workspaces/{id} | Get workspace |
| workspaces/{id}/members | GET | /api/team-members?workspaceId={id} | List members |
| workspaces/{id}/members | POST | /api/auth/invite | Invite member |
| workspaces/{id}/projects | GET | /api/requests | List projects |
| workspaces/{id}/projects | POST | /api/requests | Create project |
| workspaces/{id}/projects/{pid} | GET | /api/requests/{id} | Get project |
| workspaces/{id}/projects/{pid} | UPDATE | /api/requests/{id} | Update project |
| workspaces/{id}/projects/{pid}/rounds | GET | /api/discussions/{id} | Get rounds |
| workspaces/{id}/projects/{pid}/rounds | POST | /api/discussions/{id} | Add round |
| workspaces/{id}/projects/{pid}/agreement | LOCK | /api/agreements | Lock & generate |

## Data Model Mapping

### ProjectBrief (Firestore) → Request (Express)
```typescript
// Firestore
{
  id: string;
  title: string;
  status: 'New' | 'In Progress' | 'Completed';
  originalRequest: string;
  clientHearSummary: string;
  initialTimeline: string;
  agreedTimeline: string;
  emailDraft: string;
  sha256Hash: string;
  locked: boolean;
  resolvedTerms: Record<string, string>;
  rounds: ClarificationRound[];
}

// Express SQLite
{
  id: string;           // project_composite_key
  request_text: string; // originalRequest + other fields
  sender_info: string;  // metadata
  created_at: date;
}
```

## Implementation Steps

1. **Add REST API endpoints** to Express backend for all Firestore collections
2. **Replace Firebase SDK** with axios/fetch calls in React frontend
3. **Add authentication middleware** to Express (session or JWT)
4. **Create data transformers** to convert between Firestore and SQLite schemas
5. **Test all CRUD operations** with the new API layer