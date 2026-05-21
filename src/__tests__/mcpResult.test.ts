import { describe, it, expect } from "vitest";
import { okJson, toolError } from "../mcpResult.js";

describe("okJson", () => {
  it("wraps an object as structuredContent directly", () => {
    const result = okJson({ foo: "bar" });
    expect(result.structuredContent).toEqual({ foo: "bar" });
    expect(result.content[0]).toMatchObject({ type: "text", text: expect.stringContaining("foo") });
  });

  it("wraps a primitive in { value } so the cast is safe", () => {
    const result = okJson("hello");
    expect(result.structuredContent).toEqual({ value: "hello" });
  });

  it("wraps null in { value: null }", () => {
    const result = okJson(null);
    expect(result.structuredContent).toEqual({ value: null });
  });

  it("wraps a number in { value }", () => {
    const result = okJson(42);
    expect(result.structuredContent).toEqual({ value: 42 });
  });

  it("serialises data as pretty-printed JSON in the text content", () => {
    const result = okJson({ a: 1 });
    expect(JSON.parse((result.content[0] as { text: string }).text)).toEqual({ a: 1 });
  });
});

describe("toolError", () => {
  it("sets isError to true", () => {
    expect(toolError("oops").isError).toBe(true);
  });

  it("puts the message in the first content item", () => {
    const result = toolError("something went wrong");
    expect(result.content[0]).toMatchObject({ type: "text", text: "something went wrong" });
  });
});
