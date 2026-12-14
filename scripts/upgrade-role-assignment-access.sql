-- Apply as the schema owner with the application schema first in search_path.
-- Back up the database before applying. This does not reset data.
BEGIN;

CREATE OR REPLACE FUNCTION organization_assignable_role(p_tenant uuid, p_role uuid)
RETURNS TABLE (name text, allowed boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog
BEGIN ATOMIC
  SELECT r.name, organization_can_grant_permissions(r.tenant_id, to_jsonb(r))
  FROM roles r
  WHERE r.tenant_id = p_tenant AND r.id = p_role
    AND p_tenant = nullif(current_setting('app.tenant_id', true), '')::uuid
    AND organization_can(p_tenant, 'roles_assign');
END;

CREATE OR REPLACE FUNCTION organization_assignment_target(p_tenant uuid, p_user text)
RETURNS TABLE (role text, role_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog
BEGIN ATOMIC
  SELECT r.name, r.id
  FROM organization_memberships m
  LEFT JOIN user_roles ur ON ur.tenant_id = m.tenant_id AND ur.user_id = m.user_id
  LEFT JOIN roles r ON r.tenant_id = ur.tenant_id AND r.id = ur.role_id
  WHERE m.tenant_id = p_tenant AND m.user_id = p_user
    AND p_tenant = nullif(current_setting('app.tenant_id', true), '')::uuid
    AND organization_can(p_tenant, 'roles_assign');
END;

DROP POLICY invitations_insert ON invitations;
CREATE POLICY invitations_insert ON invitations FOR INSERT WITH CHECK (
  tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid
  AND organization_can(tenant_id, 'organization_members_create')
  AND invited_by = nullif(current_setting('app.user_id', true), '')
  AND (role_id IS NULL OR EXISTS (
    SELECT 1 FROM organization_assignable_role(invitations.tenant_id, invitations.role_id) r
    WHERE r.name IS NULL AND r.allowed)));

DROP POLICY user_roles_insert ON user_roles;
CREATE POLICY user_roles_insert ON user_roles FOR INSERT WITH CHECK (
  tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid
  AND organization_can(tenant_id, 'roles_assign')
  AND user_id <> nullif(current_setting('app.user_id', true), '')
  AND EXISTS (SELECT 1 FROM organization_assignable_role(user_roles.tenant_id, user_roles.role_id) r
    WHERE (r.name IS NULL OR organization_actor_role(tenant_id) = 'owner') AND r.allowed));

DROP POLICY user_roles_update ON user_roles;
CREATE POLICY user_roles_update ON user_roles FOR UPDATE USING (
  tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid
  AND organization_can(tenant_id, 'roles_assign')
  AND (organization_user_role(tenant_id, user_id) IS DISTINCT FROM 'owner' OR organization_actor_role(tenant_id) = 'owner')
) WITH CHECK (
  tenant_id = nullif(current_setting('app.tenant_id', true), '')::uuid
  AND organization_can(tenant_id, 'roles_assign')
  AND EXISTS (SELECT 1 FROM organization_assignable_role(user_roles.tenant_id, user_roles.role_id) r
    WHERE (r.name IS NULL OR (organization_actor_role(user_roles.tenant_id) = 'owner'
      AND (user_roles.user_id <> nullif(current_setting('app.user_id', true), '')
        OR organization_user_role(user_roles.tenant_id, user_roles.user_id) = 'owner')))
    AND r.allowed));

COMMIT;
