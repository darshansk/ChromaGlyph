export interface AgentToolDeclaration {
    name: string;
    description: string;
    parameters: {
        type: 'object';
        properties: Record<string, {
            type: string;
            description: string;
            enum?: string[];
        }>;
        required: string[];
    };
}
export declare const AGENT_TOOL_SCHEMAS: AgentToolDeclaration[];
export declare function executeAgentTool(toolName: string, args: Record<string, unknown>): {
    ok: boolean;
    output: string;
    mimeType: string;
};
