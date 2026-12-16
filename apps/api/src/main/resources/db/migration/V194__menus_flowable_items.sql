-- ============================================================================
-- Migración: V194__menus_flowable_items.sql
-- Descripción: REQ-WF-001. Divide "Procesos Flowable" en ítems: Definiciones,
--              Instancias, Tareas y Registro (solo ADMIN).
-- ============================================================================

INSERT INTO seguridad.menus (
    id, menu_padre_id, codigo, nombre, tipo, icono, color, ruta, badge,
    descripcion, visible_en_menu, orden, activo,
    created_at, updated_at, created_by, updated_by
)
SELECT gen_random_uuid(), p.id, v.codigo, v.nombre, 'ITEM', v.icono, '#7C3AED', v.ruta, NULL,
       v.descripcion, TRUE, v.orden, TRUE, NOW(), NOW(), 'flyway-v194', 'flyway-v194'
FROM seguridad.menus p
CROSS JOIN (VALUES
    ('MENU_FLOWABLE_DEFINICIONES', 'Definiciones', 'FileCode2', '/flowable/definiciones', 'Versiones BPMN y despliegue de cambios', 1),
    ('MENU_FLOWABLE_INSTANCIAS',   'Instancias',   'Activity',  '/flowable/instancias',   'Instancias en curso y finalizadas', 2),
    ('MENU_FLOWABLE_TAREAS',       'Tareas',       'ListTodo',  '/flowable/tareas',       'Tareas de usuario activas', 3),
    ('MENU_FLOWABLE_REGISTRO',     'Registro',     'Database',  '/flowable/registro',     'Registro de workflows por módulo', 4)
) AS v(codigo, nombre, icono, ruta, descripcion, orden)
WHERE p.codigo = 'MOD_FLOWABLE'
ON CONFLICT (codigo) DO UPDATE SET
    menu_padre_id = EXCLUDED.menu_padre_id, nombre = EXCLUDED.nombre,
    icono = EXCLUDED.icono, ruta = EXCLUDED.ruta, descripcion = EXCLUDED.descripcion,
    orden = EXCLUDED.orden, visible_en_menu = TRUE, activo = TRUE,
    updated_at = NOW(), updated_by = 'flyway-v194';

INSERT INTO seguridad.roles_menus (
    id, rol_id, menu_id, created_at, updated_at, created_by, updated_by
)
SELECT gen_random_uuid(), r.id, m.id, NOW(), NOW(), 'flyway-v194', 'flyway-v194'
FROM seguridad.roles r
CROSS JOIN seguridad.menus m
WHERE r.codigo = 'ADMIN'
  AND m.codigo IN ('MENU_FLOWABLE_DEFINICIONES', 'MENU_FLOWABLE_INSTANCIAS',
                   'MENU_FLOWABLE_TAREAS', 'MENU_FLOWABLE_REGISTRO')
  AND NOT EXISTS (
      SELECT 1 FROM seguridad.roles_menus rm
      WHERE rm.rol_id = r.id AND rm.menu_id = m.id
  );

DELETE FROM seguridad.roles_menus
WHERE menu_id IN (SELECT id FROM seguridad.menus WHERE codigo = 'MENU_FLOWABLE_ADMIN');
DELETE FROM seguridad.menus WHERE codigo = 'MENU_FLOWABLE_ADMIN';
