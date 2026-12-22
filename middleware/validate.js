// Unknown keys arrive as one issue; report each of them as its own field.
const toErrors = (issue) =>
  (issue.keys ?? [issue.path.join('.') || 'body']).map((field) => ({
    field,
    message: issue.keys ? 'Unknown field' : issue.message,
  }));

// Validates req[source] against a Zod schema and stores the parsed result in
// res.locals[source]. (req.query is read-only in Express 5.)
const validate =
  (schema, source = 'body') =>
  (req, res, next) => {
    const result = schema.safeParse(req[source] ?? {});
    if (!result.success) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: result.error.issues.flatMap(toErrors),
      });
    }
    res.locals[source] = result.data;
    return next();
  };

module.exports = validate;
