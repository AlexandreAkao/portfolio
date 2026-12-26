# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

**Primary:** recruiters and hiring managers in Brazil and Latin America evaluating Alexandre Akira for senior full-stack roles. They arrive from LinkedIn, a CV link, dev.to, or a referral, often on a phone and between other candidates. They need to judge seniority, range, and credibility fast, and they read both Portuguese and English.

**Secondary (by repository evidence, not separately confirmed):** engineers who find the blog through dev.to cross-posts or GitHub.

## Product Purpose

Personal portfolio and blog for Alexandre Akira, Senior Software Engineer ("Desenvolvedor de Software Sênior" in Portuguese), live at https://alexandreakira.dev. Sections: Hero, About, Experience, Education, Skills, Projects, Contact, plus a bilingual Blog.

**Success is a craft impression.** The visitor explores the site, switches between designs, and leaves remembering someone with range and taste. The hiring contact (email or CV download) follows from that impression rather than replacing it.

## Positioning

One body of content rendered through eight complete, switchable visual identities (Editorial as default since 2026-10-10, then Avant-garde, Engineer, Arcade, Terminal, Tape, Cartoon, Diorama). The site demonstrates frontend range alongside backend depth: a SaaS with 26 independent services, a warehouse system for 200+ distribution centers, and applied AI work with RAG and LLM integration.

**Confirmed decision (2026-10-10):** keep all five designs and differentiate them, rather than consolidate. The 2026-10-10 re-critique found them sharing one template (identical hero stacks; About, Education, Projects and Contact shared across worlds at 41–61% of page height; Engineer recognisable as a widely cloned template). Future work deepens each world's own staging instead of removing worlds; no design is removed without an explicit decision.

**Confirmed decision (2026-10-11):** Engineer was restaged as an Internet-Draft read in a pager (it had been recognisable as Brittany Chiang's v4 template), and two worlds from the same direction round were added rather than discarded: Terminal (a dark shell session, the category standard played straight) and Tape (punched teletype paper tape; "Fita" in Portuguese). The site now has seven worlds.

**Confirmed decision (2026-10-11):** an eighth world, Cartoon ("Desenho" in Portuguese), was added at the user's request: a 1960s cartoon's opening titles, chosen by the user from a direction round (seed aae49696). It carries a caricature of Alexandre drawn in SVG from the avatar, which the user asked for. It is a homage to the era's style, never to its characters.

**Confirmed decision (2026-10-13):** a ninth world, Clay ("Massinha" in Portuguese), was added at the user's request for a Three.js world following Cartoon's example: a stop-motion plasticine set with a live Three.js puppet of Alexandre, modelled after the Cartoon caricature without the coat (direction round seed 08c073e6). The user chose it over the architectural-model direction after seeing both as a lab prototype, steered it toward "more developer" (clay desk, laptop showing code, rubber duck, `</>`), and set the puppet's shirt to #0B3D2E. After the first build the user found it read as cinema rather than developer ("muita vibe de cinema e não de desenvolvedor"), so the film-set staging (clapperboards, takes, a wrap) was replaced by developer objects pressed in clay: keycaps for controls, editor windows on a git branch, a clay keyboard for skills, sticky notes, repository folders, a closing tag.

**Confirmed decision (2026-10-21):** Creative was removed at the user's request ("Quero remover um tema creative"). This is the explicit decision the 2026-10-10 entry asks for before any world is removed. The site now has eight worlds; a visitor who had Creative saved falls back to Editorial.

**Confirmed decision (2026-11-01):** Clay was removed at the user's request ("Quero remover o tema de massinha"). The site now has seven worlds, and Avant-garde is the only one with WebGL; a visitor who had Clay saved falls back to Editorial.

**Confirmed decision (2026-11-02):** an eighth world, Diorama (same name in Portuguese), was added at the user's request: a Three.js miniature of his room seen from outside, where scroll is a working day from 08:00 to 22:00. It is the user's own fusion of two options from direction round 817c6fc2, Impeccable's pick (the working day) and the category standard (the isometric room), judged as a lab prototype. The user asked for it brighter than the sketch and, at the checkpoint, for text never to overlap the scenes: copy sits on paper cards or in the hero's own clear column, never bare over the room. The site now has eight worlds; Avant-garde and Diorama are the ones with WebGL. Later that day the user found the room sparse, its modelling too simple and the night too dark ("tambem acho que quando fica a noite ele fica muito escuro"), pointing at Sooah's room folio as inspiration, not as a model to copy: the room gained lived-in detail and refined furniture, and the evening is now lit by a moon and the room's own practicals, with the page ground holding at a night blue. That night the user found the text's presentation confusing ("a disposição, como ta sendo apresentado as informações, os texto não ta bem apresentado, ta confuso"): cards floating over a moving scene, a clock louder than the copy, three navigations at once. A lab compared tidied cards (A) with a split page (B), and the user chose B: from 1024px the room stands in a fixed panel and the day reads as a paper planner beside it, every hour in its margin; phones keep the band. On 2026-11-03 the user found the arrival a mere flick ("ele atualmente ta um flick": a photo, then the room, no intro at all): it was the 08:00 still brightening in 1.45s. A lab played three arrivals on the live room (A the day lights up, B the model is built, C a login pulling back from the monitor); the user hesitated between A and B and chose D, their fusion: the curtain holds 07:59 in the dark until the room is live, the model is built at dawn with the room's lights on, then 08:00 and the sun come in and the day's page is laid beside the room. At first a theme switch kept the short quick-change; the user noticed ("Essa intro não ta acontecendo quando muda de um tema pra o diorama") and, since Editorial is the default and most visitors reach Diorama through the switcher, agreed that the first switch in a session plays the arrival too. The user then wanted it to appear more than once, in a lighter form; a lab compared the light alone with the page already in place (X, the assistant's recommendation), the dawn with the page (Y), and a quick build (Z), and the user chose Z: every switch back builds the model again in about half the time. The user then found a flick on reload, suspecting the image: the still stood in for about 1.5s and crossfaded to a room it did not line up with, and on a reload deep in the day it showed 08:00 before jumping to the hour. Now the still appears only when there is no room to wait for; a room on its way comes in over the bare ground. Testing on a slower computer the user found the room slow to appear, though smooth once there, and asked for a loading, accepting a longer wait because this world exists to show the 3D ("mesmo demorando um pouco mais acho que vale a pena"). A lab compared three; the user chose the running clock, so the wait is the hour before the day, and the curtain now waits up to 10s instead of 4s, the old cap having cost slow machines the arrival by milliseconds. On a reload the user then saw the loading end with no build ("ta tendo loading, mas ele não ta aparecendo a animação de montagem"), so a reload at the top of the day now builds the room in its panel too, with the page already there to read. On 2026-12-26 the room was modelled again. The user liked the concept and wanted only the modelling changed ("Eu gosto do conceito que ta o diorama, o quarto. Estou falando que talvez a modelagem poderia mudar"), with parele.com.br as a reference for the craft, not a model to copy. A lab showed the same room as a handmade scale model on a table; the user liked it except for two things, Akira's own modelling and his hopping between hours, so he became one continuous body who gets up and walks, and the user approved it ("Ta otimo agora"). The page, its sections and its copy did not change: only what the panel draws, and the arrival, which now ends with the blind going up and Akira waking.

## Operating Context

- Entry points: LinkedIn (linkedin.com/in/alexandre-akao), dev.to (alexandreakira), GitHub (alexandreakao), and the CV link.
- Blog posts cross-post to dev.to through RSS (`/rss.xml` and `/pt/rss.xml`), which carry the full Markdown-rendered body. Post content must read cleanly outside the site's styling.
- Design choice persists in `localStorage` (`design`); language persists in `localStorage` (`lang`) and can be forced with `?lang=pt`. Both are applied before first paint.
- CVs on hand: `public/resume/Alexandre_Akira_en_CV.pdf` and `public/resume/Alexandre_Akira_ptbr_CV.pdf`. Downloads follow the active language in heroes, Contact, and the mobile menu, including without JavaScript.
- Contact is a `mailto:` button to the address in `src/data/social.ts`.

## Capabilities and Constraints

- Static Astro 5 site with React 19 islands, Tailwind CSS v4, Motion, and Three.js for the Avant-garde and Diorama designs. No server, no form handler, no analytics configured.
- Locales: English is the default at `/`, Portuguese at `/pt/`. **Confirmed decision:** keep English as the default locale. Portuguese is a full peer with content parity, not a fallback.
- Design registry lives in `src/data/designs.ts`. All designs render at once and CSS visibility toggles the active one via `data-design`. Adding a design means registry entry, per-section components, and tokens (see CLAUDE.md).
- Shared content lives in `src/data/*.ts` (experience, education, skills, projects, social) and `src/i18n/*.json`. Designs consume it; they never fork it.
- **Confirmed decision:** the mailto button is the contact mechanism. The form strings that went unused (`contact.name`, `contact.email`, `contact.message`) were removed on 2026-10-10; Contact now pairs the mailto button with the visible address (with copy) and the CV.
- Terminology: English copy says "Engineer", not "Developer" (enforced via PR #1). The main title is "Senior Software Engineer" in English and "Desenvolvedor de Software Sênior" in Portuguese (user decision, 2026-10-13). Experience titles keep their role-specific wording; FUNCAP is "Undergraduate Research Fellow" / "Bolsista de Iniciação Científica".
- No linter or test runner is configured.

## Brand Commitments

- Name: Alexandre Akira. Title: Senior Software Engineer / Desenvolvedor de Software Sênior.
- Tagline in copy: "Building scalable distributed systems, modern web applications, and AI-powered solutions."
- **Confirmed decision (2026-12-25):** under the tagline the hero names the technologies that span the career (C#/.NET, Node.js, TypeScript, React, AWS, Azure, Kubernetes; `heroStack` in `src/data/skills.ts`), and each role in Experience shows its main ones before the details (`stack` in `src/data/experience.ts`, the same list as that role's line in the CV). The user kept the tagline and turned down one naming the AB InBev warehouse platform, so the introduction is not tied to a single employer.
- **Confirmed decision (2026-12-25):** a shared link shows a card (`public/images/og-{en,pt}.png`, in the page's language) with the name crossing eight diagonal slices, one per world, and the role, the `heroStack` technologies and the address below, with no employer. The user picked it over a photo, the cartoon, the 3D room and one letter per world. Posts keep their own cover. `npm run og` redraws it.
- Voice as written: first person, direct, confident, metric-led.
- Assets: avatar at `src/assets/images/avatar.jpeg` (also `public/images/avatar.jpeg` for Open Graph), favicon at `public/favicon.svg`. No logo or wordmark beyond the name.

## Evidence on Hand

All figures below were confirmed accurate as written by the user.

- Working in the industry since 2018; the confirmed 8+ years metric remains. Listed roles begin Aug 2019.
- One current role: AmbevTech (Nov 2020 to present). Seva / Appointally ran alongside it from Apr 2025 to Oct 2026.
- Metrics: 26 independent services (Appointally); 200+ distribution centers and 18% lower infrastructure costs (AmbevTech WMS); 52 components across 10+ apps with 95%+ test coverage (AmbevTech UIKit); multi-country LATAM rollout (BEES B2B). The previously confirmed 40% order-processing reduction remains in WMS details.
- Education: postgraduate degree in Applied AI Engineering (UNIPDS, May 2024 to May 2025); MBA in Full-Stack Development (Sirius, May 2024 to May 2025); Bachelor's in Computer Science (UNIFOR, Jan 2018 to Jan 2022).
- Languages: native Brazilian Portuguese and C1 English.
- Work details: Seva was remote, part-time, Canada; AmbevTech / AB InBev is remote, Brazil. NATI projects are Athena (quizzes) and Banca (Journalism publishing); FUNCAP research is Unifall (fall detection with Python and Machine Learning).
- Blog: two posts per locale ("I Hit the Free Review Limit, So I Put Stockfish in a Browser Tab", 2026-12-14; "ES6, ES7, ES8... What Feature Is That?", 2023-11-18), each with a cover in `src/assets/images/blog/`. **Confirmed decision (2026-12-25):** the "Clean Architecture in Microservices" post was removed at the user's request because it was not written correctly (it claimed 19 services and RabbitMQ, against the 26 and Azure Service Bus on record).
- Personal projects: DevTray (native macOS utilities, https://devtray.app); Ordenados (ITO-inspired digital card game with Next.js, Supabase, and WebSocket); Azure Open PR (React/Vite Chrome extension); Design Patterns TS (retained as complementary work).
- Current CV PDFs in English and Portuguese, copied from `../resume-cv` on 2026-10-13. Both `.tex` sources informed the content update; extra skills, BEES/UIKit dates, and previously confirmed complementary metrics were retained with the user's approval.

**Absences that future work must not fabricate:** no testimonials or recommendations, no client logos, no case-study write-ups beyond the experience bullets, no live URLs or screenshots for professional projects (they are internal enterprise systems), no analytics or traffic data.

## Product Principles

1. **The site is the proof.** Range is shown, not told. Each section should make the craft impression before it makes a claim.
2. **Two languages, one product.** Portuguese gets parity in content, copy quality, and features. Nothing ships in one locale only.
3. **Metrics over adjectives.** Keep the confirmed numbers in front. Never add a number that is not in Evidence on Hand.
4. **Recruiter speed inside any skin.** A phone skim must surface seniority, current role, and how to reach out within seconds, in every design.
5. **Shared content, swappable presentation.** Product truth lives in `src/data` and i18n. Designs consume it and never diverge from it.
