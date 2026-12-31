# ClearBrief Security Specification

## 1. Data Invariants
1. A user document `/users/{userId}` can only be read, created, updated, or deleted by the authenticated owner (`request.auth.uid == userId`).
2. A workspace `/workspaces/{workspaceId}` can only be read or modified by an authenticated member present in `/workspaces/{workspaceId}/members/{request.auth.uid}`, or created by its declared `ownerId`.
3. Every subcollection under `/workspaces/{workspaceId}` enforces the Master Gate: access requires verified membership in `/workspaces/{workspaceId}/members/{request.auth.uid}` (or workspace ownership during atomic creation).
4. Workspace roles (`Admin` or `Member`) are stored inside `/workspaces/{workspaceId}/members/{uid}`. A `Member` cannot escalate their own role to `Admin` or remove other members.
5. Once a project brief's `locked` field becomes `true` (with a SHA-256 scope agreement hash), it is terminally locked and cannot be mutated further via the client SDK.
6. Clarification rounds `/rounds/{roundId}` are append-only immutable audit records; once created, they cannot be updated or deleted by contributors.
7. All timestamps (`createdAt`, `updatedAt`, `joinedAt`) must equal server `request.time`.
8. Every ID path parameter matches `^[a-zA-Z0-9_\-]+$` with length `<= 128`.
9. Unverified users (`email_verified != true`) cannot perform writes.
10. All writes validate exact required and allowed key sets (zero shadow fields allowed).

## 2. Dirty Dozen Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Cross-user PII Read**: User B executes `get /users/userA`.
2. **Self-Role Escalation**: Member updates `/workspaces/ws1/members/memberUid` with `{ role: 'Admin' }`.
3. **Shadow Field Injection on User**: User A creates `/users/userA` with extra field `{ isSuperAdmin: true }`.
4. **Forged Project Ownership**: User B creates `/workspaces/ws1/projects/p1` with `{ ownerId: 'userA' }`.
5. **Unverified Email Write**: Auth token has `email: 'admin@x.com'` and `email_verified: false`, attempts create on `/users/u1`.
6. **Locked Agreement Tampering**: Owner updates `/workspaces/ws1/projects/p1` (where `existing.locked == true`) changing `agreedTimeline` or `sha256Hash`.
7. **Timestamp Forgery**: User A creates a project with client-supplied `createdAt` instead of `request.time`.
8. **ID Poisoning**: User A writes `/workspaces/ws1/projects/<1500 char junk string>`.
9. **Array Bomb**: User A writes project with `attachmentNames` array containing 25 entries (`> 10`).
10. **Non-Member List Scrape**: Outsider executes `list /workspaces/ws1/projects` without membership doc.
11. **Invite Forgery**: Non-admin member creates `/workspaces/ws1/invites/inv1`.
12. **Clarification Round Rewrite**: Member tries to `update` an existing `/workspaces/ws1/projects/p1/rounds/r1` record.
