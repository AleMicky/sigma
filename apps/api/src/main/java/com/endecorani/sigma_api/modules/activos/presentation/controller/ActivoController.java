package com.endecorani.sigma_api.modules.activos.presentation.controller;

import com.endecorani.sigma_api.config.openapi.OpenApiConfig;
import com.endecorani.sigma_api.modules.activos.application.dto.request.ActivoRequest;
import com.endecorani.sigma_api.modules.activos.application.dto.response.ActivoResumenResponse;
import com.endecorani.sigma_api.modules.activos.application.dto.request.CambiarEstadoOperativoRequest;
import com.endecorani.sigma_api.modules.activos.application.dto.request.ToggleActivoRequest;
import com.endecorani.sigma_api.modules.activos.application.dto.response.ActivoResponse;
import com.endecorani.sigma_api.modules.activos.application.service.ActivoService;
import com.endecorani.sigma_api.shared.application.pagination.PageRequestDto;
import com.endecorani.sigma_api.shared.application.pagination.PageResponse;
import com.endecorani.sigma_api.shared.application.response.ApiResponse;
import com.endecorani.sigma_api.shared.util.ApiConstants;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDate;
import java.util.UUID;

@RestController
@RequestMapping(ApiConstants.API_V1 + "/activos")
@RequiredArgsConstructor
@Tag(name = "Activos", description = "Administración de activos")
@SecurityRequirement(name = OpenApiConfig.SECURITY_SCHEME_NAME)
@PreAuthorize("isAuthenticated()")
public class ActivoController {

        private final ActivoService activoService;

        @PostMapping
        @PreAuthorize("hasRole('ADMIN')")
        @Operation(summary = "Crear un nuevo activo (solo ADMIN)")
        public ResponseEntity<ApiResponse<ActivoResponse>> create(
                        @Valid @RequestBody ActivoRequest request) {
                return ResponseEntity
                                .status(HttpStatus.CREATED)
                                .body(
                                                ApiResponse.success(
                                                                "Registro creado correctamente",
                                                                activoService.create(request)));
        }

        @PutMapping("/{id}")
        @PreAuthorize("hasRole('ADMIN')")
        @Operation(summary = "Actualizar un activo existente (solo ADMIN)")
        public ResponseEntity<ApiResponse<ActivoResponse>> update(
                        @PathVariable UUID id,
                        @Valid @RequestBody ActivoRequest request) {
                return ResponseEntity.ok(
                                ApiResponse.success(
                                                "Registro actualizado correctamente",
                                                activoService.update(id, request)));
        }

        @GetMapping("/resumen")
        @Operation(summary = "KPIs agregados de activos con los mismos filtros del listado (REQ-BIZ-006, REQ-BIZ-020)")
        public ResponseEntity<ApiResponse<ActivoResumenResponse>> resumen(
                        @RequestParam(required = false) String q,
                        @RequestParam(required = false) UUID tipoActivoId,
                        @RequestParam(required = false) UUID ubicacionId,
                        @RequestParam(required = false) Boolean activo,
                        @RequestParam(required = false) UUID estadoOperativoId,
                        @RequestParam(required = false) UUID categoriaId) {
                return ResponseEntity.ok(
                                ApiResponse.success(
                                                activoService.resumen(
                                                                q,
                                                                tipoActivoId,
                                                                ubicacionId,
                                                                activo,
                                                                estadoOperativoId,
                                                                categoriaId)));
        }

        @GetMapping("/{id}")
        @Operation(summary = "Obtener un activo por ID")
        public ResponseEntity<ApiResponse<ActivoResponse>> findById(
                        @PathVariable UUID id) {
                return ResponseEntity.ok(
                                ApiResponse.success(
                                                activoService.findById(id)));
        }

        @GetMapping
        @Operation(summary = "Listar activos con paginación y filtros opcionales (búsqueda, tipo de activo, ubicación, estado activo/inactivo)")
        public ResponseEntity<ApiResponse<PageResponse<ActivoResponse>>> findAll(
                        @RequestParam(required = false) String q,
                        @RequestParam(required = false) UUID tipoActivoId,
                        @RequestParam(required = false) UUID ubicacionId,
                        @RequestParam(required = false) Boolean activo,
                        @Valid @ModelAttribute PageRequestDto pageRequest) {
                return ResponseEntity.ok(
                                ApiResponse.success(
                                                activoService.findAll(q, tipoActivoId, ubicacionId, activo, pageRequest)));
        }

        @GetMapping("/disponibilidad")
        @Operation(summary = "Reporte de disponibilidad y estados operativos de activos con filtros y paginación")
        public ResponseEntity<ApiResponse<PageResponse<ActivoResponse>>> searchDisponibilidad(
                        @RequestParam(required = false) String q,
                        @RequestParam(required = false) UUID estadoOperativoId,
                        @RequestParam(required = false) UUID tipoActivoId,
                        @RequestParam(required = false) UUID categoriaId,
                        @RequestParam(required = false) UUID ubicacionId,
                        @RequestParam(required = false) Boolean activo,
                        @Valid @ModelAttribute PageRequestDto pageRequest) {
                return ResponseEntity.ok(
                                ApiResponse.success(
                                                activoService.searchDisponibilidad(
                                                                q,
                                                                estadoOperativoId,
                                                                tipoActivoId,
                                                                categoriaId,
                                                                ubicacionId,
                                                                activo,
                                                                pageRequest)));
        }

        @GetMapping(value = "/disponibilidad/exportar-excel", produces = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")
        @Operation(summary = "Exportar reporte de disponibilidad y estados operativos en formato Excel (.xlsx)")
        public ResponseEntity<byte[]> exportarDisponibilidadExcel(
                        @RequestParam(required = false) String q,
                        @RequestParam(required = false) UUID estadoOperativoId,
                        @RequestParam(required = false) UUID tipoActivoId,
                        @RequestParam(required = false) UUID categoriaId,
                        @RequestParam(required = false) UUID ubicacionId,
                        @RequestParam(required = false) Boolean activo) {
                byte[] excelBytes = activoService.exportarDisponibilidadExcel(
                                q, estadoOperativoId, tipoActivoId, categoriaId, ubicacionId, activo);

                HttpHeaders headers = new HttpHeaders();
                headers.setContentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"));
                headers.setContentDisposition(
                                ContentDisposition.attachment()
                                                .filename("disponibilidad-activos-" + LocalDate.now() + ".xlsx")
                                                .build());
                headers.setContentLength(excelBytes.length);

                return new ResponseEntity<>(excelBytes, headers, HttpStatus.OK);
        }

        @PostMapping(value = "/{id}/imagen", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
        @PreAuthorize("hasRole('ADMIN')")
        @Operation(summary = "Subir o reemplazar la imagen del activo (solo ADMIN)")
        public ResponseEntity<ApiResponse<ActivoResponse>> uploadImagen(
                        @PathVariable UUID id,
                        @RequestParam("file") MultipartFile file) {
                return ResponseEntity.ok(
                                ApiResponse.success(
                                                "Imagen actualizada correctamente",
                                                activoService.uploadImagen(id, file)));
        }

        @DeleteMapping("/{id}/imagen")
        @PreAuthorize("hasRole('ADMIN')")
        @Operation(summary = "Eliminar la imagen del activo (solo ADMIN)")
        public ResponseEntity<ApiResponse<ActivoResponse>> deleteImagen(
                        @PathVariable UUID id) {
                return ResponseEntity.ok(
                                ApiResponse.success(
                                                "Imagen eliminada correctamente",
                                                activoService.deleteImagen(id)));
        }

        @PatchMapping("/{id}/activo")
        @PreAuthorize("hasRole('ADMIN')")
        @Operation(summary = "Activar o desactivar un activo (solo ADMIN)")
        public ResponseEntity<ApiResponse<ActivoResponse>> toggleActivo(
                        @PathVariable UUID id,
                        @Valid @RequestBody(required = false) ToggleActivoRequest body) {
                Boolean activo = body != null ? body.activoOrDefault() : Boolean.TRUE;
                ActivoResponse response = activoService.toggleActivo(id, activo);
                String message = Boolean.TRUE.equals(response.activo())
                                ? "Activo dado de alta correctamente"
                                : "Activo dado de baja correctamente";
                return ResponseEntity.ok(
                                ApiResponse.success(message, response));
        }

        @PatchMapping("/{id}/estado-operativo")
        @PreAuthorize("hasRole('ADMIN')")
        @Operation(summary = "Cambiar el estado operativo de un activo (solo ADMIN)")
        public ResponseEntity<ApiResponse<ActivoResponse>> cambiarEstadoOperativo(
                        @PathVariable UUID id,
                        @Valid @RequestBody CambiarEstadoOperativoRequest request) {
                return ResponseEntity.ok(
                                ApiResponse.success(
                                                "Estado operativo actualizado correctamente",
                                                activoService.cambiarEstadoOperativo(id, request)));
        }

        @DeleteMapping("/{id}")
        @PreAuthorize("hasRole('ADMIN')")
        @Operation(summary = "Eliminar un activo (solo ADMIN)")
        public ResponseEntity<ApiResponse<Void>> delete(
                        @PathVariable UUID id) {
                activoService.delete(id);
                return ResponseEntity.ok(
                                ApiResponse.success(
                                                "Registro eliminado correctamente"));
        }
}
