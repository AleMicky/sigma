-- ============================================================================
-- Migración: V195__normalize_solicitudes_vehiculares_estado_pendiente_to_borrador.sql
-- Descripción: Normaliza el estado inicial legado 'PENDIENTE' a 'BORRADOR' en
--              gestion_vehicular.solicitudes_vehiculares para mantener
--              consistencia con la tarea inicial del proceso Flowable
--              (procesoGestionViajesMovilidad: BORRADOR).
-- ============================================================================

UPDATE gestion_vehicular.solicitudes_vehiculares
SET estado = 'BORRADOR',
    updated_at = NOW()
WHERE UPPER(TRIM(estado)) = 'PENDIENTE';
