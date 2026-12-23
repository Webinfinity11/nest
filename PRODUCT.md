# Product

<!-- Inferred from the owner's brief, the company deck (Nest Group Presentation.pdf) and the logo files. Assumptions are marked. -->

## Platform
web

## Users
Owners, developers, facility managers and engineers of hotels, malls, business centers, clinics, factories and premium housing in Georgia. They are deciding whom to trust with a building's systems. (Assumption: mostly on a laptop at work, then shared as a link and opened on a phone.)

## Product Purpose
Company site for Nest Group, a Georgian technology and engineering company: BMS / KNX / smart home, industrial automation, SCADA, energy management, solar, EV chargers, weak current. Success is an email or a phone call.

## Positioning
Separate engineering systems become one centralized, easily managed ecosystem.

## Brand Personality
Precise, modern, confident. Motto: "Engineering Intelligence. Building the Future."

## Constraints
- Node server on Railway with Postgres; copy is edited in `/admin` (see README). No forms that pretend to send: contact is mailto, tel and copy.
- Georgian is the default (`/`), English at `/en`. Default copy lives in `src/content`; the owner edits the live copy in `/admin`.
- Never invent clients, numbers, certificates, years, photos or testimonials. Only what is in `src/content`.
- Subcontracted projects stay marked as such.

## Accessibility
WCAG 2.2 AA. `prefers-reduced-motion` gets the complete page without scroll-scrubbed motion. Content is readable with no WebGL and no JS.
