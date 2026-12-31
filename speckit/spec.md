# ClearBrief - Specification

## Core Objective
Build a ChatGPT-style web application where freelancers paste vague client requests and receive structured briefs that prevent scope creep.

## Requirements
- Deterministic rule-based parser (ASAP, modern, simple, fast, mobile)
- 5 core terms with fuzzy matching (Levenshtein < 2)
- ChatGPT-style UI with sidebar history
- SHA256 TXT receipts (NO QR codes)
- Team collaboration via accounts

## Architecture
- Frontend: HTML/CSS/JS single page app
- Backend: Node.js + Express REST API
- Database: SQLite with composite keys
