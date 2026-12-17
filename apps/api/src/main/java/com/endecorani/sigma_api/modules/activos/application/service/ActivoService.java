package com.endecorani.sigma_api.modules.activos.application.service;

import com.endecorani.sigma_api.modules.activos.application.dto.request.ActivoRequest;
import com.endecorani.sigma_api.modules.activos.application.dto.response.ActivoResumenResponse;
import com.endecorani.sigma_api.modules.activos.application.dto.response.ActivoResponse;
import com.endecorani.sigma_api.modules.activos.domain.model.Activo;
import com.endecorani.sigma_api.modules.activos.domain.repository.ActivoRepository;
import com.endecorani.sigma_api.modules.activos.domain.repository.ActivoResumenProjection;
import com.endecorani.sigma_api.modules.activos.domain.repository.TipoActivoRepository;
import com.endecorani.sigma_api.modules.activos.domain.model.TipoActivo;
import com.endecorani.sigma_api.modules.activos.application.dto.request.CambiarEstadoOperativoRequest;
import com.endecorani.sigma_api.modules.activos.domain.model.EstadoOperativo;
import com.endecorani.sigma_api.modules.activos.domain.repository.EstadoOperativoRepository;
import com.endecorani.sigma_api.modules.activos.domain.model.TipoActivoEstado;
import com.endecorani.sigma_api.modules.activos.domain.repository.TipoActivoEstadoRepository;
import com.endecorani.sigma_api.modules.parametros.domain.model.Ubicacion;
import com.endecorani.sigma_api.modules.parametros.domain.repository.UbicacionRepository;
import com.endecorani.sigma_api.modules.activos.domain.repository.CategoriaRepository;
import com.endecorani.sigma_api.modules.activos.domain.model.Categoria;
import com.endecorani.sigma_api.shared.application.dto.response.AuditoriaResponse;
import com.endecorani.sigma_api.shared.application.mapper.AuditoriaMapper;
import com.endecorani.sigma_api.shared.application.pagination.PageRequestDto;
import com.endecorani.sigma_api.shared.application.pagination.PageResponse;
import com.endecorani.sigma_api.shared.application.storage.ImageStorageService;
import com.endecorani.sigma_api.shared.domain.exception.BusinessException;
import com.endecorani.sigma_api.shared.domain.exception.ConflictException;
import com.endecorani.sigma_api.shared.domain.exception.ResourceNotFoundException;
import com.endecorani.sigma_api.shared.util.StringUtils;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.web.multipart.MultipartFile;

import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ActivoService {

    private static final String IMAGE_FOLDER = "activos";
    private static final int CODIGO_MIN_LENGTH = 2;
    private static final int CODIGO_MAX_LENGTH = 50;
    private static final int CODIGO_ALTERNATIVO_MAX_LENGTH = 50;
    private static final int NOMBRE_MIN_LENGTH = 2;
    private static final int NOMBRE_MAX_LENGTH = 100;
    private static final int DESCRIPCION_MAX_LENGTH = 255;

    private static final Set<String> SORT_FIELDS = Set.of(
            "id",
            "codigo",
            "codigoAlternativo",
            "nombre",
            "tipoActivoId",
            "ubicacionId",
            "fechaAdquisicion",
            "activo",
            "createdAt",
            "updatedAt");

    private final ActivoRepository activoRepository;
    private final TipoActivoRepository tipoActivoRepository;
    private final UbicacionRepository ubicacionRepository;
    private final EstadoOperativoRepository estadoOperativoRepository;
    private final TipoActivoEstadoRepository tipoActivoEstadoRepository;
    private final CategoriaRepository categoriaRepository;
    private final ImageStorageService imageStorageService;
    private final DisponibilidadActivoExcelService disponibilidadActivoExcelService;

    @Transactional
    public ActivoResponse create(ActivoRequest request) {
        requireTipoActivoExists(request.tipoActivoId());
        requireUbicacionExists(request.ubicacionId());

        String codigo = requireNormalizedCodigo(request.codigo());
        validateUniqueCodigoForCreate(codigo);

        UUID estadoOperativoId;
        if (request.estadoOperativoId() == null) {
            estadoOperativoId = resolveEstadoPredeterminado(request.tipoActivoId());
        } else {
            validarEstadoParaTipo(request.tipoActivoId(), request.estadoOperativoId());
            estadoOperativoId = request.estadoOperativoId();
        }

        Activo domain = Activo.builder()
                .codigo(codigo)
                .codigoAlternativo(normalizeCodigoAlternativo(request.codigoAlternativo()))
                .nombre(requireNormalizedNombre(request.nombre()))
                .descripcion(normalizeDescripcion(request.descripcion()))
                .tipoActivoId(request.tipoActivoId())
                .ubicacionId(request.ubicacionId())
                .estadoOperativoId(estadoOperativoId)
                .fechaAdquisicion(request.fechaAdquisicion())
                .activo(resolveActivo(request.activo()))
                .build();

        return toResponse(activoRepository.save(domain));
    }

    @Transactional
    public ActivoResponse update(UUID id, ActivoRequest request) {
        requireTipoActivoExists(request.tipoActivoId());
        requireUbicacionExists(request.ubicacionId());

        Activo domain = findDomainById(id);

        String codigo = requireNormalizedCodigo(request.codigo());
        validateUniqueCodigoForUpdate(codigo, domain.getId());

        if (request.estadoOperativoId() != null) {
            validarEstadoParaTipo(request.tipoActivoId(), request.estadoOperativoId());
            domain.setEstadoOperativoId(request.estadoOperativoId());
        } else if (!Objects.equals(request.tipoActivoId(), domain.getTipoActivoId())) {
            domain.setEstadoOperativoId(resolveEstadoPredeterminado(request.tipoActivoId()));
        }

        domain.setCodigo(codigo);
        domain.setCodigoAlternativo(normalizeCodigoAlternativo(request.codigoAlternativo()));
        domain.setNombre(requireNormalizedNombre(request.nombre()));
        domain.setDescripcion(normalizeDescripcion(request.descripcion()));
        domain.setTipoActivoId(request.tipoActivoId());
        domain.setUbicacionId(request.ubicacionId());
        domain.setFechaAdquisicion(request.fechaAdquisicion());
        domain.setActivo(resolveActivo(request.activo()));

        return toResponse(activoRepository.save(domain));
    }

    @Transactional(readOnly = true)
    public ActivoResponse findById(UUID id) {
        return toResponse(findDomainById(id));
    }

    @Transactional(readOnly = true)
    public PageResponse<ActivoResponse> findAll(
            String query,
            UUID tipoActivoId,
            Boolean activo,
            PageRequestDto pageRequest) {
        return findAll(query, tipoActivoId, null, activo, pageRequest);
    }

    /** REQ-BIZ-006: listado con ubicación aplicada en servidor. */
    @Transactional(readOnly = true)
    public PageResponse<ActivoResponse> findAll(
            String query,
            UUID tipoActivoId,
            UUID ubicacionId,
            Boolean activo,
            PageRequestDto pageRequest) {
        String normalized = StringUtils.normalize(query);
        Pageable pageable = pageRequest.toPageable(SORT_FIELDS);

        Page<Activo> page = (normalized == null)
                ? activoRepository.findAllFiltered(tipoActivoId, ubicacionId, activo, pageable)
                : activoRepository.searchFiltered(normalized, tipoActivoId, ubicacionId, activo, pageable);

        return toPageResponse(page);
    }

    /** REQ-BIZ-006 / REQ-BIZ-020: KPIs agregados con los mismos filtros del listado. */
    @Transactional(readOnly = true)
    public ActivoResumenResponse resumen(
            String query,
            UUID tipoActivoId,
            UUID ubicacionId,
            Boolean activo,
            UUID estadoOperativoId,
            UUID categoriaId) {
        ActivoResumenProjection projection = activoRepository.summarize(
                StringUtils.normalize(query),
                tipoActivoId,
                ubicacionId,
                activo,
                estadoOperativoId,
                categoriaId
        );
        return new ActivoResumenResponse(
                projection.getTotal(),
                projection.getDeBaja(),
                projection.getEnMantenimiento(),
                projection.getOperativos(),
                projection.getOperativo(),
                projection.getReserva(),
                projection.getEnViaje(),
                projection.getFueraServicio(),
                projection.getDisponibles(),
                projection.getTasaDisponibilidad()
        );
    }

    /** Compatibilidad con consumidores que aún no usan los filtros nuevos. */
    @Transactional(readOnly = true)
    public ActivoResumenResponse resumen(
            String query,
            UUID tipoActivoId,
            UUID ubicacionId,
            Boolean activo) {
        return resumen(query, tipoActivoId, ubicacionId, activo, null, null);
    }

    @Transactional(readOnly = true)
    public PageResponse<ActivoResponse> findAll(
            String query,
            PageRequestDto pageRequest) {
        return findAll(query, null, null, pageRequest);
    }

    @Transactional(readOnly = true)
    public PageResponse<ActivoResponse> findByTipoActivoId(
            UUID tipoActivoId,
            String query,
            PageRequestDto pageRequest) {
        requireTipoActivoExists(tipoActivoId);

        String normalized = StringUtils.normalize(query);
        Pageable pageable = pageRequest.toPageable(SORT_FIELDS);

        Page<Activo> page = (normalized == null)
                ? activoRepository.findByTipoActivoId(tipoActivoId, pageable)
                : activoRepository.searchByTipoActivoId(tipoActivoId, normalized, pageable);

        return toPageResponse(page);
    }

    @Transactional(readOnly = true)
    public PageResponse<ActivoResponse> search(
            String query,
            PageRequestDto pageRequest) {
        return findAll(query, pageRequest);
    }

    @Transactional
    public ActivoResponse uploadImagen(UUID id, MultipartFile file) {
        Activo domain = findDomainById(id);
        String urlAnterior = domain.getUrlImagen();
        String url = imageStorageService.store(IMAGE_FOLDER, id, file);
        try {
            domain.setUrlImagen(url);
            return toResponse(activoRepository.save(domain));
        } catch (RuntimeException ex) {
            // REQ-BIZ-023: si la persistencia falla, revertimos la URL en memoria y
            // eliminamos el archivo recién escrito para no dejar huérfanos ni apuntar a él.
            domain.setUrlImagen(urlAnterior);
            try {
                imageStorageService.delete(url);
            } catch (RuntimeException cleanupFailure) {
                // La excepción original es la causa raíz; no debe ser enmascarada.
            }
            throw ex;
        }
    }

    @Transactional
    public ActivoResponse deleteImagen(UUID id) {
        Activo domain = findDomainById(id);
        String url = domain.getUrlImagen();
        if (url == null) {
            return toResponse(domain);
        }
        // REQ-BIZ-023: primero confirmamos el cambio en BD y sólo después borramos
        // el archivo; así un fallo de persistencia conserva la imagen física.
        domain.setUrlImagen(null);
        Activo updated = activoRepository.save(domain);
        imageStorageService.delete(url);
        return toResponse(updated);
    }

    @Transactional
    public ActivoResponse toggleActivo(UUID id, Boolean activo) {
        Activo domain = findDomainById(id);
        domain.setActivo(resolveActivo(activo));
        Activo updated = activoRepository.save(domain);
        return toResponse(updated);
    }

    private static final String ACTIVO_EN_USO_CODE = "ACTIVO_EN_USO";
    private static final String ACTIVO_EN_USO_DEFAULT_MESSAGE =
            "No se puede eliminar este activo porque tiene registros asociados en otro módulo.";
    private static final Map<String, String> RELACIONES_ACTIVO_POR_TABLA = crearMapaRelacionesActivo();

    private static Map<String, String> crearMapaRelacionesActivo() {
        Map<String, String> mapa = new LinkedHashMap<>();
        mapa.put("solicitudes_mantenimiento", "Solicitudes de Mantenimiento");
        mapa.put("fk_solicitud_mantenimiento_activo", "Solicitudes de Mantenimiento");
        mapa.put("orden_trabajo", "Órdenes de Trabajo");
        mapa.put("fk_orden_trabajo_activo", "Órdenes de Trabajo");
        mapa.put("plan_mantenimiento_activos", "Planes de Mantenimiento");
        mapa.put("fk_mant_control_activo_activo", "Controles de Activos (Mantenimiento)");
        mapa.put("fk_gv_control_activo_activo", "Controles de Activos (Gestión Vehicular)");
        mapa.put("control_activo", "Controles de Activos");
        mapa.put("activo_asignaciones", "Asignaciones de Activos");
        mapa.put("asignaciones_vehiculares", "Asignaciones Vehiculares");
        mapa.put("fk_asig_veh_activo", "Asignaciones Vehiculares");
        mapa.put("salidas_vehiculares", "Salidas Vehiculares");
        mapa.put("fk_salida_activo", "Salidas Vehiculares");
        mapa.put("flota_vehicular_activos", "Flotas Vehiculares");
        mapa.put("cargas_combustible", "Cargas de Combustible");
        mapa.put("registros_porteria", "Registros de Portería");
        return Collections.unmodifiableMap(mapa);
    }

    @Transactional
    public void delete(UUID id) {
        Activo domain = findDomainById(id);
        // Validación de negocio: findDomainById lanza 404 si el activo no existe;
        // el borrado físico se confirma en BD (flush) antes de liberar el archivo asociado.
        try {
            activoRepository.deleteById(id);
            activoRepository.flush();
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException(
                    ACTIVO_EN_USO_CODE,
                    resolverMensajeActivoEnUso(ex));
        }

        programarLimpiezaDeImagen(domain.getUrlImagen());
    }

    private void programarLimpiezaDeImagen(String urlImagen) {
        if (urlImagen == null) {
            return;
        }
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    imageStorageService.delete(urlImagen);
                }
            });
        } else {
            imageStorageService.delete(urlImagen);
        }
    }

    private String resolverMensajeActivoEnUso(DataIntegrityViolationException ex) {
        StringBuilder detalle = new StringBuilder();
        Throwable cause = ex;
        while (cause != null) {
            if (cause.getMessage() != null) {
                detalle.append(' ').append(cause.getMessage());
            }
            cause = cause.getCause();
        }
        String normalized = detalle.toString().toLowerCase(Locale.ROOT);
        for (Map.Entry<String, String> entry : RELACIONES_ACTIVO_POR_TABLA.entrySet()) {
            if (normalized.contains(entry.getKey())) {
                return "No se puede eliminar este activo porque tiene registros asociados en "
                        + entry.getValue() + ".";
            }
        }
        return ACTIVO_EN_USO_DEFAULT_MESSAGE;
    }

    private Activo findDomainById(UUID id) {
        return activoRepository
                .findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Activo", id));
    }

    @Transactional
    public ActivoResponse cambiarEstadoOperativo(UUID id, CambiarEstadoOperativoRequest request) {
        if (request == null || (request.estadoOperativoId() == null && (request.codigoEstado() == null || request.codigoEstado().isBlank()))) {
            throw new BusinessException("Debe proporcionar un estadoOperativoId o codigoEstado");
        }

        Activo domain = findDomainById(id);
        EstadoOperativo estadoOperativo;

        if (request.estadoOperativoId() != null) {
            estadoOperativo = estadoOperativoRepository.findById(request.estadoOperativoId())
                    .orElseThrow(() -> new ResourceNotFoundException("Estado operativo", request.estadoOperativoId()));
        } else {
            estadoOperativo = estadoOperativoRepository.findByCodigoIgnoreCase(request.codigoEstado().trim())
                    .orElseThrow(() -> new ResourceNotFoundException("Estado operativo con código " + request.codigoEstado(), null));
        }

        validarEstadoParaTipo(domain.getTipoActivoId(), estadoOperativo.getId());
        domain.setEstadoOperativoId(estadoOperativo.getId());
        Activo updated = activoRepository.save(domain);
        return toResponse(updated);
    }

    @Transactional(readOnly = true)
    public PageResponse<ActivoResponse> searchDisponibilidad(
            String query,
            UUID estadoOperativoId,
            UUID tipoActivoId,
            UUID categoriaId,
            UUID ubicacionId,
            Boolean activo,
            PageRequestDto pageRequest) {
        String normalized = StringUtils.normalize(query);
        Pageable pageable = pageRequest.toPageable(SORT_FIELDS);

        Page<Activo> page = activoRepository.searchDisponibilidad(
                normalized,
                estadoOperativoId,
                tipoActivoId,
                categoriaId,
                ubicacionId,
                activo,
                pageable);

        return toPageResponse(page);
    }

    @Transactional(readOnly = true)
    public byte[] exportarDisponibilidadExcel(
            String query,
            UUID estadoOperativoId,
            UUID tipoActivoId,
            UUID categoriaId,
            UUID ubicacionId,
            Boolean activo) {
        String normalized = StringUtils.normalize(query);
        List<Activo> activos = activoRepository.findForDisponibilidadExport(
                normalized,
                estadoOperativoId,
                tipoActivoId,
                categoriaId,
                ubicacionId,
                activo);

        List<ActivoResponse> responseList = toListResponse(activos);

        Map<UUID, String> categoriaMap = categoriaRepository.findAll().stream()
                .collect(Collectors.toMap(
                        Categoria::getId,
                        Categoria::getNombre,
                        (a, b) -> a));

        return disponibilidadActivoExcelService.generarExcel(responseList, categoriaMap);
    }

    public List<ActivoResponse> toListResponse(List<Activo> content) {
        if (content == null || content.isEmpty()) {
            return List.of();
        }

        Set<UUID> tipoIds = content.stream()
                .map(Activo::getTipoActivoId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        Set<UUID> ubicacionIds = content.stream()
                .map(Activo::getUbicacionId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        Set<UUID> estadoIds = content.stream()
                .map(Activo::getEstadoOperativoId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());

        Map<UUID, TipoActivo> tipoMap = tipoIds.isEmpty()
                ? Map.of()
                : tipoActivoRepository.findAllById(tipoIds).stream()
                        .collect(Collectors.toMap(TipoActivo::getId, Function.identity(), (a, b) -> a));

        Map<UUID, Ubicacion> ubicacionMap = ubicacionIds.isEmpty()
                ? Map.of()
                : ubicacionRepository.findAllById(ubicacionIds).stream()
                        .collect(Collectors.toMap(Ubicacion::getId, Function.identity(), (a, b) -> a));

        Map<UUID, EstadoOperativo> estadoMap = estadoIds.isEmpty()
                ? Map.of()
                : estadoOperativoRepository.findAllById(estadoIds).stream()
                        .collect(Collectors.toMap(EstadoOperativo::getId, Function.identity(), (a, b) -> a));

        return content.stream()
                .map(domain -> {
                    TipoActivo tipoActivo = domain.getTipoActivoId() != null ? tipoMap.get(domain.getTipoActivoId())
                            : null;
                    Ubicacion ubicacion = domain.getUbicacionId() != null ? ubicacionMap.get(domain.getUbicacionId())
                            : null;
                    EstadoOperativo estadoOperativo = domain.getEstadoOperativoId() != null
                            ? estadoMap.get(domain.getEstadoOperativoId())
                            : null;
                    return toResponse(domain, tipoActivo, ubicacion, estadoOperativo);
                })
                .toList();
    }

    private PageResponse<ActivoResponse> toPageResponse(Page<Activo> page) {
        if (page.isEmpty()) {
            return PageResponse.of(List.of(), page);
        }
        return PageResponse.of(toListResponse(page.getContent()), page);
    }

    private ActivoResponse toResponse(Activo domain) {
        TipoActivo tipoActivo = domain.getTipoActivoId() != null
                ? tipoActivoRepository.findById(domain.getTipoActivoId()).orElse(null)
                : null;
        Ubicacion ubicacion = domain.getUbicacionId() != null
                ? ubicacionRepository.findById(domain.getUbicacionId()).orElse(null)
                : null;
        EstadoOperativo estadoOperativo = domain.getEstadoOperativoId() != null
                ? estadoOperativoRepository.findById(domain.getEstadoOperativoId()).orElse(null)
                : null;
        return toResponse(domain, tipoActivo, ubicacion, estadoOperativo);
    }

    private ActivoResponse toResponse(Activo domain, TipoActivo tipoActivo, Ubicacion ubicacion, EstadoOperativo estadoOperativo) {
        ActivoResponse.TipoActivoInfo tipoActivoInfo = tipoActivo != null
                ? new ActivoResponse.TipoActivoInfo(
                        tipoActivo.getId(),
                        tipoActivo.getCategoriaId(),
                        tipoActivo.getNombre(),
                        tipoActivo.getDescripcion(),
                        tipoActivo.getColor(),
                        tipoActivo.getIcono())
                : null;

        ActivoResponse.UbicacionInfo ubicacionInfo = ubicacion != null
                ? new ActivoResponse.UbicacionInfo(
                        ubicacion.getId(),
                        ubicacion.getCodigo(),
                        ubicacion.getNombre())
                : null;

        ActivoResponse.EstadoOperativoInfo estadoOperativoInfo = estadoOperativo != null
                ? new ActivoResponse.EstadoOperativoInfo(
                        estadoOperativo.getId(),
                        estadoOperativo.getCodigo(),
                        estadoOperativo.getNombre(),
                        estadoOperativo.getDescripcion(),
                        estadoOperativo.getColor())
                : null;

        return new ActivoResponse(
                domain.getId(),
                domain.getCodigo(),
                domain.getCodigoAlternativo(),
                domain.getNombre(),
                domain.getDescripcion(),
                tipoActivoInfo,
                ubicacionInfo,
                estadoOperativoInfo,
                domain.getFechaAdquisicion(),
                domain.getUrlImagen(),
                domain.getActivo(),
                AuditoriaMapper.from(domain));
    }

    private Boolean resolveActivo(Boolean value) {
        return value != null ? value : Boolean.TRUE;
    }

    private void requireTipoActivoExists(UUID tipoActivoId) {
        if (!tipoActivoRepository.existsById(tipoActivoId)) {
            throw new ResourceNotFoundException("Tipo de activo", tipoActivoId);
        }
    }

    private void requireUbicacionExists(UUID ubicacionId) {
        if (ubicacionId != null && !ubicacionRepository.existsById(ubicacionId)) {
            throw new ResourceNotFoundException("Ubicación", ubicacionId);
        }
    }

    private void validateUniqueCodigoForCreate(String codigo) {
        if (activoRepository.existsByCodigoIgnoreCase(codigo)) {
            throw new ConflictException(
                    "ACTIVO_ALREADY_EXISTS",
                    "Ya existe un activo con el código '%s'".formatted(codigo));
        }
    }

    private void validateUniqueCodigoForUpdate(String codigo, UUID currentId) {
        if (activoRepository.existsByCodigoIgnoreCaseAndIdNot(codigo, currentId)) {
            throw new ConflictException(
                    "ACTIVO_ALREADY_EXISTS",
                    "Ya existe otro activo con el código '%s'".formatted(codigo));
        }
    }

    private String requireNormalizedCodigo(String value) {
        String normalized = StringUtils.normalize(value);

        if (normalized == null
                || normalized.length() < CODIGO_MIN_LENGTH
                || normalized.length() > CODIGO_MAX_LENGTH) {
            throw new BusinessException(
                    "INVALID_ACTIVO_CODIGO",
                    "El código debe tener entre %d y %d caracteres"
                            .formatted(CODIGO_MIN_LENGTH, CODIGO_MAX_LENGTH));
        }

        return normalized;
    }

    private String normalizeCodigoAlternativo(String value) {
        String normalized = StringUtils.normalize(value);

        if (normalized != null && normalized.length() > CODIGO_ALTERNATIVO_MAX_LENGTH) {
            throw new BusinessException(
                    "INVALID_ACTIVO_CODIGO_ALTERNATIVO",
                    "El código alternativo no puede superar los %d caracteres"
                            .formatted(CODIGO_ALTERNATIVO_MAX_LENGTH));
        }

        return normalized;
    }

    private String requireNormalizedNombre(String value) {
        String normalized = StringUtils.normalize(value);

        if (normalized == null
                || normalized.length() < NOMBRE_MIN_LENGTH
                || normalized.length() > NOMBRE_MAX_LENGTH) {
            throw new BusinessException(
                    "INVALID_ACTIVO_NOMBRE",
                    "El nombre debe tener entre %d y %d caracteres"
                            .formatted(NOMBRE_MIN_LENGTH, NOMBRE_MAX_LENGTH));
        }

        return normalized;
    }

    private String normalizeDescripcion(String value) {
        String normalized = StringUtils.normalize(value);

        if (normalized != null && normalized.length() > DESCRIPCION_MAX_LENGTH) {
            throw new BusinessException(
                    "INVALID_ACTIVO_DESCRIPCION",
                    "La descripción no puede superar los %d caracteres"
                            .formatted(DESCRIPCION_MAX_LENGTH));
        }

        return normalized;
    }

    /** Estado inicial del activo: el predeterminado del catálogo de su tipo. */
    private UUID resolveEstadoPredeterminado(UUID tipoActivoId) {
        return tipoActivoEstadoRepository.findByTipoActivoIdAndPredeterminadoTrue(tipoActivoId)
                .map(TipoActivoEstado::getEstadoOperativoId)
                .orElseThrow(() -> new BusinessException(
                        "ESTADO_OPERATIVO_PREDETERMINADO_NO_CONFIGURADO",
                        "El tipo de activo no tiene un estado operativo predeterminado configurado"));
    }

    /** Todo estado asignado debe pertenecer al catálogo del tipo de activo. */
    private void validarEstadoParaTipo(UUID tipoActivoId, UUID estadoOperativoId) {
        if (!tipoActivoEstadoRepository.existsByTipoActivoIdAndEstadoOperativoId(
                tipoActivoId, estadoOperativoId)) {
            throw new BusinessException(
                    "ESTADO_OPERATIVO_NO_PERMITIDO_PARA_TIPO",
                    "El estado operativo no está permitido para el tipo de activo indicado");
        }
    }
}
