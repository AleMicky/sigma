-- ============================================================================
-- Migración: V192__menu_workflow_admin.sql
-- Descripción: REQ-WF-001. Registra el menú "Workflows" (administración Flowable)
--              bajo MOD_SEGURIDAD y lo asigna solo al rol ADMIN.
-- ============================================================================

INSERT INTO seguridad.menus (
    id, menu_padre_id, codigo, nombre, tipo, icono, color, ruta, badge,
    descripcion, visible_en_menu, orden, activo,
    created_at, updated_at, created_by, updated_by
)
VALUES (
    gen_random_uuid(),
    (SELECT id FROM seguridad.menus WHERE codigo = 'MOD_SEGURIDAD'),
    'MENU_SEG_WORKFLOWS',
    'Workflows',
    'ITEM',
    'Workflow',
    '#EF4444',
    '/seguridad/workflow',
    NULL,
    'Administración de procesos BPMN, instancias y tareas Flowable',
    TRUE,
    5,
    TRUE,
    NOW(), NOW(), 'flyway-v192', 'flyway-v192'
)
ON CONFLICT (codigo) DO UPDATE SET
    menu_padre_id   = EXCLUDED.menu_padre_id,
    nombre          = EXCLUDED.nombre,
    icono           = EXCLUDED.icono,
    ruta            = EXCLUDED.ruta,
    descripcion     = EXCLUDED.descripcion,
    visible_en_menu = EXCLUDED.visible_en_menu,
    orden           = EXCLUDED.orden,
    activo          = EXCLUDED.activo,
    updated_at      = NOW(),
    updated_by      = 'flyway-v192';

INSERT INTO seguridad.roles_menus (
    id, rol_id, menu_id, created_at, updated_at, created_by, updated_by
)
SELECT
    gen_random_uuid(), r.id, m.id, NOW(), NOW(), 'flyway-v192', 'flyway-v192'
FROM seguridad.roles r
CROSS JOIN seguridad.menus m
WHERE r.codigo = 'ADMIN'
  AND m.codigo = 'MENU_SEG_WORKFLOWS'
  AND NOT EXISTS (
      SELECT 1 FROM seguridad.roles_menus rm
      WHERE rm.rol_id = r.id AND rm.menu_id = m.id
  );
