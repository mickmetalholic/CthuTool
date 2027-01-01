## 2. Naming, outlines and registration

Use the same structure for every topic. Track each page independently. A single `Outline` represents the complete scope, sequence and conceptual relationships. Pages may link freely without a fixed hierarchy.

### Duplicate checks and page names

Search names, aliases, abbreviations and full forms. Compare outlines and prose to establish identity. Reuse the original page and name, including unregistered knowledge pages. Apply the following conventions only to new pages. Ask only when ambiguity affects selection or scope.

- Prefer concise English nouns or noun phrases. Use Title Case for general concepts such as `Dependency Injection`. Qualify ambiguous topics, e.g. `JavaScript Closures`.
- Preserve official spelling and case for products, projects, standards and code identifiers such as `Node.js` and `esbuild`. Put established abbreviations before the full English name, e.g. `RAG (Retrieval-Augmented Generation)`.
- Name the topic alone. Omit status, date, difficulty and the current question. Put specific questions in the relevant outline node.

### Design the learning path

- **Register for later.** Set `status:: #LATER` and immediately create or complete the English `Outline` from the user's intent and existing knowledge. For registered topics report current status and location, adjusting scope or status as requested. End registration without a lesson.
- **Work backward from outcomes.** Decide internally what the learner should be able to explain, implement or judge. Imagine a test in a new situation, then identify required concepts and prerequisites. Check existing material and authoritative sources, including current official documentation for changing implementations. Map the user's questions to blocks without a separate goals section.
- **Move from the whole to details.** Start with motivation and the smallest complete model. Follow dependencies through mechanisms, implementation, trade-offs and verification. Organize systems by data flow or lifecycle, concepts by definition, boundaries and applications, and tools by real workflows. Choose meaningful chapter names. Where useful, develop one example from simple cases to exceptions. Change scenarios for assessment.
- **Check existing connections.** Inspect outbound links and references to the page name, aliases and block IDs in other pages and journals. Recheck for the current block while teaching. Read surrounding context for overlooked prerequisites, counterexamples, implementations and reusable findings. Include only what the page needs. Avoid copying backlink lists.

### Organize blocks and links

- **Hierarchy.** Use `Outline` → chapter → knowledge block → body. Keep sibling headings at comparable abstraction levels. Express composition, detail or evidence through indentation. Only direct children of chapters count toward progress. One chapter can suffice.
- **Granularity.** Give each block one idea that can be explained independently and checked with one question. Use short English concepts or noun phrases with necessary qualifiers. Move long questions, instructions, excerpts and explanations out of titles. Split independently testable ideas into siblings. Keep conditions, examples and counterexamples supporting the same point together in the body.
- **Progressive writing.** Outline the full scope at registration and write prose while studying. When rebuilding, integrate valuable older material in place. Nest explanations, code, observations and sources as useful without fixed subheadings. State reusable conclusions as self-contained sentences with conditions. Distinguish hypotheses and planned experiments from facts and measured results.
- **Semantic links.** Use `[[Actual page name]]` in context for prerequisites, comparisons, implementations, causes or applications. Link only existing pages or those actually created this session. Logseq provides backlinks automatically. Omit symmetric links and separate relationship lists. Use plain text for absent pages. Check duplicates and register only for intended independent study. A mention never warrants creating a page or changing another page's status.
- **Exact reuse.** To show an existing stable definition, result or conclusion verbatim, verify the actual `id::` and reference the body block with `((uuid))`. Explain its relevance. Avoid progress headings. Without an ID use a page link and short explanation. Never guess IDs or edit another page merely to create a link.
- **Start or resume.** For immediate study, register directly as `#NOW` and initialize blocks under the rules below. First show the English outline, explain recording briefly and start section 3 diagnosis. When resuming, name the current chapter and block and continue from prior progress. Ask only when unclear scope would materially change the path.

In this example static imports passed verification. The learner has studied `require()` and the explanation is recorded, but independent verification is pending. Resume there.

```markdown
status:: #NOW

- Outline
	- Dependency loading
		- DONE Static imports in [[ESM (ECMAScript Modules)]]
			- A static import declares its dependency before the module body runs.
		- TODO Conditional loading in [[CommonJS]]
			- In Node.js, a call to `require()` inside an untaken branch never runs.
	- Module evaluation
		- TODO Module caching in Node.js
		- TODO Circular dependencies during initialization
```

### Sources and practice resources

- **Select for a purpose.** At registration or rebuilding, choose material that helps the learner start, understand mechanisms, practice or verify results. Prioritize user materials, official documentation and specifications, original papers and author-maintained examples. Supplement with tutorials, books, videos, datasets or local demos as needed. Highlight one starting resource without quotas or mandatory links per block.
- **Verify before listing.** Open originals or inspect local files to check title, content, accessibility and applicable version. Link directly to sections, papers, code or datasets. Mention language, prerequisites and access limits when useful. Never present unverified material as verified. Preserve original sources and anchors. Report temporarily unreachable older links.
- **Support selective reading.** Reuse a single top-level `- Sources` outside `Outline` when resources exist. Write entries in English as `[Author or project · Title](URL) — relevant concept and specific use`. Include locatable paths for local materials. List short sets in learning order and group larger sets by topic or purpose. Distinguish primary evidence from practice and further reading. Exclude resources from progress.
- **Maintain during study.** Prefer existing sources. Cite specific conclusions, version differences or experiments near the supporting prose. Keep shared resources in `Sources`. Check both locations before adding and deduplicate by link, content and version. Reread placement, purpose, links and existing sources after updates.

### Rebuild and adjust

- **Preserve context.** Query legacy pages read-only. During study adjust the current chapter as needed. For explicit rebuilds stay within scope. Map old blocks to new positions first. Retain useful content, questions, quotations, code, verification results, sources and anchors. Preserve referenced IDs and meanings. Keep the original anchor in only one place after a split. Consult legacy progress records without maintaining them.
- **Adapt to understanding.** Explain brief prerequisites in the body. Insert independent prerequisites before dependent blocks on the same page. Preserve markers on moves and renames. After splitting, retain `DONE` only on verified parts. After merging, retain it only if all parts passed. On active or paused pages with progress mark new or unverified blocks `TODO`. Add no markers while organizing untouched or completed pages. Relocate the current block after changes. Reorganization alone leaves page status unchanged.
- **Check the collapsed outline.** Headings alone should convey the sequence, with prerequisites before use and each block clearly placed and independently testable. Expand to verify preservation of knowledge and evidence without duplicates, valid links and references, and support for additions. Edit only the selected page.

### Status transitions

Header `status::` governs the page. Use `- TODO Title` or `- DONE Title` only for direct children of chapters, two levels below `Outline`. `TODO` means independent verification is pending this round. `DONE` meets section 3's standard. Change only the leading study marker. Preserve indentation, prose, properties, block IDs, code and unrelated tasks. Manage linked pages independently.

- **Registration → `#LATER`.** Outline untouched pages without markers. Initialize immediate starts directly as `#NOW`.
- **Start or resume → `#NOW`.** At actual start, mark all unmarked knowledge blocks across the page `TODO` in one pass. On resume or legacy pages preserve `DONE` and `TODO` and fill only missing markers. Keep `#NOW` while awaiting answers, pausing conversation or addressing prerequisites.
- **`#NOW` → `#LATER`.** On explicit deferral preserve markers to distinguish paused work from untouched topics.
- **`#NOW` → `#DONE`.** Once every block and the integrated assessment pass and the user confirms completion, clear block markers and close under section 5.
- **`#DONE` → `#NOW`.** Reopen only for an explicit new round on the same goal. Reset all knowledge blocks to `TODO` and preserve prose. Ordinary review and Notion promotion leave study status unchanged.

Replace the old status on every transition so each item has one status. Continue using existing Logseq status queries. Notion `Status` independently manages permanent notes.
