# apps-cli-ai-toolkit-notion-review-panel Specification

## Purpose
Distribute the Knowledge Vault review workflow and its presentation panel according to host capabilities while keeping Notion writes on the connected Notion service.

## Requirements

### Requirement: Review workflow uses a connected Notion service
The Toolkit SHALL distribute `notion-review-notes` to all six targets. The skill SHALL verify that a connected Notion tool is available before querying, fetch current schema and review state, and use that connection for authorized writes. The panel server SHALL only present supplied data and SHALL NOT receive a Notion token.

#### Scenario: Notion connection is unavailable
- **WHEN** the user starts a review on a host without a connected Notion tool
- **THEN** the skill reports the missing connection without claiming that the review queue is empty

### Requirement: Panel follows host presentation capability
The Toolkit SHALL package the standalone `notion-review` MCP with its HTML resource for ChatGPT Desktop, Antigravity, Claude 3P Desktop, and DeepSeek Harness. The review skill SHALL use numbered text selection when the panel is absent or cannot submit a message. The ChatGPT Web and Hermes packages SHALL omit the local stdio panel. The Claude Code surface SHALL omit the panel MCP binding and use the text flow.

#### Scenario: DeepSeek Harness panel submits a result
- **WHEN** the DSH panel sends `ui/message`
- **THEN** its server configuration requests human approval for the message and keeps unrelated presentation servers blocked from sending messages

#### Scenario: Panel is visible but submission is unsupported
- **WHEN** the host renders the panel but rejects `ui/message`
- **THEN** the panel directs the user to report the identified note and result in chat, and the skill verifies the live Notion record before writing

### Requirement: Review result is verified before confirmation
The skill SHALL compare a submitted note ID and snapshot with the last rendered queue, refetch the selected page before writing, apply the existing stage and 90-day scheduling rules through the connected Notion tool, and verify the saved state before removing a note from the due list.

#### Scenario: A result was already saved after an uncertain response
- **WHEN** a write response is unclear but the page already contains the intended date, stage, and status
- **THEN** the skill counts that review once and does not replay the write
