export function normalizeAuthEmail(value: string): string {
  return value.trim().toLowerCase();
}

export type AuthenticationAction = "signup" | "signin" | "reset" | "update-password";

export function authenticationErrorMessage(action: AuthenticationAction, message: string): string {
  const normalized = message.toLowerCase();
  if (action === "signup" && (normalized.includes("already registered") || normalized.includes("already exists"))) {
    return "An account already exists for this email. Sign in instead, or use Forgot password if you need a new password.";
  }
  if (action === "signin" && normalized.includes("invalid login credentials")) {
    return "The email or password is incorrect. If you already have an account, use Forgot password to set a new password.";
  }
  if (action === "reset" && normalized.includes("email address is not allowed")) return "Enter an email address that can receive messages, then try again.";
  if (action === "reset") return "We could not start password recovery. Please check the email address and try again.";
  if (action === "update-password") return "We could not update your password. Please open a new reset link and try again.";
  return "We could not complete that request. Please try again.";
}