## MODIFIED Requirements

### Requirement: Toolkit presents language feedback in the selected format

The Toolkit SHALL use the shared local feedback MCP on ChatGPT Desktop, Antigravity Desktop, and DeepSeek Harness. Hermes SHALL use Markdown. The card server SHALL be read-only and SHALL render the model's feedback from the versioned payload without making its own model or network request or persisting the prompt. The coach SHALL allow the main reply to proceed when feedback presentation fails.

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

- **WHEN** the Toolkit is packaged for ChatGPT Web or Claude Desktop 3P
- **THEN** it contains no Toolkit coaching hook or feedback card server for that target

#### Scenario: A host requires hook trust

- **WHEN** a client requires trust for the new or changed hook definition
- **THEN** the Toolkit leaves approval to the user through the host's normal controls
- **AND** CLI installation alone is insufficient to claim that the hook ran

#### Scenario: DeepSeek Harness uses the shared feedback card
- **WHEN** the Toolkit is installed in a supported DeepSeek Harness profile and an original user turn qualifies
- **THEN** the profile presents the same MCP Apps HTML used on the other card targets and continues the original task
- **AND** the package uses a generic MCP Apps host and the Toolkit's shared local feedback service
- **AND** the release keeps its existing plugin identity and Anki binding

#### Scenario: The previous DeepSeek Harness coach is still enabled
- **WHEN** the Toolkit is installed in a profile with the previous standalone coach
- **THEN** distribution preserves the previous plugin and its stored feedback
- **AND** the migration instructions explain how to verify the Toolkit and disable the previous coach to avoid duplicate feedback
