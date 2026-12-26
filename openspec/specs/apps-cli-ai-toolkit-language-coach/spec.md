# Cthu AI Toolkit Language Coach Specification

## Purpose

Help users improve their written English during normal conversations and preserve the original task flow across supported Toolkit hosts.

## Requirements

### Requirement: Toolkit routes feedback once per explicit request

The Toolkit SHALL request English feedback only on a direct correction request in the current user turn. It SHALL preserve the main task, keep language training separately opt-in, and present feedback at most once for that turn.

#### Scenario: Explicit English feedback

- **WHEN** the user asks to correct their English or check their English grammar in English or Chinese
- **THEN** coaching covers the requested wording and preserves intent
- **AND** the host continues answering the original request

#### Scenario: Ordinary conversation

- **WHEN** the user requests a code review, translation, explanation or other task without asking for English correction
- **THEN** the hook stays silent regardless of the language or length of the prompt

#### Scenario: Quoted requests and pasted material

- **WHEN** only a quoted example, command or code block requests a correction
- **THEN** the hook stays silent
- **AND** a separate direct request after pasted text qualifies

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
