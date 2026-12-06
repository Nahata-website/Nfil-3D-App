// Guest-first browsing: anyone can look around; account actions ask for sign-in.
// The root layout keeps `signedIn` in sync with the Supabase session.
import type { Router } from "expo-router";

let signedIn = false;

export function setSignedIn(value: boolean) {
  signedIn = value;
}

/** Returns true when the user has an account; otherwise opens sign-in and returns false. */
export function requireAccount(router: Pick<Router, "push">): boolean {
  if (signedIn) return true;
  router.push("/login");
  return false;
}
