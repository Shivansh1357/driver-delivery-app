-- Auto-confirm email on signup so users can sign in immediately.
-- This bypasses the Supabase email confirmation requirement at the DB level.
-- In production, remove this trigger and configure proper SMTP + email templates.

CREATE OR REPLACE FUNCTION auto_confirm_email()
RETURNS TRIGGER AS $$
BEGIN
  NEW.email_confirmed_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_confirm_email ON auth.users;

CREATE TRIGGER on_auth_user_confirm_email
  BEFORE INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION auto_confirm_email();
