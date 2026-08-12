# Zelo E2E Test Infrastructure Guide

This document describes the architecture, methodology, and feature coverage plan for Zelo's custom End-to-End (E2E) testing framework.

---

## 1. Methodology

Zelo utilizes a custom TypeScript-based E2E testing framework designed to interact directly with the application in both local environments and automated pipelines. 

### Core Architecture
- **Runner (`@playwright/test`)**: Standardized Playwright test framework managing server lifecycle via `webServer`, launching Chromium browser instances, and executing spec suites (`tests/e2e/specs/*.spec.ts`).
- **Spec Suites (`tests/e2e/specs/*.spec.ts`)**: Independent Playwright test suites defining discrete test cases validating frontend pages and backend endpoints.

### Database Mode Adaptation
- **Mock Mode**: Active when database environment variables are unset or point to defaults. The client-side queries are persisted across browser page loads via `localStorage` (key `zelo_mock_db_[table]`), while server-side mutations remain transient. The E2E tests target `localStorage` programmatically to verify page modifications.
- **Real Database Mode**: Active in CI or staging environments where test database keys are present. Enables stateful verification, database seeding, and backend side-effect assertions.

### Network Constraints (CODE_ONLY)
In compliance with isolation requirements, the E2E runner is restricted to connect exclusively to the local application host (`localhost` or `127.0.0.1`). Any request attempting to target external servers or APIs is automatically intercepted and rejected by the context's `apiRequest` helper.

---

## 2. Feature Inventory (8 Core Features)

The E2E test suites verify the following eight features of the Zelo platform:

### 1. User Auth & Session Management
- **Web Route**: `/login`
- **Logic**: Validates credentials via Supabase auth (mocked or real). Sets auth session state and redirects users to the dashboard.
- **E2E Verification**:
  - Load `/login` and verify visual layout/titles.
  - Test login with invalid credentials to verify error rendering.
  - Test login with valid demo credentials (`admin@zelo.ai`) and verify redirection to `/dashboard`.

### 2. Dashboard Portal
- **Web Route**: `/dashboard`
- **Logic**: Renders client metrics, active calendars, chat session histories, and estimated ROI analytics (based on ticket price, human labor cost, conversion rates).
- **E2E Verification**:
  - Verify tenant switching and client profile metrics loading.
  - Verify that the ROI metrics cards accurately calculate Operational Savings and Net ROI.
  - Verify that chat histories and upcoming appointments render correctly.

### 3. WhatsApp Simulation API
- **Endpoint**: `POST /api/whatsapp/simulate`
- **Logic**: Direct simulator simulating incoming WhatsApp chats, prompting the AI agent (`runChatAgent`), and advancing the chat state.
- **E2E Verification**:
  - Call simulation endpoint with `action: "reset"` to clear session.
  - Send greetings and verify conversational AI responses.
  - Submit calendar slot requests and verify state transitions to scheduling.

### 4. WhatsApp Webhook & Human Learning Loop
- **Endpoint**: `POST /api/whatsapp/webhook`
- **Logic**: Simulates webhooks from the WhatsApp provider. Triggers the learning loop when a clerk responds to an escalated query, automatically generating new FAQ articles via AI.
- **E2E Verification**:
  - Simulate agent escalation on a user chat.
  - POST a mock webhook event containing a clerk response.
  - Assert the chat session status resets and the FAQ entry is updated.

### 5. AI Content Generation
- **Endpoint**: `POST /api/content/generate`
- **Logic**: Uses Generative AI to compile Instagram captions and carousel slides, evaluates draft quality, and decides whether to mark as draft or review.
- **E2E Verification**:
  - Request post generation for a target client.
  - Verify output structure (slides array, draft status, caption).
  - Verify compliance scoring and database insertion.

### 6. Content Update & Render
- **Endpoints**: `POST /api/content/update`, `GET /api/content/render`
- **Logic**: Allows manual updates to post copies, extracts branding rules from revisions, and renders individual slides as PNGs via Puppeteer.
- **E2E Verification**:
  - Update draft content and assert rule extraction triggers.
  - Request image rendering for a specific slide index.
  - Verify the response has a binary status of `200` with `image/png` content-type.

### 7. Google Calendar Scheduling
- **Endpoints**: `GET /api/calendar/freebusy`, `POST /api/calendar/book`
- **Logic**: Fetches available calendar timeframes and registers client appointments.
- **E2E Verification**:
  - Request busy intervals for a specific client date.
  - Book a slot and verify it registers successfully inside `calendar_events` table.

### 8. Automated Cron Jobs
- **Endpoints**: `/api/cron/followup`, `/api/cron/report`
- **Logic**: Periodically triggers automated followups to stale leads and compiles weekly analytics ROI reports for premium clients.
- **E2E Verification**:
  - Seed an inactive chat session, trigger followup cron, and verify re-engagement message dispatch.
  - Seed weekly metrics, trigger report cron, and verify ROI aggregation calculations.

---

## 3. Coverage Thresholds & Goals

| Tier | Focus | Target Coverage |
|------|-------|-----------------|
| **Tier 1** | Feature Coverage | 5+ tests per feature across all 8 features (total 40+ tests) |
| **Tier 2** | Boundary & Corner Cases | 5+ tests per feature targeting edge/error states (total 40+ tests) |
| **Tier 3** | Cross-feature Combinations | 8+ complex scenarios verifying end-to-end integration flows |
| **Tier 4** | Real-world Scenarios | 5+ end-to-end client setup and operations simulators |

---

## 4. Test Execution Instructions

### Run Tests in Headless Mode (Default)
Executes all registered E2E test suites with a Playwright headless browser instance:
```bash
npm run test:e2e
```
or:
```bash
npx playwright test
```

### Run Tests in Headed Mode
Executes tests while launching a visual browser instance, useful for debugging:
```bash
npx playwright test --headed
```

### Run Specific Test Suite
Filters the executed suites by name match:
```bash
npx playwright test tests/e2e/specs/infra-sanity.spec.ts
```
