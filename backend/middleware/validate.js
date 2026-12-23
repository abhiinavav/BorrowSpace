import { validationResult } from "express-validator";
// Wraps validation chains; stops with a 400 listing every problem.
export const validate = (...chains) => [
  ...chains,
  (req, res, next) => {
    const errors = validationResult(req);
    if (errors.isEmpty()) return next();
    res.status(400).json({
      error: errors
        .array()
        .map((e) => `${e.path}: ${e.msg}`)
        .join("; "),
    });
  },
];
