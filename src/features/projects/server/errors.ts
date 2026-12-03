/** A rule refused the request. The message is safe to show to the user. */
export class ProjectError extends Error {}

/** Also used when access is missing, so project IDs reveal nothing. */
export const notFoundError = () => new ProjectError("That item was not found.");
export const forbiddenError = () => new ProjectError("Your role does not allow that.");
