export type SupabaseGameId = 'garden' | 'bridge' | 'ecology';

export type StageId =
  | 'engage'
  | 'explore'
  | 'explain'
  | 'elaborate'
  | 'evaluate'
  | 'complete';

export type Profile = {
  id: string;
  email: string;
  full_name: string | null;
  child_name: string | null;
  role: 'parent' | 'admin';
  created_at: string;
};
