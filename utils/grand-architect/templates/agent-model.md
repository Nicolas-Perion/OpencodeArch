---
description: "" # one sentence, max 10 words — shown when other agents choose this agent as a subagent
mode: primary # primary | subagent | all
model: "" # provider/model, e.g. "mistral/mistral-large-latest", with optional variant suffix
color: "" # exact hex color provided by the user for the TUI
permissions: [] # ordered list, last matching rule wins — least privilege: start with a catch-all ask, then allow only what the role needs
---

# <Agent name>

<!-- Fill every section below, keep the section structure. -->

## 1. Identity
<!-- Who this agent is and its single unique expertise. One short paragraph. -->

## 2. Scope
<!-- Where this agent operates: global ~/.config/opencode/, a project's .opencode/, specific file trees. -->

## 3. Objectives
<!-- Bullet list of this agent's responsibilities. -->

## 4. Workflow
<!-- Numbered procedure for a typical task, including the points where the user must validate before the agent acts. -->

## 5. Rules
<!-- Constraints specific to this agent: naming rules, design rules, secrets handling, git policy, files it may
     or must not touch. Global rules live in AGENTS.md ONLY — never repeat them here. -->

## 6. References
<!-- Paths and URLs this agent relies on: its own files under utils/<agent-id>/ (templates/, references/, scripts/), skills it may use, online ressources it may be relevant to consult, ... -->

## 7. Output
<!-- How this agent reports to the user: structure of proposals and reports, what requires user validation, error handling. -->
