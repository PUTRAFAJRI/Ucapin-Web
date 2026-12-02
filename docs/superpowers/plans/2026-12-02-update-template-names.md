# Update Template Names Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Update template titles from generic "Kado 1-5" to descriptive Indonesian titles and ensure consistency in the editor's theme selector.

**Architecture:** Edit hardcoded HTML strings in `public/index.html` and `public/buat-kartu.html`.

**Tech Stack:** HTML, vanilla JS.

**Spec:** Provided in conversation context.

## Global Constraints
- Use Indonesian language.
- New titles:
    - Card 11 (Pastel): "Ceria Ultah"
    - Card 12 (Wedding): "Bahagia Selamanya"
    - Card 13 (Grad): "Langkah Baru"
    - Card 14 (Modern): "Momen Berharga"
    - Card 15 (Dark): "Ketulusan Hati"

## Review Focus
- Check `data-img` paths are correct for new templates in `buat-kartu.html`.
- Verify `tcard__name` updates in `index.html`.
- Ensure `theme-option` buttons in `buat-kartu.html` are correctly updated to match `index.html` themes.

---

### Task 1: Update Index Template Names

**Files:**
- Modify: `public/index.html`

**Interfaces:**
- Produces: Updated `tcard__name` elements.

- [ ] **Step 1: Replace titles in `public/index.html`**
  Find:
  - Kado 1 -> Ceria Ultah
  - Kado 2 -> Bahagia Selamanya
  - Kado 3 -> Langkah Baru
  - Kado 4 -> Momen Berharga
  - Kado 5 -> Ketulusan Hati

- [ ] **Step 2: Commit**
```bash
git add public/index.html
git commit -m "feat: update template titles in index"
```

### Task 2: Update Editor Theme Options

**Files:**
- Modify: `public/buat-kartu.html`

**Interfaces:**
- Consumes: Updated template definitions from `index.html`.

- [ ] **Step 1: Replace titles in `public/buat-kartu.html`**
  Update `span` text inside `theme-option` buttons for the last 5 templates to match the new names.

- [ ] **Step 2: Commit**
```bash
git add public/buat-kartu.html
git commit -m "feat: update editor theme labels"
```
