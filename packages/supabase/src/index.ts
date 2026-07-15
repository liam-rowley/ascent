export {
  initSupabase,
  getSupabase,
  isSupabaseInitialized,
  type AscentSupabaseClient,
  type InitSupabaseConfig,
} from "./client";
export { AuthProvider, useAuth } from "./auth";
export {
  signUpWithEmail,
  signInWithEmail,
  signInWithGoogle,
  signOut,
} from "./actions";
export type {
  Database,
  Json,
  Tables,
  TablesInsert,
  TablesUpdate,
} from "./database.types";
