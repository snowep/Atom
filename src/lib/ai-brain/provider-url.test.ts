import assert from "node:assert/strict";
import test from "node:test";
import { endpointFromProviderBase } from "./provider-url";

test("allows supported HTTPS provider hosts and builds chat completions endpoint", () => {
  assert.equal(endpointFromProviderBase("https://api.openai.com/v1").toString(), "https://api.openai.com/v1/chat/completions");
  assert.equal(endpointFromProviderBase("https://openrouter.ai/api/v1/").toString(), "https://openrouter.ai/api/v1/chat/completions");
});

test("rejects arbitrary hosts, private destinations, IP literals and localhost", () => {
  for (const url of [
    "https://attacker.example",
    "https://127.0.0.1",
    "https://10.0.0.5",
    "https://169.254.169.254/latest/meta-data",
    "http://api.openai.com",
    "http://localhost:11434",
  ]) assert.throws(() => endpointFromProviderBase(url));
});

test("rejects credentials, query strings, fragments and nonstandard ports", () => {
  for (const url of [
    "https://user:pass@api.openai.com",
    "https://api.openai.com?target=internal",
    "https://api.openai.com#fragment",
    "https://api.openai.com:8443",
  ]) assert.throws(() => endpointFromProviderBase(url));
});
