import fetch from 'node-fetch';

/**
 * AI Client abstraction for multiple providers
 * Supports: OpenAI, Anthropic (Claude), xAI (Grok)
 */

const AI_CONFIGS = {
  openai: {
    baseUrl: 'https://api.openai.com/v1/chat/completions',
    headers: (apiKey) => ({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    }),
    buildPayload: (model, messages, maxTokens) => ({
      model: model,
      messages: messages,
      max_tokens: maxTokens,
      temperature: 0.7
    }),
    extractResponse: (data) => data.choices[0].message.content
  },
  
  anthropic: {
    baseUrl: 'https://api.anthropic.com/v1/messages',
    headers: (apiKey) => ({
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01'
    }),
    buildPayload: (model, messages, maxTokens) => {
      // Convert OpenAI format to Anthropic format
      const systemMessage = messages.find(m => m.role === 'system');
      const userMessages = messages.filter(m => m.role !== 'system');
      
      return {
        model: model,
        max_tokens: maxTokens,
        system: systemMessage ? systemMessage.content : undefined,
        messages: userMessages.map(m => ({
          role: m.role === 'assistant' ? 'assistant' : 'user',
          content: m.content
        }))
      };
    },
    extractResponse: (data) => data.content[0].text
  },
  
  groq: {
    baseUrl: 'https://api.groq.com/openai/v1/chat/completions',
    headers: (apiKey) => ({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    }),
    buildPayload: (model, messages, maxTokens) => ({
      model: model,
      messages: messages,
      max_tokens: maxTokens,
      temperature: 0.7
    }),
    extractResponse: (data) => data.choices[0].message.content
  },
  
  xai: {
    baseUrl: 'https://api.x.ai/v1/chat/completions',
    headers: (apiKey) => ({
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    }),
    buildPayload: (model, messages, maxTokens) => ({
      model: model,
      messages: messages,
      max_tokens: maxTokens,
      temperature: 0.7
    }),
    extractResponse: (data) => data.choices[0].message.content
  }
};

/**
 * Ask AI with automatic provider routing
 * @param {string} provider - 'openai', 'anthropic', or 'xai'
 * @param {string} model - Model name
 * @param {Array} messages - Array of message objects with role and content
 * @param {string} apiKey - API key for the provider
 * @param {number} maxTokens - Maximum tokens to generate (default: 200)
 * @returns {Promise<string>} AI response
 */
export async function askAI(provider, model, messages, apiKey, maxTokens = 200) {
  if (!apiKey) {
    throw new Error(`API key not found for provider: ${provider}`);
  }

  const config = AI_CONFIGS[provider.toLowerCase()];
  if (!config) {
    throw new Error(`Unsupported AI provider: ${provider}. Supported: ${Object.keys(AI_CONFIGS).join(', ')}`);
  }

  const payload = config.buildPayload(model, messages, maxTokens);
  const headers = config.headers(apiKey);

  console.log(`[AI] Calling ${provider} (${model})...`);

  try {
    const response = await fetch(config.baseUrl, {
      method: 'POST',
      headers: headers,
      body: JSON.stringify(payload),
      timeout: 30000 // 30 second timeout
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`AI API Error (${response.status}): ${errorText}`);
    }

    const data = await response.json();
    const content = config.extractResponse(data);
    
    console.log(`[AI] Response received (${content.length} chars)`);
    return content;

  } catch (error) {
    console.error(`[AI] Error calling ${provider}:`, error.message);
    throw error;
  }
}

/**
 * Parse JSON response from AI with error handling
 * @param {string} response - Raw AI response
 * @returns {Object|null} Parsed JSON or null if invalid
 */
export function parseAIResponse(response) {
  try {
    // Try to extract JSON from markdown code blocks
    const jsonMatch = response.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/);
    const jsonStr = jsonMatch ? jsonMatch[1] : response;
    
    // Clean up common issues
    const cleaned = jsonStr.trim();
    const parsed = JSON.parse(cleaned);
    
    // Validate structure
    if (!parsed.action) {
      console.warn('[AI] Response missing "action" field');
      return null;
    }
    
    return parsed;
  } catch (error) {
    console.error('[AI] Failed to parse JSON:', error.message);
    console.error('[AI] Raw response:', response.substring(0, 200));
    return null;
  }
}

export default { askAI, parseAIResponse };
