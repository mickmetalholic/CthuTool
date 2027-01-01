// src/scripts/generate-subtitles/index.ts
import { execFile } from "node:child_process";
import { createHash as createHash2, randomUUID } from "node:crypto";
import {
  lstat,
  mkdir as mkdir2,
  mkdtemp,
  readFile as readFile2,
  rename as rename2,
  rm,
  stat,
  unlink as unlink2,
  writeFile as writeFile2
} from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { basename, join as join3 } from "node:path";
import { promisify } from "node:util";

// src/domain/chc-config-store.ts
import {
  mkdir,
  readFile,
  rename,
  rmdir,
  unlink,
  writeFile
} from "node:fs/promises";
import { dirname, isAbsolute, join, resolve } from "node:path";

// ../../cthuagent/logseq/local.mjs
var limit = 1024 * 1024;
var string = { type: "string" };
var dry_run = { type: "boolean", default: true };
var edit = { path: string, version: string, dry_run };
function tool(name, description, properties) {
  return {
    name,
    description,
    inputSchema: {
      type: "object",
      properties,
      required: Object.keys(properties).filter((key) => key !== "dry_run" && key !== "cursor"),
      additionalProperties: false
    }
  };
}
var localTools = [
  tool("list_notes", "List Markdown paths in pages and journals.", {}),
  tool("read_note", "Read exact Markdown and version before editing. Missing notes include deletion backup IDs.", { path: string }),
  tool("read_graph_data", "Look up a filename title or Title|UUID. Namespaces use / or ___.", { target_type: { type: "string", enum: ["page", "block"] }, query: string }),
  tool("search_graph", "Search literal text. Follow next_cursor with the same query for more hits. Check unreadable on every page. May download OneDrive files.", {
    method: { type: "string", enum: ["literal"] },
    query: string,
    cursor: string
  }),
  tool("write_note", "Create or replace Markdown. Pass read_note version. Only dry_run=false commits.", { ...edit, markdown: string }),
  tool("delete_note", "Back up and remove one note. Deletion may sync. Only dry_run=false commits.", edit),
  tool("restore_note", "Restore a deleted note only when missing. Use read_note backup_ids. Only dry_run=false commits.", { ...edit, backup_id: string }),
  tool("mutate_graph", "Append markdown_body to a dated journal. Use empty target. Only dry_run=false commits.", {
    ...edit,
    action: { type: "string", enum: ["append_journal"] },
    target: string,
    payload: {
      type: "object",
      required: ["markdown_body"],
      properties: { markdown_body: string },
      additionalProperties: false
    }
  })
];
var learningTool = tool("list_learning_topics", "Read all learning page headers and Outline progress in tech-learning. Reports conflicting statuses, unreadable pages and graph format hints. May download OneDrive files.", {});

// src/domain/chc-config-store.ts
var subtitleDefaults = {
  "anysub.url": "https://transcribe.shadowsnexus.com"
};
var subtitleUrlKeys = Object.keys(subtitleDefaults);
function subtitleOrigin(value) {
  const url = typeof value === "string" ? URL.parse(value.trim()) : null;
  if (!url || url.username || url.password || url.href !== `${url.origin}/` || !(url.protocol === "https:" || url.protocol === "http:" && ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname))) {
    throw new Error("Use an HTTPS origin or loopback HTTP origin without a path, credentials, query or fragment.");
  }
  return url.origin;
}
async function readSubtitleUrl(home, key) {
  const config = await readConfig(chcConfigPath(home));
  const value = subsection(config ?? {}, key.split(".")[0]).url;
  return value === undefined ? undefined : subtitleOrigin(value);
}
function chcConfigPath(home) {
  return join(home, ".cthutool", "config.json");
}
function asRecord(value) {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("Expected a JSON object");
  return value;
}
async function readConfig(path) {
  try {
    return asRecord(JSON.parse(await readFile(path, "utf8")));
  } catch (error) {
    if (error.code === "ENOENT")
      return;
    throw new Error(`Unable to read CHC configuration at ${path}. Check that it is readable and contains a JSON object.`, { cause: error });
  }
}
function subsection(parent, key) {
  return parent[key] === undefined ? {} : asRecord(parent[key]);
}

// src/runtime/output.ts
var processOutput = {
  stdout: process.stdout,
  stderr: process.stderr
};
function writeJsonValue(output, value) {
  output.stdout.write(`${JSON.stringify(value)}
`);
}
function writeHumanStatus(context, output, message = "") {
  if (context.json || context.quiet) {
    return;
  }
  output.stdout.write(`${message}
`);
}

// ../../node_modules/.pnpm/valibot@1.3.1_typescript@6.0.3/node_modules/valibot/dist/index.mjs
var store$4;
function getGlobalConfig(config$1) {
  return {
    lang: config$1?.lang ?? store$4?.lang,
    message: config$1?.message,
    abortEarly: config$1?.abortEarly ?? store$4?.abortEarly,
    abortPipeEarly: config$1?.abortPipeEarly ?? store$4?.abortPipeEarly
  };
}
var store$3;
function getGlobalMessage(lang) {
  return store$3?.get(lang);
}
var store$2;
function getSchemaMessage(lang) {
  return store$2?.get(lang);
}
var store$1;
function getSpecificMessage(reference, lang) {
  return store$1?.get(reference)?.get(lang);
}
function _stringify(input) {
  const type = typeof input;
  if (type === "string")
    return `"${input}"`;
  if (type === "number" || type === "bigint" || type === "boolean")
    return `${input}`;
  if (type === "object" || type === "function")
    return (input && Object.getPrototypeOf(input)?.constructor?.name) ?? "null";
  return type;
}
function _addIssue(context, label, dataset, config$1, other) {
  const input = other && "input" in other ? other.input : dataset.value;
  const expected = other?.expected ?? context.expects ?? null;
  const received = other?.received ?? /* @__PURE__ */ _stringify(input);
  const issue = {
    kind: context.kind,
    type: context.type,
    input,
    expected,
    received,
    message: `Invalid ${label}: ${expected ? `Expected ${expected} but r` : "R"}eceived ${received}`,
    requirement: context.requirement,
    path: other?.path,
    issues: other?.issues,
    lang: config$1.lang,
    abortEarly: config$1.abortEarly,
    abortPipeEarly: config$1.abortPipeEarly
  };
  const isSchema = context.kind === "schema";
  const message$1 = other?.message ?? context.message ?? /* @__PURE__ */ getSpecificMessage(context.reference, issue.lang) ?? (isSchema ? /* @__PURE__ */ getSchemaMessage(issue.lang) : null) ?? config$1.message ?? /* @__PURE__ */ getGlobalMessage(issue.lang);
  if (message$1 !== undefined)
    issue.message = typeof message$1 === "function" ? message$1(issue) : message$1;
  if (isSchema)
    dataset.typed = false;
  if (dataset.issues)
    dataset.issues.push(issue);
  else
    dataset.issues = [issue];
}
function _getStandardProps(context) {
  return {
    version: 1,
    vendor: "valibot",
    validate(value$1) {
      return context["~run"]({ value: value$1 }, /* @__PURE__ */ getGlobalConfig());
    }
  };
}
function _isValidObjectKey(object$1, key) {
  return Object.hasOwn(object$1, key) && key !== "__proto__" && key !== "prototype" && key !== "constructor";
}
function _joinExpects(values$1, separator) {
  const list = [...new Set(values$1)];
  if (list.length > 1)
    return `(${list.join(` ${separator} `)})`;
  return list[0] ?? "never";
}
var ValiError = class extends Error {
  constructor(issues) {
    super(issues[0].message);
    this.name = "ValiError";
    this.issues = issues;
  }
};
function integer(message$1) {
  return {
    kind: "validation",
    type: "integer",
    reference: integer,
    async: false,
    expects: null,
    requirement: Number.isInteger,
    message: message$1,
    "~run"(dataset, config$1) {
      if (dataset.typed && !this.requirement(dataset.value))
        _addIssue(this, "integer", dataset, config$1);
      return dataset;
    }
  };
}
function maxLength(requirement, message$1) {
  return {
    kind: "validation",
    type: "max_length",
    reference: maxLength,
    async: false,
    expects: `<=${requirement}`,
    requirement,
    message: message$1,
    "~run"(dataset, config$1) {
      if (dataset.typed && dataset.value.length > this.requirement)
        _addIssue(this, "length", dataset, config$1, { received: `${dataset.value.length}` });
      return dataset;
    }
  };
}
function maxValue(requirement, message$1) {
  return {
    kind: "validation",
    type: "max_value",
    reference: maxValue,
    async: false,
    expects: `<=${requirement instanceof Date ? requirement.toJSON() : /* @__PURE__ */ _stringify(requirement)}`,
    requirement,
    message: message$1,
    "~run"(dataset, config$1) {
      if (dataset.typed && !(dataset.value <= this.requirement))
        _addIssue(this, "value", dataset, config$1, { received: dataset.value instanceof Date ? dataset.value.toJSON() : /* @__PURE__ */ _stringify(dataset.value) });
      return dataset;
    }
  };
}
function minValue(requirement, message$1) {
  return {
    kind: "validation",
    type: "min_value",
    reference: minValue,
    async: false,
    expects: `>=${requirement instanceof Date ? requirement.toJSON() : /* @__PURE__ */ _stringify(requirement)}`,
    requirement,
    message: message$1,
    "~run"(dataset, config$1) {
      if (dataset.typed && !(dataset.value >= this.requirement))
        _addIssue(this, "value", dataset, config$1, { received: dataset.value instanceof Date ? dataset.value.toJSON() : /* @__PURE__ */ _stringify(dataset.value) });
      return dataset;
    }
  };
}
function nonEmpty(message$1) {
  return {
    kind: "validation",
    type: "non_empty",
    reference: nonEmpty,
    async: false,
    expects: "!0",
    message: message$1,
    "~run"(dataset, config$1) {
      if (dataset.typed && dataset.value.length === 0)
        _addIssue(this, "length", dataset, config$1, { received: "0" });
      return dataset;
    }
  };
}
function regex(requirement, message$1) {
  return {
    kind: "validation",
    type: "regex",
    reference: regex,
    async: false,
    expects: `${requirement}`,
    requirement,
    message: message$1,
    "~run"(dataset, config$1) {
      if (dataset.typed && !this.requirement.test(dataset.value))
        _addIssue(this, "format", dataset, config$1);
      return dataset;
    }
  };
}
function trim() {
  return {
    kind: "transformation",
    type: "trim",
    reference: trim,
    async: false,
    "~run"(dataset) {
      dataset.value = dataset.value.trim();
      return dataset;
    }
  };
}
var _LruCache = class {
  constructor(config$1) {
    this.refCount = 0;
    this.maxSize = config$1?.maxSize ?? 1000;
    this.maxAge = config$1?.maxAge ?? Infinity;
    this.hasMaxAge = isFinite(this.maxAge);
  }
  #stringify(input) {
    const type = typeof input;
    if (type === "string")
      return `"${input}"`;
    if (type === "number" || type === "boolean")
      return `${input}`;
    if (type === "bigint")
      return `${input}n`;
    if (type === "object" || type === "function") {
      if (input) {
        this.refIds ??= /* @__PURE__ */ new WeakMap;
        let id = this.refIds.get(input);
        if (!id) {
          id = ++this.refCount;
          this.refIds.set(input, id);
        }
        return `#${id}`;
      }
      return "null";
    }
    return type;
  }
  key(input, config$1 = {}) {
    return `${this.#stringify(input)}|${this.#stringify(config$1.lang)}|${this.#stringify(config$1.message)}|${this.#stringify(config$1.abortEarly)}|${this.#stringify(config$1.abortPipeEarly)}`;
  }
  get(key) {
    if (!this.store)
      return;
    const entry = this.store.get(key);
    if (!entry)
      return;
    if (this.hasMaxAge && Date.now() - entry[1] > this.maxAge) {
      this.store.delete(key);
      return;
    }
    this.store.delete(key);
    this.store.set(key, entry);
    return entry[0];
  }
  set(key, value$1) {
    this.store ??= /* @__PURE__ */ new Map;
    this.store.delete(key);
    const timestamp = this.hasMaxAge ? Date.now() : 0;
    this.store.set(key, [value$1, timestamp]);
    if (this.store.size > this.maxSize)
      this.store.delete(this.store.keys().next().value);
  }
  clear() {
    this.store?.clear();
  }
};
function getFallback(schema, dataset, config$1) {
  return typeof schema.fallback === "function" ? schema.fallback(dataset, config$1) : schema.fallback;
}
function getDefault(schema, dataset, config$1) {
  return typeof schema.default === "function" ? schema.default(dataset, config$1) : schema.default;
}
function boolean(message$1) {
  return {
    kind: "schema",
    type: "boolean",
    reference: boolean,
    expects: "boolean",
    async: false,
    message: message$1,
    get "~standard"() {
      return /* @__PURE__ */ _getStandardProps(this);
    },
    "~run"(dataset, config$1) {
      if (typeof dataset.value === "boolean")
        dataset.typed = true;
      else
        _addIssue(this, "type", dataset, config$1);
      return dataset;
    }
  };
}
function literal(literal_, message$1) {
  return {
    kind: "schema",
    type: "literal",
    reference: literal,
    expects: /* @__PURE__ */ _stringify(literal_),
    async: false,
    literal: literal_,
    message: message$1,
    get "~standard"() {
      return /* @__PURE__ */ _getStandardProps(this);
    },
    "~run"(dataset, config$1) {
      if (dataset.value === this.literal)
        dataset.typed = true;
      else
        _addIssue(this, "type", dataset, config$1);
      return dataset;
    }
  };
}
function number(message$1) {
  return {
    kind: "schema",
    type: "number",
    reference: number,
    expects: "number",
    async: false,
    message: message$1,
    get "~standard"() {
      return /* @__PURE__ */ _getStandardProps(this);
    },
    "~run"(dataset, config$1) {
      if (typeof dataset.value === "number" && !isNaN(dataset.value))
        dataset.typed = true;
      else
        _addIssue(this, "type", dataset, config$1);
      return dataset;
    }
  };
}
function optional(wrapped, default_) {
  return {
    kind: "schema",
    type: "optional",
    reference: optional,
    expects: `(${wrapped.expects} | undefined)`,
    async: false,
    wrapped,
    default: default_,
    get "~standard"() {
      return /* @__PURE__ */ _getStandardProps(this);
    },
    "~run"(dataset, config$1) {
      if (dataset.value === undefined) {
        if (this.default !== undefined)
          dataset.value = /* @__PURE__ */ getDefault(this, dataset, config$1);
        if (dataset.value === undefined) {
          dataset.typed = true;
          return dataset;
        }
      }
      return this.wrapped["~run"](dataset, config$1);
    }
  };
}
function picklist(options, message$1) {
  return {
    kind: "schema",
    type: "picklist",
    reference: picklist,
    expects: /* @__PURE__ */ _joinExpects(options.map(_stringify), "|"),
    async: false,
    options,
    message: message$1,
    get "~standard"() {
      return /* @__PURE__ */ _getStandardProps(this);
    },
    "~run"(dataset, config$1) {
      if (this.options.includes(dataset.value))
        dataset.typed = true;
      else
        _addIssue(this, "type", dataset, config$1);
      return dataset;
    }
  };
}
function record(key, value$1, message$1) {
  return {
    kind: "schema",
    type: "record",
    reference: record,
    expects: "Object",
    async: false,
    key,
    value: value$1,
    message: message$1,
    get "~standard"() {
      return /* @__PURE__ */ _getStandardProps(this);
    },
    "~run"(dataset, config$1) {
      const input = dataset.value;
      if (input && typeof input === "object") {
        dataset.typed = true;
        dataset.value = {};
        for (const entryKey in input)
          if (/* @__PURE__ */ _isValidObjectKey(input, entryKey)) {
            const entryValue = input[entryKey];
            const keyDataset = this.key["~run"]({ value: entryKey }, config$1);
            if (keyDataset.issues) {
              const pathItem = {
                type: "object",
                origin: "key",
                input,
                key: entryKey,
                value: entryValue
              };
              for (const issue of keyDataset.issues) {
                issue.path = [pathItem];
                dataset.issues?.push(issue);
              }
              if (!dataset.issues)
                dataset.issues = keyDataset.issues;
              if (config$1.abortEarly) {
                dataset.typed = false;
                break;
              }
            }
            const valueDataset = this.value["~run"]({ value: entryValue }, config$1);
            if (valueDataset.issues) {
              const pathItem = {
                type: "object",
                origin: "value",
                input,
                key: entryKey,
                value: entryValue
              };
              for (const issue of valueDataset.issues) {
                if (issue.path)
                  issue.path.unshift(pathItem);
                else
                  issue.path = [pathItem];
                dataset.issues?.push(issue);
              }
              if (!dataset.issues)
                dataset.issues = valueDataset.issues;
              if (config$1.abortEarly) {
                dataset.typed = false;
                break;
              }
            }
            if (!keyDataset.typed || !valueDataset.typed)
              dataset.typed = false;
            if (keyDataset.typed)
              dataset.value[keyDataset.value] = valueDataset.value;
          }
      } else
        _addIssue(this, "type", dataset, config$1);
      return dataset;
    }
  };
}
function strictObject(entries$1, message$1) {
  return {
    kind: "schema",
    type: "strict_object",
    reference: strictObject,
    expects: "Object",
    async: false,
    entries: entries$1,
    message: message$1,
    get "~standard"() {
      return /* @__PURE__ */ _getStandardProps(this);
    },
    "~run"(dataset, config$1) {
      const input = dataset.value;
      if (input && typeof input === "object") {
        dataset.typed = true;
        dataset.value = {};
        for (const key in this.entries) {
          const valueSchema = this.entries[key];
          if (key in input || (valueSchema.type === "exact_optional" || valueSchema.type === "optional" || valueSchema.type === "nullish") && valueSchema.default !== undefined) {
            const value$1 = key in input ? input[key] : /* @__PURE__ */ getDefault(valueSchema);
            const valueDataset = valueSchema["~run"]({ value: value$1 }, config$1);
            if (valueDataset.issues) {
              const pathItem = {
                type: "object",
                origin: "value",
                input,
                key,
                value: value$1
              };
              for (const issue of valueDataset.issues) {
                if (issue.path)
                  issue.path.unshift(pathItem);
                else
                  issue.path = [pathItem];
                dataset.issues?.push(issue);
              }
              if (!dataset.issues)
                dataset.issues = valueDataset.issues;
              if (config$1.abortEarly) {
                dataset.typed = false;
                break;
              }
            }
            if (!valueDataset.typed)
              dataset.typed = false;
            dataset.value[key] = valueDataset.value;
          } else if (valueSchema.fallback !== undefined)
            dataset.value[key] = /* @__PURE__ */ getFallback(valueSchema);
          else if (valueSchema.type !== "exact_optional" && valueSchema.type !== "optional" && valueSchema.type !== "nullish") {
            _addIssue(this, "key", dataset, config$1, {
              input: undefined,
              expected: `"${key}"`,
              path: [{
                type: "object",
                origin: "key",
                input,
                key,
                value: input[key]
              }]
            });
            if (config$1.abortEarly)
              break;
          }
        }
        if (!dataset.issues || !config$1.abortEarly) {
          for (const key in input)
            if (!(key in this.entries)) {
              _addIssue(this, "key", dataset, config$1, {
                input: key,
                expected: "never",
                path: [{
                  type: "object",
                  origin: "key",
                  input,
                  key,
                  value: input[key]
                }]
              });
              break;
            }
        }
      } else
        _addIssue(this, "type", dataset, config$1);
      return dataset;
    }
  };
}
function string2(message$1) {
  return {
    kind: "schema",
    type: "string",
    reference: string2,
    expects: "string",
    async: false,
    message: message$1,
    get "~standard"() {
      return /* @__PURE__ */ _getStandardProps(this);
    },
    "~run"(dataset, config$1) {
      if (typeof dataset.value === "string")
        dataset.typed = true;
      else
        _addIssue(this, "type", dataset, config$1);
      return dataset;
    }
  };
}
function _subIssues(datasets) {
  let issues;
  if (datasets)
    for (const dataset of datasets)
      if (issues)
        issues.push(...dataset.issues);
      else
        issues = dataset.issues;
  return issues;
}
function union(options, message$1) {
  return {
    kind: "schema",
    type: "union",
    reference: union,
    expects: /* @__PURE__ */ _joinExpects(options.map((option) => option.expects), "|"),
    async: false,
    options,
    message: message$1,
    get "~standard"() {
      return /* @__PURE__ */ _getStandardProps(this);
    },
    "~run"(dataset, config$1) {
      let validDataset;
      let typedDatasets;
      let untypedDatasets;
      for (const schema of this.options) {
        const optionDataset = schema["~run"]({ value: dataset.value }, config$1);
        if (optionDataset.typed)
          if (optionDataset.issues)
            if (typedDatasets)
              typedDatasets.push(optionDataset);
            else
              typedDatasets = [optionDataset];
          else {
            validDataset = optionDataset;
            break;
          }
        else if (untypedDatasets)
          untypedDatasets.push(optionDataset);
        else
          untypedDatasets = [optionDataset];
      }
      if (validDataset)
        return validDataset;
      if (typedDatasets) {
        if (typedDatasets.length === 1)
          return typedDatasets[0];
        _addIssue(this, "type", dataset, config$1, { issues: /* @__PURE__ */ _subIssues(typedDatasets) });
        dataset.typed = true;
      } else if (untypedDatasets?.length === 1)
        return untypedDatasets[0];
      else
        _addIssue(this, "type", dataset, config$1, { issues: /* @__PURE__ */ _subIssues(untypedDatasets) });
      return dataset;
    }
  };
}
function parse(schema, input, config$1) {
  const dataset = schema["~run"]({ value: input }, /* @__PURE__ */ getGlobalConfig(config$1));
  if (dataset.issues)
    throw new ValiError(dataset.issues);
  return dataset.value;
}
function pipe(...pipe$1) {
  return {
    ...pipe$1[0],
    pipe: pipe$1,
    get "~standard"() {
      return /* @__PURE__ */ _getStandardProps(this);
    },
    "~run"(dataset, config$1) {
      for (const item of pipe$1)
        if (item.kind !== "metadata") {
          if (dataset.issues && (item.kind === "schema" || item.kind === "transformation")) {
            dataset.typed = false;
            break;
          }
          if (!dataset.issues || !config$1.abortEarly && !config$1.abortPipeEarly)
            dataset = item["~run"](dataset, config$1);
        }
      return dataset;
    }
  };
}
function safeParse(schema, input, config$1) {
  const dataset = schema["~run"]({ value: input }, /* @__PURE__ */ getGlobalConfig(config$1));
  return {
    typed: dataset.typed,
    success: !dataset.issues,
    output: dataset.value,
    issues: dataset.issues
  };
}

// src/scripts/generate-subtitles/ass.ts
var color = pipe(string2(), regex(/^#[0-9A-Fa-f]{6}$/));
var font = pipe(string2(), trim(), nonEmpty(), maxLength(100), regex(/^[^,{}\\\p{Cc}\p{Zl}\p{Zp}]+$/u));
var integer2 = (min, max) => pipe(number(), integer(), minValue(min), maxValue(max));
var schema = strictObject({
  font: optional(font),
  secondaryFont: optional(font),
  size: optional(integer2(20, 100), 56),
  secondarySize: optional(integer2(16, 100)),
  color: optional(color, "#FFFFFF"),
  secondaryColor: optional(color, "#FFE9AB"),
  outline: optional(integer2(0, 8), 3),
  shadow: optional(integer2(0, 8), 1),
  position: optional(picklist(["bottom", "top"]), "bottom"),
  margin: optional(integer2(0, 420), 64),
  gap: optional(integer2(0, 48), 4)
});
function parseStyle(json) {
  try {
    const data = JSON.parse(json.trim());
    if (Array.isArray(data))
      throw new Error;
    return parse(schema, data);
  } catch {
    throw new Error("Invalid --style JSON. Check font names, #RRGGBB colors, position and size limits.");
  }
}
function videoAspect(stream) {
  if (!stream?.width || !stream.height)
    return;
  const [w, h] = (stream.display_aspect_ratio ?? "").split(":").map(Number);
  const ratio = w > 0 && h > 0 ? w / h : stream.width / stream.height;
  return stream.side_data_list?.some((item) => Math.abs(item.rotation ?? 0) % 180 === 90) ? 1 / ratio : ratio;
}
function canvas(aspect, origin) {
  if (!Number.isFinite(aspect) || aspect < 0.2 || aspect > 8)
    throw new Error("Use a display aspect ratio between 1:5 and 8:1.");
  return { width: Math.round(1080 * aspect), height: 1080, origin };
}
var fonts = {
  zh: "Microsoft YaHei",
  ja: "Meiryo",
  ko: "Malgun Gothic"
};
function face(language) {
  return fonts[language.split("-")[0]] ?? "Segoe UI";
}
function assColor(rgb) {
  return `&H00${rgb.slice(5, 7)}${rgb.slice(3, 5)}${rgb.slice(1, 3)}`;
}
function time(cs) {
  const two = (n) => String(n % 60).padStart(2, "0");
  return `${Math.floor(cs / 360000)}:${two(Math.floor(cs / 6000))}:${two(Math.floor(cs / 100))}.${String(cs % 100).padStart(2, "0")}`;
}
function literal2(text) {
  return text.replaceAll("\\", "\\⁠").replaceAll("{", "｛").replaceAll("}", "｝");
}
var wide = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Extended_Pictographic}、。！？，：；（）「」『』]/u;
function measure(text) {
  let width = 0;
  for (const c of text) {
    if (/\p{Mark}|\u200d/u.test(c))
      continue;
    width += wide.test(c) ? 1 : /\s/.test(c) ? 0.3 : /[ilI.,!':;]/.test(c) ? 0.32 : /[A-ZMWmw]/.test(c) ? 0.76 : 0.56;
  }
  return width;
}
var segments = new Map;
function segmenter(language, granularity) {
  const key = language + granularity;
  let segmenter2 = segments.get(key);
  if (!segmenter2) {
    segmenter2 = new Intl.Segmenter(language.split("-")[0], { granularity });
    segments.set(key, segmenter2);
  }
  return segmenter2;
}
function wrap(text, language, limit2) {
  if (measure(text) <= limit2)
    return [text];
  const tokens = Array.from(segmenter(language, "word").segment(text), (s) => s.segment).flatMap((word) => measure(word) <= limit2 ? [word] : Array.from(segmenter(language, "grapheme").segment(word), (s) => s.segment));
  const words = [];
  for (const token of tokens) {
    const previous = words.at(-2);
    if (previous && words.at(-1) === " " && /(?:^|\s)\p{Lu}\p{Ll}+$/u.test(previous) && /^\p{Lu}\p{Ll}/u.test(token) && measure(`${previous} ${token}`) <= limit2) {
      words.splice(-2, 2, `${previous} ${token}`);
    } else
      words.push(token);
  }
  const widths = words.map(measure);
  const rows = [];
  let remaining = widths.reduce((sum, w) => sum + w, 0);
  let start = 0;
  while (start < words.length) {
    if (remaining <= limit2) {
      rows.push(words.slice(start).join("").trim());
      break;
    }
    const ideal = remaining / Math.ceil(remaining / limit2);
    let end = start + 1;
    let score = Infinity;
    let width = 0;
    for (let i = start;i < words.length; i++) {
      width += widths[i];
      if (width > limit2)
        break;
      const left = words[i].trim() || words[i - 1] || "";
      const right = words[i + 1] ?? "";
      if (!right.trim())
        continue;
      let cost = Math.abs(ideal - width);
      if (/[，。、？！,.!?;:；：]$/u.test(left))
        cost -= 2;
      if (/^[，。！？；：、,.:;!?」』）)\]]/u.test(right) || /[「『（([]$/u.test(left))
        cost += limit2;
      if (remaining - width > limit2 && remaining <= limit2 * 2)
        cost += limit2;
      if (cost < score) {
        score = cost;
        end = i + 1;
      }
    }
    const row = words.slice(start, end).join("").trim();
    if (row)
      rows.push(row);
    while (end < words.length && !words[end].trim())
      end++;
    for (let i = start;i < end; i++)
      remaining -= widths[i];
    start = end;
  }
  return rows;
}
function renderAss(cues, offsetSeconds, layout, style, primaryLanguage, secondaryLanguage, translations) {
  const { width, height } = layout;
  const scale = Math.min(1, Math.sqrt(width / 1440));
  const marginX = Math.round(width * 0.06);
  const primary = Math.round(style.size * scale);
  const secondary = Math.round((style.secondarySize ?? style.size * 0.75) * scale);
  const available = width - 2 * marginX - 2 * style.outline;
  const header = [
    "[Script Info]",
    "ScriptType: v4.00+",
    "WrapStyle: 2",
    "ScaledBorderAndShadow: yes",
    `PlayResX: ${width}`,
    `PlayResY: ${height}`,
    "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding"
  ];
  function addStyle(name, font2, size, color2, bold) {
    header.push(`Style: ${[name, font2, size, assColor(color2), assColor(color2), "&H0015100D", "&H80000000", bold ? -1 : 0, 0, 0, 0, 100, 100, 0, 0, 1, style.outline, style.shadow, style.position === "top" ? 8 : 2, marginX, marginX, style.margin, 1].join(",")}`);
  }
  addStyle("Primary", style.font ?? face(primaryLanguage), primary, style.color, true);
  if (secondaryLanguage)
    addStyle("Secondary", style.secondaryFont ?? face(secondaryLanguage), secondary, style.secondaryColor, false);
  header.push("", "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text");
  const review = { fast: [], dense: [], timingAdjusted: [] };
  let last = 0;
  const events = cues.map((cue, i) => {
    const id = i + 1;
    const begin = Math.round(cue.start / 10) + offsetSeconds * 100;
    const finish = Math.round(cue.end / 10) + offsetSeconds * 100;
    const start = Math.max(last, begin);
    const end = Math.max(start + 1, finish);
    last = end;
    if (start !== begin || end !== finish)
      review.timingAdjusted.push(id);
    const original = cue.text.split(`
`);
    if (secondaryLanguage && !translations && original.length !== 2)
      throw new Error(`Bilingual SRT conversion expects two rows per cue, translation first. Check cue ${id}.`);
    let fast = false, dense = false;
    function block(text, lang, size) {
      const rate = measure(text) * 1000 / (cue.end - cue.start);
      if (rate > 10)
        fast = true;
      const rows = text.split(`
`);
      const fit = (pixels) => rows.flatMap((row) => wrap(row, lang, available / pixels));
      let lines = fit(size);
      let prefix = "";
      if (lines.length > 2 && rows.length <= 2) {
        const smaller = Math.round(size * 0.85);
        const compact = fit(smaller);
        if (compact.length <= 2) {
          prefix = `{\\fs${smaller}}`;
          lines = compact;
        }
      }
      if (lines.length > 2)
        dense = true;
      return prefix + lines.map(literal2).join("\\N");
    }
    let body = block(translations?.[i] ?? (secondaryLanguage ? original[0] : cue.text), primaryLanguage, primary);
    if (secondaryLanguage) {
      const gap = style.gap ? `\\N{\\fs${style.gap}\\bord0\\shad0}\\h` : "";
      body += `${gap}\\N{\\rSecondary}${block(translations ? cue.text : original[1], secondaryLanguage, secondary)}`;
    }
    if (fast)
      review.fast.push(id);
    if (dense)
      review.dense.push(id);
    return `Dialogue: 0,${time(start)},${time(end)},Primary,,0,0,0,,${body}`;
  });
  return { body: [...header, ...events, ""].join(`
`), review };
}

// src/scripts/generate-subtitles/subtitles.ts
import { join as join2, parse as parse2, resolve as resolve2 } from "node:path";
var language = pipe(string2(), regex(/^[a-z]{2,3}(?:-[a-zA-Z0-9]{2,8})*$/));
var nonempty = pipe(string2(), trim(), nonEmpty());
var time2 = union([string2(), number()]);
var options = strictObject({
  interactive: optional(literal(false)),
  input: nonempty,
  output: optional(nonempty),
  format: optional(picklist(["srt", "ass", "both"]), "srt"),
  style: optional(nonempty),
  resolution: optional(pipe(nonempty, regex(/^[1-9][0-9]{0,4}x[1-9][0-9]{0,4}$/))),
  source: optional(language, "en"),
  target: optional(language),
  translations: optional(nonempty),
  start: optional(time2, "0"),
  duration: optional(time2),
  bilingual: optional(boolean(), false),
  preview: optional(boolean(), false),
  context: optional(nonempty),
  nba: optional(boolean(), false),
  recheck: optional(boolean(), false),
  workspace: optional(nonempty),
  model: optional(nonempty)
});
function seconds(value) {
  const text = String(value);
  const match = /^(\d+):([0-5]\d):([0-5]\d)$/.exec(text);
  const n = match ? Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]) : Number(text);
  if (!match && !/^\d+$/.test(text) || !Number.isSafeInteger(n * 1e6))
    throw new Error("Use whole seconds or HH:MM:SS for clip times.");
  return n;
}
function parseOptions(args) {
  const parsed = safeParse(options, args);
  if (!parsed.success)
    throw new Error("Invalid subtitle options. Check --input, language tags and flags with chc scripts run generate-subtitles --help.");
  const opt = parsed.output;
  const input = resolve2(opt.input);
  const start = seconds(opt.start);
  const duration = opt.duration === undefined ? undefined : seconds(opt.duration);
  if (duration === 0)
    throw new Error("--duration must be positive.");
  const { dir, name, ext } = parse2(input);
  const srt = ext.toLowerCase() === ".srt";
  if (opt.translations && !srt)
    throw new Error("--translations requires a source SRT as --input.");
  if (srt && (start || duration || opt.recheck || opt.model || opt.workspace))
    throw new Error("Clip and Anysub options apply only to media input.");
  const convert = srt && opt.format !== "srt" && !opt.translations && !opt.context;
  if ((opt.style || opt.resolution) && opt.format === "srt")
    throw new Error("Use --format ass or both with --style or --resolution.");
  const mode = convert ? "convert" : opt.translations ? "import" : opt.context ? "prepare" : "source";
  const translating = Boolean(opt.translations);
  if (!translating && !(convert && opt.bilingual) && (opt.target || opt.bilingual) || mode === "source" && srt)
    throw new Error("Use --translations <file> to import translations or --format ass for SRT conversion. For transcription only, omit --target and --bilingual.");
  const target = translating || convert && opt.bilingual ? opt.target ?? "zh-CN" : undefined;
  if (target?.toLowerCase() === opt.source.toLowerCase())
    throw new Error("Choose a different target language or omit translation.");
  if (opt.nba && (!/^en(?:-|$)/i.test(opt.source) || target && !/^zh(?:-CN|-Hans)?$/i.test(target)))
    throw new Error("--nba supports English audio and optional Simplified Chinese translation.");
  const output = resolve2(opt.output ?? dir);
  const clip = start || duration ? `.clip-${start}-${duration ?? "end"}` : "";
  const stem = srt && name.toLowerCase().endsWith(`.${opt.source.toLowerCase()}`) ? name.slice(0, -opt.source.length - 1) : name;
  const base = join2(output, stem + clip);
  const outputs = [];
  const add = (kind, path) => {
    if (opt.format !== "ass")
      outputs.push({ kind, format: "srt", path: `${path}.srt` });
    if (opt.format !== "srt")
      outputs.push({ kind, format: "ass", path: `${path}.ass` });
  };
  if (convert)
    add("convert", join2(output, name));
  else {
    if (!srt)
      add("source", `${base}.${opt.source}`);
    if (mode === "prepare")
      add("corrected", `${base}.corrected.${opt.source}`);
    if (target)
      add("target", `${base}.${target}`);
    if (opt.bilingual)
      add("bilingual", `${base}.${target}-${opt.source}`);
  }
  const files = outputs.map((entry) => entry.path);
  return {
    ...opt,
    input,
    output,
    start,
    duration,
    target,
    files,
    outputs,
    base,
    srt,
    mode
  };
}
function validateCues(cues, duration) {
  if (!Array.isArray(cues) || !cues.length)
    throw new Error("No subtitle cues found.");
  let last = 0;
  return cues.map(({ startUs, endUs, text }) => {
    const start = Math.round(startUs / 1000);
    let end = Math.round(endUs / 1000);
    if (duration)
      end = Math.min(end, duration * 1000);
    if (!Number.isSafeInteger(startUs) || !Number.isSafeInteger(endUs) || startUs < 0 || start < last || end <= start || typeof text !== "string" || !text.trim())
      throw new Error("Invalid, overlapping or empty subtitle cues. Check the Anysub track.");
    last = end;
    return { start, end, text: text.replace(/\s+/g, " ").trim() };
  });
}
function stamp(ms) {
  const time3 = [
    Math.floor(ms / 3600000),
    Math.floor(ms / 60000) % 60,
    Math.floor(ms / 1000) % 60
  ];
  return time3.map((n) => String(n).padStart(2, "0")).join(":") + "," + String(ms % 1000).padStart(3, "0");
}
function renderSrt(cues, offsetSeconds, translations, bilingual = false) {
  const offset = offsetSeconds * 1000;
  return cues.map(({ start, end, text }, i) => {
    const body = translations ? translations[i] + (bilingual ? `
${text}` : "") : text;
    return `${i + 1}
${stamp(start + offset)} --> ${stamp(end + offset)}
${body}

`;
  }).join("");
}
function translatedLines(content, count) {
  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new Error("Invalid translation JSON.");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) || Object.keys(parsed).length !== count)
    throw new Error("Unexpected translation count.");
  return Array.from({ length: count }, (_, i) => {
    const line = parsed[String(i + 1)];
    if (typeof line !== "string" || !line.trim() || /<\/?think>/i.test(line))
      throw new Error("Missing or invalid translation line.");
    return line.replace(/\s+/g, " ").trim();
  });
}
function parseStamp(value) {
  const parts = /^(\d{2,}):([0-5]\d):([0-5]\d),(\d{3})$/.exec(value);
  if (!parts)
    throw new Error("Expected SRT time HH:MM:SS,mmm.");
  const [, h, m, s, ms] = parts.map(Number);
  return ((h * 3600 + m * 60 + s) * 1000 + ms) * 1000;
}
function parseSrt(content, preserveRows = false) {
  const blocks = content.trim().replace(/\r\n?/g, `
`).split(/\n[ \t]*\n+/);
  const cues = validateCues(blocks.map((block, i) => {
    const [id, times, ...text] = block.split(`
`);
    const pair = times?.trim().split(/\s+-->\s+/);
    if (id?.trim() !== String(i + 1) || pair?.length !== 2)
      throw new Error(`Invalid SRT cue ${i + 1}. Use sequential IDs starting at 1.`);
    return {
      startUs: parseStamp(pair[0]),
      endUs: parseStamp(pair[1]),
      text: text.join(" ")
    };
  }));
  if (preserveRows)
    for (const [i, block] of blocks.entries())
      cues[i].text = block.split(`
`).slice(2).map((row) => row.trim()).join(`
`);
  return cues;
}

// src/scripts/generate-subtitles/cleanup.ts
function findRepeats(track, offsetMs) {
  const keys = track.map((c) => c.text.toLowerCase().replace(/[\s\p{P}]+/gu, ""));
  const repeats = [];
  const kept = [];
  for (let i = 0;i < track.length; ) {
    let next = i + 1;
    for (let period = 1;period <= 6 && i + 3 * period <= track.length; period++) {
      let j = i + 1;
      while (j < track.length && track[j].startUs - track[j - 1].endUs <= 3000000 && keys[j] && keys[j] === keys[i + (j - i) % period])
        j++;
      const cycles = Math.floor((j - i) / period);
      if (cycles < 3)
        continue;
      const block = track.slice(i, i + period);
      const short = keys.slice(i, i + period).join("").length < 12;
      if (short && cycles < 5 && !track.slice(i, j).some((c) => c.endUs <= c.startUs))
        continue;
      next = i + cycles * period;
      repeats.push({
        startMs: offsetMs + Math.round(track[i].startUs / 1000),
        endMs: offsetMs + Math.round(Math.min(track[next - 1].endUs, track[next]?.startUs ?? Infinity) / 1000),
        period,
        cycles,
        removed: (cycles - 1) * period
      });
      kept.push(...block);
      break;
    }
    if (next === i + 1)
      kept.push(track[i]);
    i = next;
  }
  return { kept, repeats };
}
function cleanTrack(raw, duration, offsetSeconds = 0) {
  const limit2 = duration === undefined ? Number.MAX_SAFE_INTEGER : duration * 1e6;
  const track = [];
  let clipped = 0, dropped = 0, repaired = 0, nonPositive = 0;
  for (const { startUs, endUs, text } of raw) {
    if (!Number.isSafeInteger(startUs) || !Number.isSafeInteger(endUs) || typeof text !== "string" || !text.trim())
      throw new Error("Malformed Anysub cue.");
    const start = Math.max(0, Math.round(startUs / 1000) * 1000);
    const end = Math.min(limit2, Math.round(endUs / 1000) * 1000);
    if (end <= start)
      nonPositive++;
    if (start >= limit2 || endUs < 0) {
      dropped++;
      continue;
    }
    if (startUs < 0 || endUs > limit2)
      clipped++;
    track.push({ startUs: start, endUs: end, text: text.trim() });
  }
  track.sort((a, b) => a.startUs - b.startUs);
  const { kept, repeats } = findRepeats(track, offsetSeconds * 1000);
  const unique = [];
  for (const cue of kept) {
    const previous = unique.at(-1);
    if (previous?.startUs !== cue.startUs)
      unique.push(cue);
    else {
      if (previous.endUs <= previous.startUs && cue.endUs > cue.startUs)
        unique[unique.length - 1] = cue;
      dropped++;
    }
  }
  const fixed = unique.map((cue, i) => {
    const next = unique[i + 1]?.startUs ?? limit2;
    const proposed = cue.endUs > cue.startUs ? cue.endUs : cue.startUs + 1e6;
    const endUs = Math.min(proposed, next);
    if (endUs !== cue.endUs)
      repaired++;
    return { ...cue, endUs };
  });
  const cues = validateCues(fixed, duration);
  return {
    cues,
    quality: {
      input: raw.length,
      nonPositive,
      clipped,
      repaired,
      dropped,
      repeats
    }
  };
}
async function recheckLoops(cleaned, offsetSeconds, retry) {
  let attempts = 0;
  for (const loop of cleaned.quality.repeats) {
    const length = loop.endMs - loop.startMs;
    if (length < 1e4 || length > 120000 || attempts >= 5)
      continue;
    attempts++;
    const start = Math.floor(loop.startMs / 1000);
    const duration = Math.ceil(loop.endMs / 1000) - start;
    const { projectId, raw } = await retry(start, duration);
    loop.retry = { projectId, accepted: false };
    if (!raw.some((c) => c.startUs < duration * 1e6 && c.endUs >= 0))
      continue;
    const candidate = cleanTrack(raw, duration);
    if (candidate.quality.repeats.length)
      continue;
    const from = loop.startMs - offsetSeconds * 1000;
    const to = loop.endMs - offsetSeconds * 1000;
    const delta = (start - offsetSeconds) * 1000;
    const replacement = candidate.cues.map((c) => ({
      start: Math.max(from, c.start + delta),
      end: Math.min(to, c.end + delta),
      text: c.text
    })).filter((c) => c.start < c.end);
    const unique = new Set(replacement.map((c) => c.text.toLowerCase().replace(/[\s\p{P}]+/gu, "")));
    if (unique.size <= loop.period)
      continue;
    const first = replacement[0];
    if (first.start === from && first.end - first.start > 12000 && first.text.length < 50)
      first.start = first.end - 4000;
    const before = cleaned.cues.filter((c) => c.start < from);
    const after = cleaned.cues.filter((c) => c.start >= to);
    if ((before.at(-1)?.end ?? 0) > replacement[0].start)
      continue;
    cleaned.cues = [...before, ...replacement, ...after];
    loop.retry.accepted = true;
  }
}

// src/scripts/generate-subtitles/context.ts
var field = (max) => pipe(string2(), trim(), nonEmpty(), maxLength(max), regex(/^[^\r\n\0]+$/));
var mapping = record(field(160), field(256));
var schema2 = strictObject({
  domain: optional(field(80)),
  description: optional(field(600)),
  style: optional(field(400)),
  glossary: optional(mapping, {}),
  corrections: optional(mapping, {})
});
function parseContext(content) {
  if (content.length > 65536)
    throw new Error("--context exceeds 65536 characters.");
  try {
    const data = JSON.parse(content.trim());
    const parsed = parse(schema2, data);
    if (!Object.keys(data).length)
      throw new Error;
    return parsed;
  } catch {}
  throw new Error("Invalid --context JSON. Use domain, description, style, glossary and corrections.");
}
function literal3(key) {
  const word = "[\\p{Script=Latin}\\p{N}_]";
  const start = /^[\p{Script=Latin}\p{N}_]/u.test(key) ? `(?<!${word})` : "";
  const end = /[\p{Script=Latin}\p{N}_]$/u.test(key) ? `(?!${word})` : "";
  return start + key.replace(/[.*+?^$()|[\]\\{}]/g, "\\$&") + end;
}
function correctSource(cues, context) {
  const keys = Object.keys(context.corrections).sort((a, b) => b.length - a.length);
  const changed = [];
  if (!keys.length)
    return { cues, changed };
  const pattern = new RegExp(keys.map(literal3).join("|"), "gu");
  const corrected = cues.map((cue, i) => {
    const text = cue.text.replace(pattern, (key) => context.corrections[key]);
    if (text !== cue.text)
      changed.push(i + 1);
    return { ...cue, text };
  });
  return { cues: corrected, changed };
}
function glossaryEntries(context) {
  return Object.entries(context.glossary).map(([key, target]) => ({
    key,
    target,
    pattern: new RegExp(literal3(key), "iu")
  }));
}
function reviewTranslation(cues, translations, context) {
  const terms = glossaryEntries(context);
  const missingNumbers = [];
  const repeated = [];
  const terminology = [];
  const longLines = [];
  for (const [i, { text }] of cues.entries()) {
    const draft = translations[i];
    const digits = draft.match(/\d+/g) ?? [];
    if (text.match(/\d+/g)?.some((n) => !digits.includes(n)))
      missingNumbers.push(i + 1);
    if (i && draft === translations[i - 1] && text !== cues[i - 1].text)
      repeated.push(i + 1);
    if (terms.some(({ pattern, target }) => pattern.test(text) && !draft.includes(target)))
      terminology.push(i + 1);
    if (Array.from(draft).length > (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(draft) ? 22 : 84))
      longLines.push(i + 1);
  }
  return { missingNumbers, repeated, terminology, longLines };
}

// src/scripts/generate-subtitles/phrases.ts
function sentences(cues) {
  const groups = [];
  for (const cue of cues) {
    const group = groups.at(-1);
    const prev = group?.at(-1);
    const stop = prev && /[.!?]["”']?$/.test(prev.text) && !/(?:\b[A-Z]\.|\b(?:Mr|Dr|Ms|Mrs|St)\.)$/.test(prev.text);
    if (!group || !prev || stop || cue.start - prev.end > 500 || cue.end - group[0].start > 20000 || group.length >= 16)
      groups.push([cue]);
    else
      group.push(cue);
  }
  return groups;
}
function timedWords(cue) {
  const words = cue.text.split(" ");
  let pos = 0;
  const time3 = (index) => cue.start + Math.round((cue.end - cue.start) * index / cue.text.length);
  return words.map((text, i) => {
    const start = time3(pos);
    pos += text.length + (i === words.length - 1 ? 0 : 1);
    return { text, start, end: time3(pos) };
  });
}
function breakCost(left, right) {
  if (/[,;:!?]$/.test(left))
    return -7;
  if (/^(try|one|figures|going|double-team|triple-team|similar|attempt|times|even|not|be)$/i.test(left))
    return 8;
  if (/^(yesterday|today|tonight)$/i.test(left))
    return -4;
  if (/^(from|at|in|to|for|during|against|versus|with|or)$/i.test(right))
    return 0;
  if (/^(and|but|while|because|so|when|who|which|if|since|how|keeping|harassing)$/i.test(right))
    return -4;
  if (/^(a|an|the|at|of|from|for|to|by|with|in|on|as|than|or|and|but|up|against|versus|when|because|their|his|your|our|it's|will|would|he|she|they|we|is|has|that|how|can|only)$/i.test(left))
    return 16;
  if (/[A-Z]/.test(left[0]) && /^["“]?[A-Z]/.test(right))
    return 24;
  return 2;
}
function phraseLines(group, corrected) {
  const words = group.flatMap(timedWords);
  const parts = corrected.split(" ");
  if (parts.length !== words.length)
    throw new Error("NBA spelling changes must preserve word count.");
  const n = words.length;
  const end = words[n - 1].end;
  if (corrected.length <= 76 && end - words[0].start <= 5500)
    return [{ start: words[0].start, end, text: corrected }];
  const cost = Array(n + 1).fill(Infinity);
  const next = Array(n);
  cost[n] = 0;
  for (let i = n - 1;i >= 0; i--) {
    let length = 0;
    for (let j = i + 1;j <= n; j++) {
      length += parts[j - 1].length + (j > i + 1 ? 1 : 0);
      if (length > 88 && j > i + 1)
        break;
      const duration = (words[j - 1].end - words[i].start) / 1000;
      if (duration <= 0 || !Number.isFinite(cost[j]))
        continue;
      const score = cost[j] + 12 + Math.max(0, length - 56) ** 2 / 30 + Math.max(0, duration - 5.3) ** 2 * 4 + Math.max(0, 1.35 - duration) ** 2 * 16 + Math.max(0, 23 - length) * 0.65 + (j === n ? 0 : breakCost(parts[j - 1], parts[j]));
      if (score < cost[i]) {
        cost[i] = score;
        next[i] = j;
      }
    }
  }
  const result = [];
  if (!Number.isFinite(cost[0]))
    return [
      {
        start: group[0].start,
        end: group.at(-1)?.end ?? group[0].end,
        text: corrected
      }
    ];
  for (let i = 0;i < n; i = next[i]) {
    const j = next[i];
    result.push({
      start: words[i].start,
      end: words[j - 1].end,
      text: parts.slice(i, j).join(" ")
    });
  }
  return result;
}

// src/scripts/generate-subtitles/nba.ts
var spellings = [
  [/\bMike Fertetto\b/gi, "Mike Fratello"],
  [/\bVlade Divas\b/gi, "Vlade Divac"],
  [/\bIrvin ["“]?Magic["”]? Johnson\b/gi, 'Earvin "Magic" Johnson'],
  [/\bScotty (?:Pippen|Biffman)\b/gi, "Scottie Pippen"],
  [/\bHorace (?:Gritts|Grinch)\b/gi, "Horace Grant"],
  [/\bJohn Paxton\b/gi, "John Paxson"]
];
function nbaLines(cues, loopStarts = new Set, useLegacyNames = true) {
  const kept = cues.filter((c) => c.end - c.start >= 300 || !loopStarts.has(c.start));
  const result = [];
  const units = [];
  const corrections = {};
  for (const group of sentences(kept.length ? kept : cues)) {
    let text = group.map((c) => c.text).join(" ").replace(/\b(?:Head|And) (forward|guard) (?=from\b)/gi, "At $1 ").replace(/\bhead (?:guard|coach), (?=\d'\d)/gi, "at guard, ").replace(/^Cut (?=\d'\d)/i, "A ");
    for (const [pattern, name] of useLegacyNames ? spellings : []) {
      text = text.replace(pattern, () => {
        corrections[name] = (corrections[name] ?? 0) + 1;
        return name;
      });
    }
    const phrases = phraseLines(group, text);
    result.push(...phrases);
    units.push(phrases.map((p) => p.text.replaceAll("|", "/")).join(" | "));
  }
  return { cues: result, corrections, units };
}

// src/scripts/generate-subtitles/services.ts
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { open } from "node:fs/promises";
import { setTimeout as wait } from "node:timers/promises";
async function request(service, url, init) {
  let response;
  try {
    response = await fetch(url, {
      ...init,
      redirect: "error",
      signal: AbortSignal.timeout(300000)
    });
  } catch {
    throw new Error(`${service} request failed. Check the connection, TLS and timeout.`);
  }
  if (!response.ok) {
    const hint = service === "Anysub" && [401, 403].includes(response.status) ? " Check ANYSUB_TOKEN and its read/write scope." : "";
    throw new Error(`${service} returned HTTP ${response.status}.${hint}`);
  }
  return response;
}
async function json(response) {
  try {
    return await response.json();
  } catch {
    throw new Error("Invalid JSON response from subtitle service.");
  }
}
function safeId(id) {
  if (typeof id !== "string" || !/^[a-z0-9_-]+$/i.test(id))
    throw new Error("Invalid Anysub resource ID.");
  return id;
}

class Anysub {
  origin;
  token;
  constructor(origin, token) {
    this.origin = origin;
    this.token = token;
  }
  call(path, init = {}) {
    const headers = new Headers(init.headers);
    headers.set("Authorization", `Bearer ${this.token}`);
    return request("Anysub", this.origin + path, { ...init, headers });
  }
  async select(opt) {
    const { workspaces } = await json(await this.call("/api/v1/me"));
    const workspace = opt.workspace ? workspaces.find((w) => w.id === opt.workspace) : workspaces.length === 1 ? workspaces[0] : undefined;
    if (!workspace)
      throw new Error("Specify one accessible --workspace ID from Anysub /api/v1/me.");
    const { models } = await json(await this.call("/api/v1/models"));
    const matches = models.filter((m) => opt.model ? m.id === opt.model : m.name === "whisper-large-turbo" && m.provider === "NZOTH Whisper");
    if (matches.length !== 1)
      throw new Error("Select a unique Anysub --model ID from /api/v1/models. Expected NZOTH Whisper / whisper-large-turbo.");
    return { workspace: safeId(workspace.id), model: matches[0].id };
  }
  async upload(file, workspace, projectName, state, save) {
    const hash = createHash("sha256");
    for await (const data of createReadStream(file))
      hash.update(data);
    const audioHash = hash.digest("hex");
    if (state.upload && state.audioHash !== audioHash)
      throw new Error("The extracted audio changed. Check the incomplete Anysub upload before proceeding.");
    const audio = await open(file, "r");
    try {
      const { size } = await audio.stat();
      const tus = { "Tus-Resumable": "1.0.0" };
      let offset = 0;
      if (!state.upload) {
        const metadata = {
          workspaceId: workspace,
          projectName,
          filename: "audio.mp3",
          filetype: "audio/mpeg"
        };
        const res = await this.call("/api/uploads", {
          method: "POST",
          headers: {
            ...tus,
            "Upload-Length": String(size),
            "Upload-Metadata": Object.entries(metadata).map(([k, v]) => `${k} ${Buffer.from(v).toString("base64")}`).join(",")
          }
        });
        const location = new URL(res.headers.get("location") ?? "", this.origin);
        if (location.origin !== this.origin || !/^\/api\/uploads\/[\w-]+$/.test(location.pathname))
          throw new Error("Invalid Anysub upload location.");
        state.upload = location.pathname;
        state.audioHash = audioHash;
        await save();
      } else {
        if (!/^\/api\/uploads\/[\w-]+$/.test(state.upload))
          throw new Error("Invalid saved upload path.");
        const info = await this.call(state.upload, {
          method: "HEAD",
          headers: tus
        });
        offset = Number(info.headers.get("Upload-Offset") ?? "invalid");
        if (!Number.isSafeInteger(offset) || offset < 0 || offset >= size || Number(info.headers.get("Upload-Length")) !== size)
          throw new Error("Invalid upload checkpoint. Inspect the Anysub project before retrying.");
      }
      const uploadPath = state.upload;
      while (offset < size) {
        const chunk = Buffer.alloc(Math.min(16 * 1024 * 1024, size - offset));
        const { bytesRead } = await audio.read(chunk, 0, chunk.length, offset);
        if (!bytesRead)
          throw new Error("Unexpected end of audio.");
        const res = await this.call(uploadPath, {
          method: "PATCH",
          headers: {
            ...tus,
            "Upload-Offset": String(offset),
            "Content-Type": "application/offset+octet-stream"
          },
          body: chunk.subarray(0, bytesRead)
        });
        offset += bytesRead;
        if (Number(res.headers.get("Upload-Offset")) !== offset)
          throw new Error("Unexpected Anysub upload offset.");
        if (offset === size) {
          state.project = safeId(res.headers.get("Upload-Project") ?? "");
          delete state.upload;
          delete state.audioHash;
          await save();
        }
      }
    } finally {
      await audio.close();
    }
  }
  async transcribe(model, language2, state, save) {
    const path = `/api/v1/projects/${safeId(state.project ?? "")}`;
    const deadline = Date.now() + 6 * 3600000;
    if (!state.run) {
      for (;; ) {
        const { media } = await json(await this.call(path));
        if (media.preparation === "completed")
          break;
        if (media.preparation === "failed" || Date.now() >= deadline)
          throw new Error("Anysub media preparation failed or timed out.");
        await wait(2000);
      }
      const run = await json(await this.call(`${path}/transcriptions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model, language: language2 })
      }));
      state.run = safeId(run.id);
      await save();
    }
    while (Date.now() < deadline) {
      const run = await json(await this.call(`${path}/transcriptions/${safeId(state.run)}`));
      if (run.status === "completed") {
        const track = await json(await this.call(`${path}/tracks/${safeId(run.trackId)}`));
        if (track.cueCount !== track.cues.length)
          throw new Error("Incomplete Anysub track.");
        return track.cues;
      }
      if (!["running", "queued"].includes(run.status)) {
        if (["failed", "cancelled"].includes(run.status)) {
          delete state.run;
          await save();
        }
        throw new Error("Anysub transcription stopped. Check the project before retrying.");
      }
      await wait(4000);
    }
    throw new Error("Anysub timed out. Repeat the command to resume.");
  }
}

// src/scripts/generate-subtitles/index.ts
var digest = (value) => createHash2("sha256").update(JSON.stringify(value)).digest("hex");
async function exists(path) {
  try {
    await lstat(path);
    return true;
  } catch (error) {
    if (error.code === "ENOENT")
      return false;
    throw error;
  }
}
async function displayCanvas(opt) {
  if (opt.resolution) {
    const [w, h] = opt.resolution.split("x").map(Number);
    return canvas(w / h, "override");
  }
  if (!opt.srt) {
    try {
      const env = { ...process.env };
      delete env.ANYSUB_TOKEN;
      delete env.NOTION_TOKEN;
      const { stdout } = await promisify(execFile)("ffprobe", [
        "-v",
        "error",
        "-protocol_whitelist",
        "file",
        "-select_streams",
        "v:0",
        "-show_entries",
        "stream=width,height,display_aspect_ratio:stream_side_data=rotation",
        "-of",
        "json",
        opt.input
      ], { env, windowsHide: true, timeout: 15000 });
      const ratio = videoAspect(JSON.parse(stdout).streams?.[0]);
      if (ratio)
        return canvas(ratio, "video");
    } catch {}
  }
  return canvas(16 / 9, "default");
}
async function extract(opt, path) {
  const env = { ...process.env };
  delete env.ANYSUB_TOKEN;
  delete env.NOTION_TOKEN;
  const args = [
    "-nostdin",
    "-v",
    "error",
    "-protocol_whitelist",
    "file",
    "-ss",
    String(opt.start),
    "-i",
    opt.input
  ];
  if (opt.duration)
    args.push("-t", String(opt.duration));
  args.push("-map", "0:a:0", "-vn", "-map_metadata", "-1", "-ac", "1", "-ar", "16000", "-c:a", "libmp3lame", "-b:a", "64k", path);
  try {
    await promisify(execFile)("ffmpeg", args, {
      env,
      windowsHide: true,
      timeout: 3600000
    });
  } catch {
    throw new Error("Audio extraction failed. Check FFmpeg with libmp3lame, the first audio track and clip times.");
  }
  if ((await stat(path)).size < 512)
    throw new Error("No audio in the requested range.");
}
async function saveNew(path, body) {
  try {
    await writeFile2(path, body, { flag: "wx" });
    return true;
  } catch (error) {
    if (error.code === "EEXIST")
      return false;
    throw error;
  }
}
async function openCheckpoint(home, key) {
  const directory = join3(home, ".cthutool", "subtitles");
  await mkdir2(directory, { recursive: true, mode: 448 });
  const checkpoint = join3(directory, `${key}.json`);
  const state = await exists(checkpoint) ? JSON.parse(await readFile2(checkpoint, "utf8")) : {};
  const save = async () => {
    const temp = `${checkpoint}.${randomUUID()}`;
    try {
      await writeFile2(temp, JSON.stringify(state), { flag: "wx", mode: 384 });
      await rename2(temp, checkpoint);
    } finally {
      await rm(temp, { force: true });
    }
  };
  return {
    state,
    save,
    finish: async () => {
      if (await exists(checkpoint))
        await unlink2(checkpoint);
    }
  };
}
async function mediaTrack(opt, client, workspace, model, state, save, log) {
  const transcribe = async (range, progress, name2) => {
    if (!progress.project) {
      log("Extracting the first audio track with FFmpeg…");
      const temp = await mkdtemp(join3(tmpdir(), "chc-subtitles-"));
      try {
        const audio = join3(temp, "audio.mp3");
        await extract(range, audio);
        log("Uploading audio to Anysub…");
        await client.upload(audio, workspace, Array.from(name2).slice(-90).join(""), progress, save);
      } finally {
        await rm(temp, { recursive: true, force: true });
      }
    }
    log(`Waiting for Anysub project ${progress.project}…`);
    return client.transcribe(model, opt.source, progress, save);
  };
  const name = basename(opt.base);
  const cleaned = cleanTrack(await transcribe(opt, state, name), opt.duration, opt.start);
  if (opt.recheck) {
    await recheckLoops(cleaned, opt.start, async (start, duration) => {
      state.retries ??= {};
      const id = `${start}-${duration}`;
      state.retries[id] ??= {};
      const progress = state.retries[id];
      const raw = await transcribe({ ...opt, start, duration }, progress, `${name}.recheck-${start}-${duration}`);
      if (!progress.project)
        throw new Error("Missing Anysub recheck project.");
      return { raw, projectId: progress.project };
    });
  }
  const prepared = opt.nba ? nbaLines(cleaned.cues, new Set(cleaned.quality.repeats.filter((r) => r.period === 1).map((r) => r.startMs - opt.start * 1000)), !opt.context) : {
    cues: cleaned.cues,
    corrections: {},
    units: cleaned.cues.map((c) => c.text)
  };
  const cues = validateCues(prepared.cues.map(({ start, end, text }) => ({
    startUs: start * 1000,
    endUs: end * 1000,
    text
  })), opt.duration);
  const { corrections } = prepared;
  const quality = {
    ...cleaned.quality,
    corrections,
    sentenceCount: prepared.units.length
  };
  for (const repeat of quality.repeats)
    log(`Review ${repeat.startMs / 1000}–${repeat.endMs / 1000}s: removed ${repeat.removed} repeated cues. ${repeat.retry?.accepted ? "Replaced with a new transcription." : "Check for missing speech."}`);
  if (quality.repaired || quality.dropped || quality.clipped)
    log(`Timing: ${quality.repaired} repaired, ${quality.clipped} clipped, ${quality.dropped} dropped.`);
  return { cues, units: prepared.units, quality };
}
async function generate(opt, log) {
  const info = await stat(opt.input);
  if (!info.isFile())
    throw new Error("--input must be a single media or SRT file.");
  const home = homedir();
  const anysub = opt.srt ? undefined : await readSubtitleUrl(home, "anysub.url") ?? subtitleDefaults["anysub.url"];
  const context = opt.context ? parseContext(await readFile2(opt.context, "utf8")) : undefined;
  const skipped = [];
  for (const file of opt.files)
    if (await exists(file))
      skipped.push(file);
  const token = opt.srt ? undefined : process.env.ANYSUB_TOKEN?.trim();
  const raw = opt.srt ? await readFile2(opt.input, "utf8") : undefined;
  const source = raw !== undefined ? parseSrt(raw, opt.mode === "convert") : undefined;
  const style = opt.format === "srt" ? undefined : parseStyle(opt.style ? await readFile2(opt.style, "utf8") : "{}");
  const layout = style ? await displayCanvas(opt) : undefined;
  const layoutReview = {};
  const imported = source && opt.translations ? translatedLines((await readFile2(opt.translations, "utf8")).trim(), source.length) : undefined;
  const prepared = context && source ? correctSource(source, context) : undefined;
  function styled(kind, trackCues, lines) {
    if (!style || !layout)
      throw new Error("Missing ASS layout.");
    const bilingual = kind === "bilingual" || kind === "convert" && opt.bilingual;
    const rendered = renderAss(trackCues, opt.start, layout, style, (lines || bilingual) && opt.target ? opt.target : opt.source, bilingual ? opt.source : undefined, lines);
    layoutReview[kind] = rendered.review;
    return rendered.body;
  }
  const converted = opt.mode === "convert" && source ? styled("convert", source) : undefined;
  if (opt.preview && source && style && !converted) {
    for (const output of opt.outputs) {
      if (output.format === "ass")
        styled(output.kind, prepared?.cues ?? source, imported);
    }
  }
  const plan = {
    format: opt.format,
    layout,
    layoutReview: layout ? layoutReview : undefined,
    context: opt.context,
    correctedCueIds: prepared?.changed,
    review: prepared && imported && context ? reviewTranslation(prepared.cues, imported, context) : undefined,
    files: opt.files,
    skipped,
    anysub,
    mode: opt.mode,
    source: opt.source,
    target: opt.target,
    nba: opt.nba,
    recheck: opt.recheck,
    tokenConfigured: opt.srt ? undefined : Boolean(token),
    start: opt.start,
    duration: opt.duration,
    cueCount: source?.length
  };
  if (opt.preview)
    return { ...plan, status: "preview" };
  if (skipped.length === opt.files.length)
    return { ...plan, status: "skipped" };
  let checkpoint;
  let track;
  if (source) {
    track = { cues: source, units: [] };
  } else {
    if (!token || !anysub)
      throw new Error("Set ANYSUB_TOKEN with read/write access. Check chc config get anysub.token.");
    const client = new Anysub(anysub, token);
    const { workspace, model } = await client.select(opt);
    const key = digest([
      anysub,
      workspace,
      model,
      opt.input,
      info.size,
      info.mtimeMs,
      opt.start,
      opt.duration,
      opt.source
    ]);
    checkpoint = await openCheckpoint(home, key);
    track = await mediaTrack(opt, client, workspace, model, checkpoint.state, checkpoint.save, log);
  }
  const { quality } = track;
  const corrected = prepared ?? (context ? correctSource(track.cues, context) : undefined);
  const cues = corrected?.cues ?? track.cues;
  const written = [];
  await mkdir2(opt.output, { recursive: true });
  const publish = async (kind, lines) => {
    for (const output of opt.outputs) {
      if (output.kind !== kind || skipped.includes(output.path))
        continue;
      const trackCues = kind === "source" ? track.cues : cues;
      const bilingual = kind === "bilingual";
      const body = output.format === "ass" ? converted ?? styled(kind, trackCues, lines) : kind === "convert" && raw !== undefined ? raw : renderSrt(trackCues, opt.start, lines, bilingual);
      if (await saveNew(output.path, body))
        written.push(output.path);
      else
        skipped.push(output.path);
    }
  };
  if (!source)
    await publish("source");
  if (opt.mode === "prepare")
    await publish("corrected");
  if (opt.mode === "convert")
    await publish("convert");
  const translated = imported;
  if (translated) {
    await publish("target", translated);
    if (opt.bilingual)
      await publish("bilingual", translated);
  }
  await checkpoint?.finish();
  return {
    ...plan,
    status: "completed",
    correctedCueIds: corrected?.changed,
    review: plan.review ?? (context && translated ? reviewTranslation(cues, translated, context) : undefined),
    written,
    projectId: checkpoint?.state.project,
    cueCount: cues.length,
    quality
  };
}
async function run(args, { cli }) {
  const log = (text) => writeHumanStatus(cli, processOutput, text);
  const summary = await generate(parseOptions(args), log);
  if (cli.json)
    writeJsonValue(processOutput, {
      ok: true,
      command: "scripts run",
      script: "generate-subtitles",
      summary
    });
  else {
    log(`${summary.status} · ${summary.mode}${summary.anysub ? ` · Anysub ${summary.anysub}` : ""}`);
    if (summary.correctedCueIds?.length)
      log(`Context corrections in cues ${summary.correctedCueIds.join(", ")}`);
    for (const [reason, ids] of Object.entries(summary.review ?? {}))
      if (ids.length)
        log(`Review ${reason} in cues ${ids.join(", ")}`);
    if (summary.layout?.origin === "default")
      log("ASS layout uses 16:9. Set --resolution for other display ratios.");
    for (const [kind, checks] of Object.entries(summary.layoutReview ?? {}))
      for (const [reason, ids] of Object.entries(checks))
        if (ids.length)
          log(`Review ${kind} ${reason} in cues ${ids.join(", ")}`);
    for (const file of summary.files)
      log(`${summary.skipped.includes(file) ? "Existing · " : ""}${file}`);
  }
}
export {
  generate,
  run as default
};
