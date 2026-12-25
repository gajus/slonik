// Checks the TypeScript code of the README files:
//
// - Examples must compile. Every example is a separate module. The names that it does not declare (e.g. `pool`) refer to
//   the declarations in readme.d.ts.
// - Examples that say "This is not valid" must not compile.
// - Signatures (e.g. of `sql.array`) and types (e.g. `Interceptor`) must match the code that they describe.
// - Results, e.g. `{ sql: 'SELECT $1', values: [1] }`, must match what the preceding example produces.
//
// All packages must be built before running the script.

import { raw } from "../../slonik-sql-tag-raw/dist/index.js";
import { createSqlTag } from "../dist/index.js";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import vm from "node:vm";
import ts from "typescript";
import { z } from "zod";

const packagesDirectory = path.resolve(import.meta.dirname, "../..");
const rootDirectory = path.dirname(packagesDirectory);

const packages = readdirSync(packagesDirectory)
  .map((name) => path.join(packagesDirectory, name))
  .filter((directory) => existsSync(path.join(directory, "src/index.ts")))
  .map((directory) => ({
    directory,
    entry: path.join(directory, "src/index.ts"),
    name: JSON.parse(readFileSync(path.join(directory, "package.json"), "utf8")).name,
  }));

const readmes = [
  {
    directory: path.join(packagesDirectory, "slonik"),
    file: path.join(rootDirectory, "README.md"),
    packageName: "slonik",
  },
  ...packages.map(({ directory, name }) => ({
    directory,
    file: path.join(directory, "README.md"),
    packageName: name,
  })),
];

const extractBlocks = (readme) => {
  const blocks = [];

  let block = null;
  let heading = "";

  for (const [index, line] of readFileSync(readme.file, "utf8").split("\n").entries()) {
    // Examples can be a part of a note.
    const text = line.replace(/^> ?/u, "");

    if (block) {
      if (text.startsWith("```")) {
        blocks.push({ ...block, code: block.lines.join("\n") });
        block = null;
      } else {
        block.lines.push(text);
      }
    } else if (text === "```ts") {
      block = { ...readme, heading, line: index + 1, lines: [] };
    } else if (line.startsWith("#")) {
      heading = line.replaceAll(/^#+ |<\/?code>|`/gu, "");
    }
  }

  return blocks;
};

const getExportedNames = (entry) => {
  return ts
    .createSourceFile(entry, readFileSync(entry, "utf8"), ts.ScriptTarget.ESNext)
    .statements.filter((statement) => ts.isExportDeclaration(statement))
    .flatMap(({ exportClause }) => exportClause?.elements ?? [])
    .map(({ name }) => name.text);
};

const exportedNames = new Map(packages.map(({ entry, name }) => [name, getExportedNames(entry)]));

const isResult = ({ code }) => /^\{\s*sql:/u.test(code);
const isSignature = ({ code }) => /^(?:<[^(]+>)?\(/u.test(code);
const isInvalid = ({ code }) => code.includes("// This is not valid");

/**
 * Adds the code that checks what the block documents. It does not change the line numbers of the block.
 */
const createModule = (block) => {
  // The packages that export what signatures and types describe and refer to.
  const sources = ["@slonik/sql-tag", block.packageName, "slonik"];

  const findSource = (name) => {
    return sources.find((source) => exportedNames.get(source).includes(name));
  };

  const declarations = [
    ...block.code.matchAll(/^(?:declare )?(?<kind>function|type) (?<name>\w+)/gmu),
  ].map(({ groups }) => groups);

  const documentedDeclarations = declarations.filter(({ name }) => findSource(name));

  let prefix = "";
  let suffix = "\nexport {};";

  if (isSignature(block) || documentedDeclarations.length > 0) {
    const names = new Set(sources.flatMap((source) => exportedNames.get(source)));

    for (const name of names) {
      if (!declarations.some((declaration) => declaration.name === name)) {
        suffix += `import type { ${name} } from "${findSource(name)}";`;
      }
    }
  }

  if (isSignature(block)) {
    const { heading } = block;

    const documentedValue = heading.startsWith("sql.")
      ? heading
      : `{} as typeof import("${findSource(heading)}").${heading}`;

    prefix = "type Signature = ";
    suffix += `(${documentedValue}) satisfies Signature;`;
  }

  for (const { kind, name } of documentedDeclarations) {
    const exported = `import("${findSource(name)}").${name}`;

    if (kind === "function") {
      suffix += `({} as typeof ${exported}) satisfies typeof ${name};`;
    } else {
      // The connection URI is documented as the first parameter of `createPool`.
      const type = `Omit<Required<${exported}>, "connectionUri">`;

      suffix += `({} as ${type}) satisfies Required<${name}>;`;
      suffix += `({} as Required<${name}>) satisfies ${type};`;
    }
  }

  return "\n".repeat(block.line) + prefix + block.code + suffix;
};

const blocks = readmes.filter(({ file }) => existsSync(file)).flatMap(extractBlocks);

const modules = new Map(
  blocks
    .filter((block) => !isResult(block))
    .map((block) => [path.join(block.directory, `readme-${block.line}.ts`), block]),
);

const declarationsFile = path.join(import.meta.dirname, "readme.d.ts");

const compilerOptions = {
  // Without the types of the browser, which declare names like `name` and `status`.
  lib: ["lib.es2024.d.ts"],
  module: ts.ModuleKind.NodeNext,
  moduleResolution: ts.ModuleResolutionKind.NodeNext,
  noEmit: true,
  paths: Object.fromEntries(packages.map(({ entry, name }) => [name, [entry]])),
  strict: true,
  target: ts.ScriptTarget.ES2024,
  types: ["node"],
};

const host = ts.createCompilerHost(compilerOptions);
const { fileExists, readFile } = host;

host.fileExists = (file) => modules.has(file) || fileExists(file);
host.readFile = (file) => (modules.has(file) ? createModule(modules.get(file)) : readFile(file));

const program = ts.createProgram([declarationsFile, ...modules.keys()], compilerOptions, host);

const problems = [];

const report = ({ file }, line, message) => {
  problems.push(`${path.relative(rootDirectory, file)}:${line} ${message}`);
};

const getDiagnostics = (name) => {
  const sourceFile = program.getSourceFile(name);

  return (
    [...program.getSyntacticDiagnostics(sourceFile), ...program.getSemanticDiagnostics(sourceFile)]
      .map(({ messageText, start }) => ({
        line: sourceFile.getLineAndCharacterOfPosition(start).line + 1,
        message: ts.flattenDiagnosticMessageText(messageText, "\n"),
      }))
      // The files of the reader's program do not exist.
      .filter(({ message }) => !message.startsWith("Cannot find module './"))
  );
};

for (const { line, message } of getDiagnostics(declarationsFile)) {
  report({ file: declarationsFile }, line, message);
}

for (const [name, block] of modules) {
  const diagnostics = getDiagnostics(name);

  if (!isInvalid(block)) {
    for (const { line, message } of diagnostics) {
      report(block, line, message);
    }
  } else if (diagnostics.length === 0) {
    report(block, block.line, "The example compiles, but it says that it is not valid.");
  }
}

/**
 * Runs an example, and returns the last query (or fragment) that it creates.
 */
const runExample = async ({ code }) => {
  let token;

  const record = (value) => {
    if (typeof value === "function") {
      return (...parameters) => record(value(...parameters));
    }

    if (typeof value.sql === "string") {
      token = value;
    }

    return value;
  };

  const schema = z.object({});
  const sql = createSqlTag({ typeAliases: { foo: schema, id: schema, void: schema } });

  // The values that the README files describe, e.g. "If `name` is `undefined` and `age` is `30`".
  const variables = {
    age: 30,
    connection: { query: async () => {} },
    name: undefined,
    raw,
    sql: new Proxy(sql, { get: (target, property) => record(target[property]) }),
  };

  const { outputText } = ts.transpileModule(code, { compilerOptions: { target: "ES2024" } });

  await vm.runInThisContext(
    `(async ({ ${Object.keys(variables).join(", ")} }) => { ${outputText} })`,
  )(variables);

  return token;
};

const normalizeSql = (sql) => {
  return sql
    .replaceAll("$slonik_", "$")
    .replaceAll(/\s+/gu, " ")
    .replaceAll(/(?<=\() | (?=[),])/gu, "")
    .trim();
};

for (const [index, block] of blocks.entries()) {
  if (!isResult(block)) {
    continue;
  }

  try {
    const documented = vm.runInThisContext(`(${block.code})`);
    const { sql, values } = await runExample(blocks[index - 1]);

    if (
      normalizeSql(sql) !== normalizeSql(documented.sql) ||
      !isDeepStrictEqual([...values], documented.values)
    ) {
      const result = JSON.stringify({ sql: normalizeSql(sql), values });

      report(block, block.line, `The preceding example produces ${result}.`);
    }
  } catch (error) {
    report(block, block.line, `Cannot run the preceding example: ${error.message}`);
  }
}

for (const problem of problems) {
  console.error(problem);
}

console.log(`Checked ${blocks.length} blocks of code, found ${problems.length} problems.`);

process.exitCode = problems.length > 0 ? 1 : 0;
