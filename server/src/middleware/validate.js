export const validate = (schema, source = "body") => (req, res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    return res.status(400).json({
      error: "Validation failed",
      fields: result.error.flatten().fieldErrors, // { email: ["Invalid email"] }
    });
  }
  // Express 4 allows reassigning req.query; keep parsed/coerced values.
  req[source] = result.data;
  next();
};
