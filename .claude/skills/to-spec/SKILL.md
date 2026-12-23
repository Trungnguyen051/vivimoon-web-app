---
name: to-spec
description: "Turn the current conversation into a spec and publish it to the project issue tracker: no interview, just synthesis of what you've already discussed. Use after /grill-with-docs, once a feature or idea has been sharpened, to produce the spec for this repo."
# Local fork of mattpocock-skills:to-spec (plugin ships with
# disable-model-invocation: true, which hides it from auto-invocation).
# This copy omits that flag so it's part of this repo's default feature
# workflow (see CLAUDE.md). Re-sync manually if the upstream skill changes —
# check ~/.claude/plugins/cache/claude-plugins-official/mattpocock-skills/*/skills/engineering/to-spec/SKILL.md.
# Local addition to keep on re-sync: the check that every tool a criterion
# names exists in the repo, and every claim about the present code is searched (step 3); the page-data line before page stories (step 3);
# the walk-all-steps test (Testing Decisions); the `Departs from Figma` list (step 3); every address state at both widths, and stored flags behind links (step 3); the height sum at 1024 (step 3).
---

This skill takes the current conversation context and codebase understanding and produces a spec. Do NOT interview the user; just synthesize what you already know.

The issue tracker and triage label vocabulary should have been provided to you. If not, tell the user to run `/setup-matt-pocock-skills`.

## Process

1. Explore the repo to understand the current state of the codebase, if you haven't already. Use the project's domain glossary vocabulary throughout the spec, and respect any ADRs in the area you're touching.

2. Sketch out the seams at which you're going to test the feature. Existing seams should be preferred to new ones. Use the highest seam possible. If new seams are needed, propose them at the highest point you can. The fewer seams across the codebase, the better - the ideal number is one.

Check with the user that these seams match their expectations.

3. Write the spec using the template below, then publish it to the project issue tracker. Apply the `ready-for-agent` triage label - no need for additional triage. Before publishing: Every tool, check, addon or script an acceptance criterion names exists in the repo now (`package.json`, `.storybook/main.ts`); if not, the spec lists it as work of its own or drops the words. Done when each named tool has been checked to exist. Every claim about the present code ("no user left", "its baselines change", "only X reads it") is backed by a search before it is written, in the open PRs the spec cites too. (#484) Every state an address can hold (narrowed, empty, past the end) is written for both widths, and for every link to another page the spec says what that page shows when a stored flag has changed it (a card closed earlier in the visit). (#499) A picture that keeps its drawn share of the width beside a text is summed at 1024, the narrowest desktop: its height there against the text's, padding included; when the text is taller, the spec says which gives way, the picture's shape or the space under it. (#520) A criterion about a sub-pixel move cannot say "nothing else changes" (text re-renders at a half pixel): it says "only these stories' baselines change, and only inside the moved element". (#436) Before the spec asks for page stories, it states how the page gets its data: a server loader the stories can feed, or a browser `fetch`; for a browser `fetch` it names the mocking tool the stories use, or defers the stories. A spec built from Figma frames has a `Departs from Figma` section: every frame or designer note it will not build as drawn (a default, a designer answer, a note that disagrees with a frame), each with its node id, what it says and what gets built; the reply that publishes the spec shows the user that list. Done when every note read from Figma is built by a user story or listed there. (#425)

<spec-template>

## Problem Statement

The problem that the user is facing, from the user's perspective.

## Solution

The solution to the problem, from the user's perspective.

## User Stories

A LONG, numbered list of user stories. Each user story should be in the format of:

1. As an <actor>, I want a <feature>, so that <benefit>

<user-story-example>
1. As a mobile bank customer, I want to see balance on my accounts, so that I can make better informed decisions about my spending
</user-story-example>

This list of user stories should be extremely extensive and cover all aspects of the feature.

## Implementation Decisions

A list of implementation decisions that were made. This can include:

- The modules that will be built/modified
- The interfaces of those modules that will be modified
- Technical clarifications from the developer
- Architectural decisions
- Schema changes
- API contracts
- Specific interactions

Do NOT include specific file paths or code snippets. They may end up being outdated very quickly.

Exception: if a prototype produced a snippet that encodes a decision more precisely than prose can (state machine, reducer, schema, type shape), inline it within the relevant decision and note briefly that it came from a prototype. Trim to the decision-rich parts, not a working demo, just the important bits.

## Testing Decisions

A list of testing decisions that were made. Include:

- A description of what makes a good test (only test external behavior, not implementation details)
- Which modules will be tested
- Prior art for the tests (i.e. similar types of tests in the codebase)
- For data that passes through several steps: one test that walks all of them and compares the same fields

## Out of Scope

A description of the things that are out of scope for this spec.

## Further Notes

Any further notes about the feature.

</spec-template>
