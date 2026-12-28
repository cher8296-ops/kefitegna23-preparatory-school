-- AAU-inspired operational roles and scoped staff assignments.
-- Legacy users.role values remain unchanged for backward compatibility.
CREATE TABLE IF NOT EXISTS role_assignments (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_code TEXT NOT NULL CHECK(role_code IN (
    'portal_manager',
    'test_admin',
    'test_center_coordinator',
    'supervisor',
    'proctor',
    'technology_monitor',
    'test_developer'
  )),
  scope_type TEXT NOT NULL CHECK(scope_type IN ('school','grade','section','exam')),
  scope_id TEXT,
  active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0,1)),
  assigned_by TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK((scope_type='school' AND scope_id IS NULL) OR (scope_type<>'school' AND scope_id IS NOT NULL)),
  UNIQUE(user_id, role_code, scope_type, scope_id)
);

CREATE INDEX IF NOT EXISTS role_assignments_user_active_idx
  ON role_assignments(user_id, active, role_code);
CREATE INDEX IF NOT EXISTS role_assignments_scope_idx
  ON role_assignments(role_code, scope_type, scope_id, active);
CREATE INDEX IF NOT EXISTS audit_logs_created_idx
  ON audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS audit_logs_actor_idx
  ON audit_logs(actor_id, created_at DESC);

-- Keep the legacy roles as compatibility aliases:
-- admin => system administration; teacher => test developer; student => test taker.
-- High-trust operational roles are deliberately not assignable through public registration.
