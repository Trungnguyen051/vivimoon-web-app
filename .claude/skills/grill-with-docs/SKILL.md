---
name: grill-with-docs
description: A relentless interview to sharpen a plan or design, which also creates docs (ADR's and glossary) as we go. Use before starting any new feature, idea, or plan on this repo.
# Local fork of mattpocock-skills:grill-with-docs (plugin ships with
# disable-model-invocation: true, which hides it from auto-invocation).
# This copy omits that flag so it's part of this repo's default feature
# workflow (see CLAUDE.md). Re-sync manually if the upstream skill changes —
# check ~/.claude/plugins/cache/claude-plugins-official/mattpocock-skills/*/skills/engineering/grill-with-docs/SKILL.md.
---

Call the Skill tool twice, for "grilling" and "domain-modeling".

For any anchor, link or control that scrolls, ask "what scrolls: the page or a container, and does the page stay in view?" A scroll target that hides the page title is a product decision, so the owner makes it in the grilling and the spec states it. (#436: the spec said "scrolled to that group's section", the build moved the page 724px, and the owner then asked for column-only scrolling.)
