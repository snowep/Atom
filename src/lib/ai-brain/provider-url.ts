const supportedProviderHosts = new Set([
  "api.openai.com",
  "openrouter.ai",
  "api.anthropic.com",
  "generativelanguage.googleapis.com",
  "api.groq.com",
  "api.together.xyz",
  "api.fireworks.ai",
  "api.deepseek.com",
  "api.mistral.ai",
  "api.perplexity.ai",
  "api.cohere.com",
  "api-inference.huggingface.co",
]);

/**
 * Build an OpenAI-compatible chat-completions endpoint for a known hosted
 * provider. Arbitrary hosts and local/private destinations are deliberately
 * rejected so user input cannot turn this server into an SSRF proxy.
 */
export function endpointFromProviderBase(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("Enter a valid provider URL.");
  }

  if (url.protocol !== "https:") {
    throw new Error("AI Brain connections require HTTPS.");
  }
  if (!supportedProviderHosts.has(url.hostname.toLowerCase()) || url.port) {
    throw new Error("This provider host is not supported. Use a supported hosted AI provider.");
  }
  if (url.username || url.password || url.search || url.hash) {
    throw new Error("The provider URL cannot contain credentials, query parameters or fragments.");
  }

  const path = url.pathname.replace(/\\/+$/, "").replace(/\\/chat\\/completions$/, "");
  url.pathname = path.endsWith("/v1") ? `${path}/chat/completions` : `${path}/v1/chat/completions`;
  return url;
}
