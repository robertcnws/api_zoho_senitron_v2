-- ============================================================
-- Migration 001: Link api_zoho_loginuser → Supabase auth.users
--
-- Run once in: Supabase Dashboard → SQL Editor
-- Safe to re-run (all statements are idempotent).
-- ============================================================


-- ----------------------------------------------------------------
-- 1. Add auth_uuid column to api_zoho_loginuser
--
--    auth_uuid is a nullable FK to auth.users(id).
--    - Nullable because the 6 existing legacy rows start unlinked
--      until step 4 (email backfill) links them.
--    - ON DELETE SET NULL: if a Supabase Auth user is deleted, the
--      loginuser profile row is preserved (historical data, not deleted).
-- ----------------------------------------------------------------
ALTER TABLE public.api_zoho_loginuser
  ADD COLUMN IF NOT EXISTS auth_uuid uuid
    UNIQUE
    REFERENCES auth.users(id) ON DELETE SET NULL;


-- ----------------------------------------------------------------
-- 2. Trigger function: create a loginuser row when a new auth user
--    is registered.
--
--    NOT NULL fields the trigger must supply (no DB-level default):
--      - username     (unique)
--      - password     ('!' = Django unusable-password sentinel)
--      - email        (blank=True → empty string is valid)
--      - first_name   (blank=True → empty string)
--      - last_name    (blank=True → empty string)
--      - date_joined  (auto_now_add in Django = no DB default)
--
--    Fields with DB defaults (trigger leaves to defaults):
--      - is_staff     DEFAULT false
--      - is_active    DEFAULT true
--      - is_superuser DEFAULT false
--      - last_login   nullable
--
--    Username derivation:
--      1. Prefer NEW.raw_user_meta_data->>'username' if supplied
--         (useful for admin-created users with explicit usernames)
--      2. Fall back to the part of the email before '@'
--      3. If that username is already taken, append a 4-char UUID
--         fragment to avoid a unique constraint violation
-- ----------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_username text;
BEGIN
  -- Derive candidate username
  v_username := COALESCE(
    NULLIF(trim(NEW.raw_user_meta_data->>'username'), ''),
    split_part(COALESCE(NEW.email, 'user'), '@', 1)
  );

  -- Ensure uniqueness
  IF EXISTS (
    SELECT 1 FROM public.api_zoho_loginuser WHERE username = v_username
  ) THEN
    v_username := v_username || '_' || substr(gen_random_uuid()::text, 1, 4);
  END IF;

  INSERT INTO public.api_zoho_loginuser (
    auth_uuid,
    username,
    password,
    email,
    first_name,
    last_name,
    is_staff,
    is_active,
    is_superuser,
    date_joined
  ) VALUES (
    NEW.id,
    v_username,
    '!',                        -- unusable password; Supabase Auth handles all auth
    COALESCE(NEW.email, ''),
    '',
    '',
    false,
    true,
    false,
    now()
  )
  ON CONFLICT (auth_uuid) DO NOTHING;  -- idempotent: skip if row already linked

  RETURN NEW;
END;
$$;


-- ----------------------------------------------------------------
-- 3. Attach trigger to auth.users
-- ----------------------------------------------------------------
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_auth_user();


-- ----------------------------------------------------------------
-- 4. Backfill: link the 6 existing loginuser rows to their matching
--    auth.users rows by email address.
--    (Only rows where email matches and auth_uuid is not yet set.)
-- ----------------------------------------------------------------
UPDATE public.api_zoho_loginuser lu
SET auth_uuid = au.id
FROM auth.users au
WHERE lower(lu.email) = lower(au.email)
  AND lu.auth_uuid IS NULL
  AND lu.email <> '';


-- ----------------------------------------------------------------
-- 5. Verification query — run this after migration to confirm
--    all Supabase Auth users are linked to loginuser rows.
-- ----------------------------------------------------------------
-- SELECT
--   lu.id,
--   lu.username,
--   lu.email,
--   lu.auth_uuid,
--   lu.is_staff,
--   lu.is_superuser,
--   au.email AS auth_email
-- FROM public.api_zoho_loginuser lu
-- LEFT JOIN auth.users au ON au.id = lu.auth_uuid
-- ORDER BY lu.id;
