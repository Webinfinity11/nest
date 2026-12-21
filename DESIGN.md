# Direction contract: "The mark is the floor plan"

**Thesis.** The Nest mark is three pieces with diagonal cuts around a square void. Seen from above it is a building's floor plan. The preloader draws that plan; then the camera drops and the plan rises into a tower. The same building, pulled apart floor by floor, explains the seven systems. One object carries the whole site. Refused: near-black plus neon, glowing particle globes, HUD chrome, icon-card grids, stock photos.

**Scene.** Dusk over a building whose windows are coming on. Navy is brand; the only warm colour on the site is lit windows.

**Colour** (tokens in `src/app/globals.css`, no others). ink `#0e1430` ground, navy `#263058` (brand) masses, slate `#46538c`, haze `#a3afd8` secondary text on dark, ice `#dce3f5` text on dark, field `#edf0f8` light ground, paper, **lamp `#ffb85c`** = "a system is on": lit windows, the primary CTA, focus, selection. Never lamp as body text on light, never decorative.
One theme switch only: dusk (hero, about, systems) to daylight `field` (process, projects, clients, partners, sectors), then back to ink for contact and footer.

**Type.** One family: Noto Sans Georgian (variable wdth 62.5-100, wght 100-900). The voice is the logotype's own: NEST heavy + GROUP light, so headlines pair `heavy` and `light` runs. No mono, no second family, no eyebrow labels above headings, no section numbers. `font-stretch` may animate.

**Shape.** Square corners. The only ornament is the mark's 35 degree cut (`cut-tr`, clip-path wipes, image masks). No radii, glows, glass, gradient text, hairline grids.

**Building** (`src/lib/stage.ts` is the only DOM/3D bridge). Plan = the three paths of `public/brand/mark-blue.svg` (viewBox 157.68): arch block, left base, right pillar, as `THREE.Shape`s extruded into roughly 24 floor plates with thin gaps; the three pieces may finish at different heights. Navy matte material, cool key light, soft ground contact; windows are instanced and lit warm by a per-instance attribute. Systems light their own part: bms = windows floor by floor, automation = plant in the base, scada = risers linking the three pieces, energy = floor slabs, solar = roof panels, ev = ground-level chargers at the pillar, lowvoltage = points on every corner edge.

**Motion.** GSAP + ScrollTrigger + SplitText + Lenis only. One authored sequence (preloader to hero), one pinned story (systems), and quiet supporting motion elsewhere, each different: clip-path wipes along the 35 degree cut, weight/width shifts, line reveals. No identical fade-up on every section. UI feedback under 250ms, entrances 600-1000ms, `cubic-bezier(.16,1,.3,1)`. Content is visible without JS: hidden start states are set only by JS.

**Preloader (built, `src/components/intro`, film sources in `tools/intro`).** Light `field` ground. The outline of the mark draws together with the counter from 0, three navy pieces dock along their cuts, and the mark becomes the roof of a photoreal Cycles-rendered building that rises, lights its windows, and lets the camera fall through its courtyard into the page. About 7 s, landscape and portrait films. Owner's decision: no photos in the preloader. Plays on first visit and on reload, not on the language switch; any click or key skips it; reduced motion, no JS or a failed download go straight to the page.

**Restart.** The owner rejected the first dark version ("nothing is visible"). Build one step at a time, light first. `components/stage`, `Preloader`, `Hero`, `About`, `Systems` and the section stubs are unmounted leftovers of that version.

**Page order and layout families**
1. Nav: logotype by locale, 4 links, language switch, CTA; one line, 72px; full-screen menu on mobile.
2. Hero (100svh): copy left in about 6 columns, building right and bleeding off the top; h1 at most 3 lines in Georgian, sub, CTA plus text link. Nothing else.
3. About: one large statement whose words go from light to heavy with scroll, body below, building drifting behind.
4. Systems: pinned; floors pull apart; left column is the index of seven names, active one heavy with body and items. Mobile: building sticky on top ~45svh, steps scroll below. Keyboard and screen readers get a plain list.
5. Process (daylight starts with a diagonal cut transition): five steps on one horizontal line that fills; vertical on mobile.
6. Projects: filter buttons plus large-type rows; first 8, then "all projects". Filtering animates with FLIP and is announced.
7. Clients: static logo field, masks tinted navy. Partners: statement plus the page's single marquee. Logo images are alpha masks, shown alone.
8. Sectors: six names as big running type.
9. Contact (ink): title, huge email link, phones, copy buttons with feedback. The building returns, every window lit.
10. Footer: motto in heavy/light, oversized logotype, rights.

**Performance.** three.js is code-split and loaded after first paint; DPR capped at 1.75; loop pauses offscreen and when the tab is hidden; instancing; under 60 draw calls; no postprocessing. Poster fallback is the static SVG mark. LCP is the h1 text.
