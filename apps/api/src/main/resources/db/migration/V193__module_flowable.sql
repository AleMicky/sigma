-- ============================================================================
-- Migración: V193__module_flowable.sql
-- Descripción: REQ-WF-001. Mueve la administración Flowable de Seguridad a su
--              propio módulo "Flowable" (solo ADMIN).
-- ============================================================================

INSERT INTO seguridad.menus (
    id, menu_padre_id, codigo, nombre, tipo, icono, color, ruta, badge,
    descripcion, visible_en_menu, orden, activo,
    created_at, updated_at, created_by, updated_by
)
VALUES (
    gen_random_uuid(), NULL, 'MOD_FLOWABLE', 'Flowable', 'MODULO', 'Workflow', '#7C3AED',
    NULL, NULL, 'Parametrización de procesos BPMN, instancias y tareas',
    TRUE, 10, TRUE, NOW(), NOW(), 'flyway-v193', 'flyway-v193'
)
ON CONFLICT (codigo) DO UPDATE SET
    nombre = EXCLUDED.nombre, icono = EXCLUDED.icono, color = EXCLUDED.color,
    descripcion = EXCLUDED.descripcion, visible_en_menu = TRUE, activo = TRUE,
    updated_at = NOW(), updated_by = 'flyway-v193';

INSERT INTO seguridad.menus (
    id, menu_padre_id, codigo, nombre, tipo, icono, color, ruta, badge,
    descripcion, visible_en_menu, orden, activo,
    created_at, updated_at, created_by, updated_by
)
VALUES (
    gen_random_uuid(),
    (SELECT id FROM seguridad.menus WHERE codigo = 'MOD_FLOWABLE'),
    'MENU_FLOWABLE_ADMIN', 'Procesos Flowable', 'ITEM', 'Workflow', '#7C3AED',
    '/flowable', NULL,
    'Definiciones BPMN, despliegue, instancias, tareas y registro de workflows',
    TRUE, 1, TRUE, NOW(), NOW(), 'flyway-v193', 'flyway-v193'
)
ON CONFLICT (codigo) DO UPDATE SET
    menu_padre_id = EXCLUDED.menu_padre_id, nombre = EXCLUDED.nombre,
    icono = EXCLUDED.icono, ruta = EXCLUDED.ruta, descripcion = EXCLUDED.descripcion,
    visible_en_menu = TRUE, activo = TRUE, updated_at = NOW(), updated_by = 'flyway-v193';

INSERT INTO seguridad.roles_menus (
    id, rol_id, menu_id, created_at, updated_at, created_by, updated_by
)
SELECT gen_random_uuid(), r.id, m.id, NOW(), NOW(), 'flyway-v193', 'flyway-v193'
FROM seguridad.roles r
CROSS JOIN seguridad.menus m
WHERE r.codigo = 'ADMIN'
  AND m.codigo IN ('MOD_FLOWABLE', 'MENU_FLOWABLE_ADMIN')
  AND NOT EXISTS (
      SELECT 1 FROM seguridad.roles_menus rm
      WHERE rm.rol_id = r.id AND rm.menu_id = m.id
  );

-- Retirar el ítem anterior bajo Seguridad
DELETE FROM seguridad.roles_menus
WHERE menu_id IN (SELECT id FROM seguridad.menus WHERE codigo = 'MENU_SEG_WORKFLOWS');
DELETE FROM seguridad.menus WHERE codigo = 'MENU_SEG_WORKFLOWS';
