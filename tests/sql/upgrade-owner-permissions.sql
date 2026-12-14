BEGIN;

CREATE OR REPLACE FUNCTION normalize_owner_permissions() RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  permission text;
BEGIN
  IF NEW.name = 'owner' THEN
    FOREACH permission IN ARRAY role_permission_keys() LOOP
      NEW := jsonb_populate_record(NEW, jsonb_build_object(permission, 'any'));
    END LOOP;
  END IF;
  RETURN NEW;
END;
$$;

DO $$ BEGIN
  EXECUTE format('ALTER FUNCTION normalize_owner_permissions() SET search_path = pg_catalog, %I', current_schema());
END $$;

DROP TRIGGER IF EXISTS roles_normalize_owner_permissions ON roles;
CREATE TRIGGER roles_normalize_owner_permissions BEFORE INSERT OR UPDATE ON roles
FOR EACH ROW EXECUTE FUNCTION normalize_owner_permissions();

UPDATE roles SET name = name WHERE name = 'owner';

COMMIT;
