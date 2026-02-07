# Surprisy

## What This Is

An interactive birthday card for Valentina — a 2D browser game where a little brunette stickman character explores a snowy landscape spanning Melitopol (Ukraine) and Denmark's biggest cities. At each of 7 checkpoints, the player completes a unique mini-game to reveal a personal photo. After all photos are discovered, the heartfelt Ukrainian birthday greeting is unlocked as the grand finale. Frontend only, built with PixiJS.

## Core Value

Valentina explores a personal, cozy winter world and discovers photos of shared memories — the journey itself is the gift.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] 2D explorable world with snowy landscape spanning multiple city locations
- [ ] Brunette stickman character the player controls via click/tap to move
- [ ] 7 checkpoints placed at city landmarks (Melitopol + Danish cities)
- [ ] Each checkpoint has a unique mini-game to reveal a photo
- [ ] "Go to next checkpoint" hint button appears after 20 seconds of wandering
- [ ] Finding all 7 photos unlocks the final birthday greeting (Ukrainian text from Greeting.md)
- [ ] Warm, cozy, wintery visual style with falling snow
- [ ] City hints/landmarks visible in the landscape (recognizable nods to each location)
- [ ] Mobile-friendly (tap to move) and desktop (click to move)
- [ ] Progress saved in localStorage (so she can resume if she closes the tab)

### Out of Scope

- Backend/server — fully static frontend, no API calls
- User accounts/auth — single-user experience, no login
- Sound/music — visual-only for v1 (could add later)
- Multiplayer — solo experience
- CMS/editor — images and greeting text are hardcoded

## Context

- Valentina is Ukrainian, living in Denmark. The greeting references her IELTS preparation, moving to Denmark 3 years ago, and experiencing her first real Danish winter.
- The route through the world: starts in Melitopol (Ukraine) and travels through Denmark's biggest cities (Copenhagen, Aarhus, Odense, Aalborg, and 2 more stops).
- 3 images currently in `/images/` (1.PNG, 2.jpg, 3.jpg). Will grow to 7 total. Use copies of existing images as placeholders for now.
- The greeting text is in `/Greeting.md` — Ukrainian language, personal and warm.
- There are also .HEIC files in images/ — only use the .PNG and .jpg versions.

## Constraints

- **Tech stack**: PixiJS for rendering, vanilla JS/HTML/CSS, no backend, no build tools beyond what PixiJS needs
- **Frontend only**: All data in localStorage, all assets bundled or referenced locally
- **Images**: 7 total (3 real + 4 placeholders for now), formats: PNG/JPG only
- **Language**: Greeting text in Ukrainian, UI navigation can be minimal/visual (no heavy text UI)
- **Deployment**: Must work as a static site (can be hosted on GitHub Pages, Netlify, or similar)

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| PixiJS for rendering | User preference, great for 2D sprites, particles, smooth animation | — Pending |
| Click/tap movement (no keyboard) | Mobile-friendly, simpler controls for non-gamer recipient | — Pending |
| Varied mini-games per checkpoint | Each location feels unique, more engaging than repetition | — Pending |
| Hint button after 20s | Prevents frustration if she can't find next checkpoint, keeps it fun | — Pending |
| Greeting as final reveal | Builds anticipation, the journey earns the message | — Pending |

---
*Last updated: 2026-02-07 after initialization*
