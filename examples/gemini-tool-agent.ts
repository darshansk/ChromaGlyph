import { GoogleGenAI, Type } from '@google/genai';
import { AGENT_TOOL_SCHEMAS, executeAgentTool } from '../src/core/index';

/**
 * Example: Exposing ChromaGlyph ASCII animation rendering as native Gemini tools.
 * Requires GEMINI_API_KEY in environment.
 */
async function main() {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  const functionDeclarations = AGENT_TOOL_SCHEMAS.map((tool) => ({
    name: tool.name,
    description: tool.description,
    parameters: {
      type: Type.OBJECT,
      properties: Object.fromEntries(
        Object.entries(tool.parameters.properties).map(([key, schema]) => [
          key,
          {
            type: schema.type === 'number' ? Type.NUMBER : Type.STRING,
            description: schema.description,
            ...(schema.enum ? { enum: schema.enum } : {}),
          },
        ])
      ),
      required: tool.parameters.required,
    },
  }));

  const response = await ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: 'Render a multi-colored 3D torus ASCII indicator in ANSI format for a thinking state.',
    config: {
      tools: [{ functionDeclarations }],
    },
  });

  const call = response.functionCalls?.[0];
  if (call?.name) {
    const result = executeAgentTool(call.name, (call.args ?? {}) as Record<string, unknown>);
    console.log(result.output);
  } else {
    console.log(response.text);
  }
}

main().catch(console.error);
