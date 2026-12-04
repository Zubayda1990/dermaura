# DermAura by Zabella Global

**Evidence-Governed Personal AI Skincare Agent**  
Built for the **Dubai Create AI Agents Championship** (*Best Personal AI Agent* category).

---

## Overview

**DermAura** (powered by **Zabella Global**) is an evidence-governed AI skincare companion designed to replace guesswork and unsafe internet advice with structured, traceable, and safety-first skincare guidance.

Instead of generating unverified answers from general LLM memory, DermAura routes user requests through a **central code-owned decision gateway** that checks reviewed scientific knowledge, enforces strict medical boundaries, and knows when to **answer, clarify, withhold, or escalate**.

---

## Core Capabilities

- **Central Evidence-Governed Clinic Assistant (`/assistant`):**
  - Routes every question through a unified decision gateway (`runClinicProblemSolverAgent`).
  - Withholds scientific claims unless source identity, locator, and review requirements pass (`INSUFFICIENT_EVIDENCE` fail-closed behavior).
  - Escalates urgent medical red flags (e.g., facial swelling, severe reactions) immediately to a licensed clinician.
- **Fail-Safe Ingredient Screening (`Tonight's Lab`):**
  - Evaluates skincare ingredient lists for harmful active combinations, pregnancy contraindications, and prescription ingredients.
  - Enforces strict fail-closed safety: never returns `GREEN` for unrecognized, empty, unmapped, or profile-less inputs—defaults to `UNKNOWN` with a clear verification warning.
- **Structured Skincare Tools:**
  - Clinical intake questionnaire, skin scan support, and routine guidance with transparent non-diagnostic boundaries.
- **Governance & Auditability:**
  - Role-based access control (RLS), service-role-only audit traces (`ProblemSolverTrace`), and strict admin-only boundaries for unreviewed source discovery.

---

## Safety & Medical Boundary

DermAura is an **educational and personal skincare guidance agent**. It does **not** diagnose medical conditions, prescribe medications, or replace a licensed dermatologist. All medical red flags trigger an immediate escalation notice.

---

## Architecture & Quality Assurance

- **Frontend:** React + Vite + Tailwind CSS (bilingual English / Arabic support).
- **Backend & Agent Platform:** Base44 serverless functions, governed entity schemas, and code-owned decision routing.
- **Automated Testing & CI:**
  - **293+ automated unit and governance tests** passing via Vitest.
  - Continuous Integration workflows in `.github/workflows` (`Application CI Validation` and `Governance hardening checks`).

---

## Local Development

```bash
npm install
npm run dev
