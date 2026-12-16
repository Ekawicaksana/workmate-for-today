// Aturan password bersama untuk register dan reset password.
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MIN_MESSAGE = `Password minimal ${PASSWORD_MIN_LENGTH} karakter`;

export function isValidPassword(value) {
  return typeof value === "string" && value.length >= PASSWORD_MIN_LENGTH;
}
