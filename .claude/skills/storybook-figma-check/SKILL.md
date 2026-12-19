---
name: storybook-figma-check
description: Compare Storybook stories against their Figma frames by eye and list what is off. Use when a ticket changes stories that have Figma frames, or when asked whether a story matches Figma.
---

Storybook itself goes through the official Storybook skills: `ui-review` starts or reuses the dev server, finds story ids and links a story (`npx storybook tools stories preview`). This skill adds the Figma side.

For each story and its frame (the file key and node id come from the story or the ticket):

1. Fetch the frame with the Figma `get_screenshot` tool; its `original_width` is the frame's width.
2. With the Playwright browser tools, resize the window to that width, open the story's iframe, `<storybook>/iframe.html?id=<story-id>&viewMode=story`, and take a full-page screenshot.
3. Compare the two by eye, region by region: layout, spacing, type, colour, icons, images, copy.

Report every difference as one row: story id, frame node id, what is off (which element, Figma's look, the story's look). A story that matches gets a row saying so.
