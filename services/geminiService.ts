import { AgentConfiguration, ChatMessage } from '../types';

export const generateAgentAdvice = async (
  prompt: string,
  history: ChatMessage[],
  currentConfig: AgentConfiguration
): Promise<string> => {
  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt,
        history,
        currentConfig,
      }),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      return err.error || `AI Service returned error ${response.status}`;
    }

    const data = await response.json();
    return data.text || "I was unable to generate an answer.";
  } catch (error: any) {
    console.error("Error calling backend AI service:", error);
    return `Connection error with Sentinel AI service: ${error.message || 'Check backend status'}`;
  }
};
