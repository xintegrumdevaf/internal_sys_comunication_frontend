import { describe, expect, it } from "vitest";
import {
  readBooleanParam,
  readDateParam,
  readEnumParam,
  readPositiveIntParam,
  readStringParam,
} from "./search-params";

describe("shared/router/search-params", () => {
  it("normaliza strings no vacíos", () => {
    expect(readStringParam("  juan  ")).toBe("juan");
    expect(readStringParam("   ")).toBeUndefined();
    expect(readStringParam(123)).toBeUndefined();
  });

  it("valida fechas YYYY-MM-DD", () => {
    expect(readDateParam("2026-11-30")).toBe("2026-11-30");
    expect(readDateParam("30/11/2026")).toBeUndefined();
    expect(readDateParam("")).toBeUndefined();
  });

  it("parsea enteros positivos para paginación", () => {
    expect(readPositiveIntParam(2)).toBe(2);
    expect(readPositiveIntParam("15")).toBe(15);
    expect(readPositiveIntParam(0)).toBeUndefined();
    expect(readPositiveIntParam("-3")).toBeUndefined();
    expect(readPositiveIntParam("abc")).toBeUndefined();
  });

  it("valida enums y booleanos", () => {
    expect(readEnumParam("grid", ["list", "grid"] as const)).toBe("grid");
    expect(readEnumParam("other", ["list", "grid"] as const)).toBeUndefined();
    expect(readBooleanParam("true")).toBe(true);
    expect(readBooleanParam(false)).toBe(false);
    expect(readBooleanParam("yes")).toBeUndefined();
  });
});
