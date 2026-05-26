import { z } from "zod";
import type { Field } from "@formcraft/db";

type JsonObject = Record<string, unknown>;

function asObject(value: unknown): JsonObject {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as JsonObject)
    : {};
}

function numberFrom(value: unknown): number | undefined {
  if (typeof value === "number") return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

function optionsFor(field: Field): string[] {
  const options = asObject(field.config).options;
  return Array.isArray(options) ? options.map(String) : [];
}

function fieldSchema(field: Field): z.ZodTypeAny {
  const config = asObject(field.config);
  const validations = asObject(field.validations);
  const options = optionsFor(field);

  switch (field.type) {
    case "EMAIL":
      return z.string().trim().email("Enter a valid email address");
    case "NUMBER": {
      let schema = z.number({ invalid_type_error: "Enter a valid number" });
      const min = numberFrom(validations.min ?? config.min);
      const max = numberFrom(validations.max ?? config.max);
      if (min !== undefined) schema = schema.min(min);
      if (max !== undefined) schema = schema.max(max);
      return z.preprocess(numberFrom, schema);
    }
    case "SINGLE_SELECT":
    case "DROPDOWN": {
      const schema = z.string().trim().min(1);
      return options.length > 0
        ? schema.refine((value) => options.includes(value), "Choose one of the available options")
        : schema;
    }
    case "MULTI_SELECT":
    case "CHECKBOX": {
      const schema = z.array(z.string().trim().min(1));
      return options.length > 0
        ? schema.refine(
            (values) => values.every((value) => options.includes(value)),
            "Choose only available options",
          )
        : schema;
    }
    case "RATING": {
      const max = numberFrom(config.max ?? config.maxRating) ?? 5;
      return z.preprocess(numberFrom, z.number().int().min(1).max(max));
    }
    case "DATE":
      return z
        .string()
        .trim()
        .refine((value) => !Number.isNaN(Date.parse(value)), "Enter a valid date");
    case "URL":
      return z.string().trim().url("Enter a valid URL");
    case "PHONE":
    case "SHORT_TEXT":
    case "LONG_TEXT":
    default: {
      let schema = z.string().trim();
      const minLength = numberFrom(validations.minLength);
      const maxLength = numberFrom(validations.maxLength ?? config.maxLength);
      if (minLength !== undefined) schema = schema.min(minLength);
      if (maxLength !== undefined) schema = schema.max(maxLength);
      if (typeof validations.pattern === "string" && validations.pattern) {
        schema = schema.regex(new RegExp(validations.pattern), "Answer has an invalid format");
      }
      return schema;
    }
  }
}

export function validateResponseAnswers(fields: Field[], answers: Record<string, unknown>) {
  const shape: Record<string, z.ZodTypeAny> = {};

  for (const field of fields) {
    let schema = fieldSchema(field);
    if (!field.isRequired) {
      schema = z.preprocess(
        (value) => {
          if (value === "" || value == null) return undefined;
          if (Array.isArray(value) && value.length === 0) return undefined;
          return value;
        },
        schema.optional(),
      );
    }
    shape[field.id] = schema;
  }

  const parsed = z.object(shape).safeParse(answers);
  if (parsed.success) return parsed;

  return {
    success: false as const,
    error: parsed.error.issues
      .map((issue) => `${issue.path.join(".") || "answer"}: ${issue.message}`)
      .join("; "),
  };
}
