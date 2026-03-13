# StudyFlow

## Current State
StudyFlow is a 6-tab PWA (Home, Timer, Planner, Calendar, Music, AI Chat) with a study timer, planner, AI day planner, lofi music, and calendar. The Timer tab logs minutes per day via `updateDailyStats`. No subject-wise breakdown or MCQ tracking exists.

## Requested Changes (Diff)

### Add
- **Progress tab** (new 7th tab) with:
  - Subject-wise progress tracker: log study minutes per subject, view bar chart breakdown
  - MCQ practice counter: log MCQ attempts and correct answers per subject, view accuracy stats
  - Subject management: add/remove subjects
  - All data persisted in backend

### Modify
- Navigation: add Progress tab (BarChart2 icon) between Calendar and Music
- Timer tab: after session completes with a subject entered, prompt to log subject progress

### Remove
- Nothing removed

## Implementation Plan
1. Add backend methods: `logSubjectProgress(subject, minutes)`, `getSubjectProgress()`, `logMCQ(subject, attempted, correct)`, `getMCQStats()`, `getSubjects()`, `addSubject(name)`, `removeSubject(name)`
2. Add frontend Progress tab with:
   - Subject selector / add subject input
   - Manual log study time form
   - Bar chart of study minutes by subject
   - MCQ logger: input attempted/correct per subject
   - MCQ accuracy cards per subject
3. Update App.tsx to include Progress tab in nav
