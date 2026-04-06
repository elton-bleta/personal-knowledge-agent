# n8n Workflow Patterns

## What is n8n?

n8n is a workflow automation tool that lets you connect services and build automation without writing backend code. It is self-hostable, open source, and has a visual node-based editor.

Each workflow is a graph of nodes. Data flows between nodes as JSON objects called "items".

## Core Concepts

### Nodes
Every action in n8n is a node. Types:
- **Trigger nodes**: Start the workflow (Webhook, Schedule, Email, etc.)
- **Action nodes**: Do something (HTTP Request, Postgres, Send Email, etc.)
- **Logic nodes**: Control flow (IF, Switch, Merge, Wait)
- **AI nodes**: AI Agent, OpenAI, Anthropic, Tools

### Items
Data in n8n flows as arrays of items. Each item is a JSON object with a `json` property.

```json
[
  { "json": { "name": "Elton", "role": "developer" } },
  { "json": { "name": "Alice", "role": "designer" } }
]
```

Nodes process all items by default. Use expressions to access item data: `{{ $json.name }}`

### Expressions
Dynamic values using JavaScript inside `{{ }}`:
- `{{ $json.fieldName }}` — current item field
- `{{ $node["NodeName"].json.field }}` — data from a specific node
- `{{ $fromAI("fieldName", "description") }}` — let the AI agent fill this value

## AI Agent Node

The AI Agent node in n8n is the equivalent of the agent loop you build manually in code. It:
1. Takes a system prompt and user message
2. Has access to connected Tool nodes
3. Runs the ReAct loop automatically
4. Returns a final text response

### Connecting Tools to an Agent
Tools connect to the AI Agent via the "Tools" input connector (the small connector at the bottom of the agent node). Any node can be a tool if connected this way.

Built-in tools: Calculator, Wikipedia, SerpAPI, HTTP Request, Code, Postgres

### $fromAI() Expression
When a tool node has dynamic fields, use `$fromAI()` to let the agent decide the value:

```
{{ $fromAI("search_query", "The search query to look up") }}
```

The agent reads the description and fills in the value based on context.

## Human-in-the-Loop Pattern

Used when a workflow needs human approval before continuing.

Pattern:
1. Workflow runs up to the approval point
2. **Wait node** pauses execution and provides a `resumeUrl`
3. An email or notification is sent with two links: Approve (resumes with approved=true) and Reject
4. When the human clicks a link, the Wait node resumes
5. An IF node checks the approval value and routes accordingly

```
Trigger → Process → Wait node → IF (approved?) → Yes: Continue / No: Stop
```

The Wait node generates a unique resumeUrl per execution. This URL can be called via GET or POST to resume the workflow.

## Webhook Pattern

Webhooks allow external systems to trigger n8n workflows.

```
External system → POST /webhook/your-id → Workflow runs
```

In production: use the production webhook URL (only active when workflow is active).
In development: use the test webhook URL (only active when listening in editor).

Always respond to webhooks quickly. If processing takes time, respond immediately with 200 and process asynchronously using a second workflow triggered via n8n's internal API.

## Postgres Node

Connect to Postgres with credentials stored in n8n. Operations:
- Execute Query: run any SQL
- Insert: insert a row
- Update: update rows
- Select: fetch rows

For pgvector operations (like similarity search), use "Execute Query" with raw SQL since pgvector operators are not in the built-in UI.

## Sub-workflows

Large workflows should be split into sub-workflows called via the "Execute Workflow" node. This is the n8n equivalent of function calls.

Benefits:
- Reusable logic
- Easier to debug (test sub-workflows independently)
- Cleaner main workflow graph

## Error Handling

Every workflow should have an Error Trigger workflow that catches failed executions and sends a notification. Set it in workflow settings under "Error Workflow".

## Key Differences: n8n vs Code Agents

| n8n | Code (LangGraph / raw SDK) |
|-----|---------------------------|
| Visual node graph | Written as a state machine |
| No TypeScript types | Full type safety |
| Easy to change | Requires deployment |
| Limited debugging | Full observability |
| Great for prototyping | Better for production |

The concepts are identical — nodes = functions, connections = transitions, Wait node = human-in-the-loop pause.
