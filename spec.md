# SootheAI Website

## Current State
SootheAI is a full-featured emotional wellness app with chat UI, auth, mood tracking, WhatsApp-style chat, OpenAI integration, and multiple wellness modes. The app has a landing page and chat interface.

## Requested Changes (Diff)

### Add
- A new `SootheAISellableWebsite` page/component using the exact code provided by the user
- Route `/sellable` (or integrate as a standalone page accessible from the app)
- Install `framer-motion` dependency (required by the component)

### Modify
- Wire the new component into the router so it renders at a dedicated route

### Remove
- Nothing

## Implementation Plan
1. Install framer-motion
2. Create `src/frontend/src/pages/SootheAISellableWebsite.tsx` with the exact user-supplied code
3. Add a route for it in the app router
4. Ensure all lucide-react icons used are available
