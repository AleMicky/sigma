-- ============================================================================
-- V195__drop_incidentes_module.sql
-- Descripción: Limpieza completa del módulo de incidentes (retirado).
--              Elimina menús/roles_menus/permisos relacionados, registro workflow
--              y tablas del schema incidentes. Idempotente.
-- ============================================================================

-- Menús de incidentes (legacy y cualquier variante)
DELETE FROM seguridad.permisos
WHERE menu_id IN (
    SELECT id
    FROM seguridad.menus
    WHERE codigo IN ('MENU_ACTIVOS_INCIDENTES', 'MOD_INCIDENTES', 'MENU_INCIDENTES_GESTION')
       OR ruta = '/activos/incidentes'
       OR ruta = '/incidentes'
);

DELETE FROM seguridad.roles_menus
WHERE menu_id IN (
    SELECT id
    FROM seguridad.menus
    WHERE codigo IN ('MENU_ACTIVOS_INCIDENTES', 'MOD_INCIDENTES', 'MENU_INCIDENTES_GESTION')
       OR ruta = '/activos/incidentes'
       OR ruta = '/incidentes'
);

DELETE FROM seguridad.menus
WHERE codigo IN ('MENU_ACTIVOS_INCIDENTES', 'MOD_INCIDENTES', 'MENU_INCIDENTES_GESTION')
   OR ruta = '/activos/incidentes'
   OR ruta = '/incidentes';

-- Registro de workflow de incidentes (tabla/config Flowable de negocio)
DELETE FROM workflow.workflows
WHERE codigo = 'INCIDENTE_ACTIVO'
   OR process_definition_key = 'procesoIncidentesActivos';

-- Tablas del módulo (orden por dependencias)
DROP TABLE IF EXISTS incidentes.incidentes_evidencias;
DROP TABLE IF EXISTS incidentes.incidentes_involucrados;
DROP TABLE IF EXISTS incidentes.incidentes_activos;
DROP SCHEMA IF EXISTS incidentes;
