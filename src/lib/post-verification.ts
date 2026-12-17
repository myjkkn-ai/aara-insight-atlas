export type AccountType = "entrepreneur" | "customer" | null;

export function postVerificationPath(accountType: AccountType, hasBusiness: boolean): "/entrepreneur/register" | "/entrepreneur/shop" | "/customer/home" {
  if (accountType === "entrepreneur" || hasBusiness) return hasBusiness ? "/entrepreneur/shop" : "/entrepreneur/register";
  return "/customer/home";
}