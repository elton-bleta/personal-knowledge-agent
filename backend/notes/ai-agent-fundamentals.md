# AI Agent Fundamentals

## What is an AI Agent?

An AI agent is a system that perceives input, reasons about it, takes actions, observes the result, and repeats. Unlike a one-shot LLM call, agents run in a loop until a goal is met. The key difference is autonomy — the agent decides what to do next, not the programmer.

## The ReAct Pattern

ReAct stands for Reason + Act. It is the backbone of most production agents.

The loop works like this:
1. The LLM receives a question
2. It outputs a Thought — reasoning about what to do
3. It outputs an Action — which tool to call and with what input
4. The system executes the tool and returns an Observation
5. The LLM reads the observation and repeats until it has enough to answer

Example:
- Thought: I need to find the current price of Bitcoin
- Action: web_search("Bitcoin price today")
- Observation: Bitcoin is trading at $67,000
- Thought: I now have the answer
- Final Answer: Bitcoin is currently trading at $67,000

## Tool Use / Function Calling

Tools are functions you expose to the LLM. The LLM decides when and how to call them based on their name and description. You execute the function and return the result.

OpenAI calls this "function calling". Anthropic calls it "tool use". The concept is identical.

The tool definition has three parts:
- name: what the function is called
- description: when the LLM should use it (this is critical — write it carefully)
- parameters: the JSON schema of the inputs

## The Agent Loop in Code

```typescript
while (true) {
  const response = await llm.call({ messages, tools });

  if (response.stopReason === 'end_turn') {
    return response.text; // done
  }

  if (response.stopReason === 'tool_use') {
    const result = await executeTool(response.toolCall);
    messages.push({ role: 'tool', content: result });
    // loop continues
  }
}
```

## Stop Conditions

Every agent loop needs a stop condition. Without one, the agent runs forever. Common stop conditions:
- The LLM returns a final answer (stop_reason = end_turn)
- A maximum number of iterations is reached
- A specific tool is called (e.g. a "done" tool)

## Structured Outputs

Forcing the LLM to return valid JSON matching a schema. Critical for reliability in production. Use Zod on the TypeScript side to validate and type the output. Think of it as TypeScript types for LLM responses.

## Key Terms

- **Context window**: The full conversation history sent to the LLM on each turn
- **System prompt**: Instructions that define the agent's role, behavior, and constraints
- **Grounding**: Giving the LLM factual context so it doesn't hallucinate
- **Hallucination**: When an LLM confidently states something false
- **Temperature**: Controls randomness. Use 0 for agents — you want deterministic behavior
