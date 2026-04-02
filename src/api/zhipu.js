const API_URL = 'https://open.bigmodel.cn/api/paas/v4/chat/completions';

const MAX_RETRIES = 3;

function delay(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

export async function streamChat(apiKey, messages, onChunk, onDone) {
  let lastError;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      if (attempt > 0) {
        const waitMs = Math.min(2000 * Math.pow(2, attempt - 1), 10000);
        onChunk?.(`\n\n[第${attempt + 1}次重试，等待${waitMs / 1000}s...]`, '');
        await delay(waitMs);
      }

      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'glm-4-flash',
          messages,
          stream: true,
          temperature: 1.0,
        }),
      });

      if (!response.ok) {
        const errText = await response.text();

        // 429 = rate limit, 500/502/503 = server error -> retry
        if ((response.status === 429 || response.status >= 500) && attempt < MAX_RETRIES) {
          lastError = new Error(`API error ${response.status}: ${errText}`);
          continue;
        }
        throw new Error(`API error ${response.status}: ${errText}`);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let fullText = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed || !trimmed.startsWith('data:')) continue;
          const data = trimmed.slice(5).trim();
          if (data === '[DONE]') {
            onDone?.(fullText);
            return fullText;
          }
          try {
            const json = JSON.parse(data);
            const delta = json.choices?.[0]?.delta?.content || '';
            if (delta) {
              fullText += delta;
              onChunk?.(delta, fullText);
            }
          } catch {
            // skip malformed chunks
          }
        }
      }

      onDone?.(fullText);
      return fullText;
    } catch (err) {
      lastError = err;
      // Network errors -> retry
      if (err.name === 'TypeError' && attempt < MAX_RETRIES) {
        continue;
      }
    }
  }

  throw lastError;
}
