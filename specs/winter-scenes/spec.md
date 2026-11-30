# Winter tree and snowman

## Intent

Add two restrained winter decorations to the existing portfolio: a tree beside the hero and a snowman after the contact form. These two ideas were selected from the visual review. Icicles are excluded.

## Requirements

- Match the existing midnight blue background, icy blue accents, white lights and muted red winter accessories. Both illustrations use softly shaded volumes, restrained detail and a small snow base with a contact shadow.
- The tree has dark evergreen branches, snowy tips and a few white lights. On wide desktop layouts it sits at the hero's lower right beside the introduction, approximately 200–280 px tall. It must never intersect the name or profession in English or Russian. At tighter widths use a smaller, flow-positioned scene below the profession; on phones target 100–140 px tall.
- The snowman has rounded snowy volumes, blue-gray shadows, a small carrot nose, coal details, twig arms and a muted red scarf. It faces slightly toward the form. Place it after the entire form, aligned right, approximately 120–160 px tall on desktop and 100–120 px on phones. Keep a clear gap from the submit button and footer. Form errors, attachments and success messages must push it down naturally.
- Show decorations only in winter appearance. Original appearance must preserve its existing layout with no reserved decoration space.
- Keep the central and upper hero clear for the existing snow and Santa flight. Preserve the heading's existing snowfall, sidebar, navigation and forms.
- No dependencies, remote assets, rendering workers or WebGL. The tree remains decorative and pointer-transparent. The snowman interaction is defined in [interaction-and-depth.md](interaction-and-depth.md); its button is accessible while its artwork and screen effect remain hidden from assistive technology. The later [lights, gifts and scoop refinement](lights-gifts-and-scoop.md) permits restrained CSS loops for tree lights and gifts and supersedes the earlier rigid-arm throw timing.
- Support 320 px through wide desktop, both locales, short viewports and reduced motion without horizontal overflow or clipped text.
- Preserve unrelated uncommitted work. No deployment, commits or changes to backend/form behavior.

## Acceptance

Inspect both scenes at desktop and mobile sizes. Check text/decoration separation at 320, 390, 768, 1024, 1280, 1440 and 1920 px, both locales, appearance switching and reduced motion. Check snowman position after a form validation error without transmitting a message. Run TypeScript and focused formatting/style checks. Static artwork does not require artificial unit tests.
