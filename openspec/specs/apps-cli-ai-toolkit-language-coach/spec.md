# Cthu AI Toolkit Language Coach Specification

## Purpose

Help users improve their written English during normal conversations and preserve the original task flow across supported Toolkit hosts.

## Requirements

### Requirement: Toolkit routes coaching once per English user turn

The Toolkit SHALL apply the same local detection and correction rules on its coaching targets. It SHALL examine the latest user-authored prompt, keep the original task intact, and request coaching at most once for the turn.

#### Scenario: English prose and English-dominant mixed prose qualify

- **WHEN** the user submits English prose or English prose with a few non-English placeholder words
- **THEN** the host receives coaching instructions before processing the requested task
- **AND** feedback preserves the intended meaning, covers meaningful grammar, idiom, or style improvements, and leaves already natural wording unchanged
- **AND** the host continues to answer the original request

#### Scenario: Non-prose and non-English prompts stay silent

- **WHEN** the prompt is empty, malformed, Chinese-dominant, or consists only of commands, code, or code-like identifiers
- **THEN** the coach gives no feedback and the host continues processing the prompt normally

#### Scenario: A short trailing request follows pasted content

- **WHEN** a long pasted body is followed by a much shorter user-authored request
- **THEN** the coach evaluates the trailing request for English prose and ignores a trivial acknowledgement

#### Scenario: A turn involves multiple model invocations

- **WHEN** the host invokes the model again for a tool result or continuation of the same user turn
- **THEN** the coach adds no second instruction or feedback for that turn
- **AND** a subsequent user turn with identical wording is evaluated independently

### Requirement: Toolkit presents language feedback in the selected format

The first coaching release SHALL use the shared local feedback MCP on ChatGPT Desktop and Antigravity Desktop and use Markdown on Hermes. The card server SHALL be read-only and SHALL render the model's feedback from the versioned payload without making its own model or network request or persisting the prompt. The coach SHALL allow the main reply to proceed when feedback presentation fails.

#### Scenario: A desktop target can render the feedback tool

- **WHEN** the installed and trusted hook qualifies a prompt and the target can render the bundled tool
- **THEN** the model calls `cthu_language_feedback_present` once with the original prose, best wording, and ordered notes in the versioned format
- **AND** the user sees the feedback card and the main reply without a duplicate feedback section

#### Scenario: The card tool is unavailable or fails

- **WHEN** coaching qualifies on a card target and the tool cannot present its result
- **THEN** the main reply begins with equivalent Markdown feedback and continues with the original task

#### Scenario: Hermes uses Markdown

- **WHEN** coaching qualifies in Hermes
- **THEN** the main reply begins with the Markdown feedback and continues with the original task
- **AND** the package needs no feedback MCP server on this target

#### Scenario: A target has no automatic coach selection

- **WHEN** the first coach release is packaged for ChatGPT Web, Claude Desktop 3P, or DeepSeek Harness
- **THEN** it contains no Toolkit coaching hook or feedback card server for that target
- **AND** any installed DeepSeek English coach retains its configuration

#### Scenario: A host requires hook trust

- **WHEN** a client requires trust for the new or changed hook definition
- **THEN** the Toolkit leaves approval to the user through the host's normal controls
- **AND** CLI installation alone is insufficient to claim that the hook ran
