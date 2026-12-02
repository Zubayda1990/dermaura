import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const sourcePath = resolve(process.cwd(), "src/lib/LanguageContext.jsx");
const sourceText = readFileSync(sourcePath, "utf8");
const sourceFile = ts.createSourceFile(
  sourcePath,
  sourceText,
  ts.ScriptTarget.Latest,
  true,
  ts.ScriptKind.JSX
);

function propertyName(property) {
  if (!ts.isPropertyAssignment(property)) return null;
  if (ts.isIdentifier(property.name) || ts.isStringLiteral(property.name)) {
    return property.name.text;
  }
  return null;
}

function findTranslationsInitializer(node) {
  if (
    ts.isVariableDeclaration(node) &&
    ts.isIdentifier(node.name) &&
    node.name.text === "translations"
  ) {
    return node.initializer;
  }

  let result = null;
  ts.forEachChild(node, (child) => {
    if (!result) result = findTranslationsInitializer(child);
  });
  return result;
}

function findDuplicateKeys(objectLiteral) {
  const seen = new Set();
  const duplicates = [];

  for (const property of objectLiteral.properties) {
    const name = propertyName(property);
    if (name === null) continue;

    if (seen.has(name)) duplicates.push(name);
    seen.add(name);
  }

  return duplicates;
}

describe("translation dictionary integrity", () => {
  it("contains no duplicate keys within any locale", () => {
    const initializer = findTranslationsInitializer(sourceFile);

    expect(initializer && ts.isObjectLiteralExpression(initializer)).toBe(true);
    if (!initializer || !ts.isObjectLiteralExpression(initializer)) return;

    for (const localeProperty of initializer.properties) {
      const locale = propertyName(localeProperty);
      if (locale !== "en" && locale !== "ar") continue;

      expect(ts.isPropertyAssignment(localeProperty)).toBe(true);
      if (!ts.isPropertyAssignment(localeProperty)) continue;

      expect(ts.isObjectLiteralExpression(localeProperty.initializer)).toBe(true);
      if (!ts.isObjectLiteralExpression(localeProperty.initializer)) continue;

      expect(findDuplicateKeys(localeProperty.initializer), `Duplicate keys in ${locale} translations`).toEqual([]);
    }
  });
});
