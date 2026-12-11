/** Success envelope: `{ success: true, data }`. */
export type ApiSuccess<T> = { success: true; data: T };
export type ApiFailure = { success: false; message: string };
export type ApiErrorBody = { success?: boolean; message?: string; code?: string };
