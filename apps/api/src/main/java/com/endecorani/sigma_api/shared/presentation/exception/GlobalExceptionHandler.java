package com.endecorani.sigma_api.shared.presentation.exception;

import com.endecorani.sigma_api.shared.application.response.ApiErrorResponse;

import com.endecorani.sigma_api.shared.application.response.FieldValidationError;

import com.endecorani.sigma_api.shared.domain.exception.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.core.PropertyReferenceException;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

import java.sql.SQLException;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final String KEYCLOAK_UNAVAILABLE_CODE = "KEYCLOAK_UNAVAILABLE";
    private static final String VALIDATION_ERROR_CODE = "VALIDATION_ERROR";
    private static final String REDACTED = "[REDACTED]";
    private static final Pattern SENSITIVE_FIELD = Pattern.compile("(?i)password|token|secret");

    @ExceptionHandler({
            ResourceNotFoundException.class,
            org.springframework.web.servlet.resource.NoResourceFoundException.class
    })
    public ResponseEntity<ApiErrorResponse> handleNotFound(
            Exception exception,
            HttpServletRequest request
    ) {
        String code = (exception instanceof ResourceNotFoundException rnfe) ? rnfe.getCode() : "RESOURCE_NOT_FOUND";
        return buildResponse(
                HttpStatus.NOT_FOUND,
                code,
                exception.getMessage(),
                request.getRequestURI()
        );
    }

    @ExceptionHandler(ConflictException.class)
    public ResponseEntity<ApiErrorResponse> handleConflict(
            ConflictException exception,
            HttpServletRequest request
    ) {
        return buildResponse(
                HttpStatus.CONFLICT,
                exception.getCode(),
                exception.getMessage(),
                request.getRequestURI()
        );
    }

    @ExceptionHandler(BusinessException.class)
    public ResponseEntity<ApiErrorResponse> handleBusiness(
            BusinessException exception,
            HttpServletRequest request
    ) {
        // REQ-SEG-006/007: el código de dominio fija el status del contrato (503 si Keycloak
        // no está disponible, 400 si la validación se detecta en la capa de aplicación).
        HttpStatus status = KEYCLOAK_UNAVAILABLE_CODE.equals(exception.getCode())
                ? HttpStatus.SERVICE_UNAVAILABLE
                : VALIDATION_ERROR_CODE.equals(exception.getCode())
                        ? HttpStatus.BAD_REQUEST
                        : HttpStatus.UNPROCESSABLE_CONTENT;
        return buildResponse(
                status,
                exception.getCode(),
                exception.getMessage(),
                request.getRequestURI()
        );
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ApiErrorResponse> handleMaxUploadSize(
            MaxUploadSizeExceededException exception,
            HttpServletRequest request
    ) {
        return buildResponse(
                HttpStatus.PAYLOAD_TOO_LARGE,
                "INVALID_IMAGE_SIZE",
                "El archivo supera el tamaño máximo permitido",
                request.getRequestURI()
        );
    }

    @ExceptionHandler({
            UnauthorizedException.class,
            org.springframework.security.core.AuthenticationException.class
    })
    public ResponseEntity<ApiErrorResponse> handleUnauthorized(
            Exception exception,
            HttpServletRequest request
    ) {
        String code = (exception instanceof UnauthorizedException ue) ? ue.getCode() : "UNAUTHORIZED";
        String message = (exception instanceof UnauthorizedException ue) ? ue.getMessage() : "No se encuentra autenticado o la sesión ha expirado";
        return buildResponse(
                HttpStatus.UNAUTHORIZED,
                code,
                message,
                request.getRequestURI()
        );
    }

    @ExceptionHandler({
            ForbiddenException.class,
            org.springframework.security.access.AccessDeniedException.class
    })
    public ResponseEntity<ApiErrorResponse> handleForbidden(
            Exception exception,
            HttpServletRequest request
    ) {
        String code = (exception instanceof ForbiddenException fe) ? fe.getCode() : "FORBIDDEN";
        String message = (exception instanceof ForbiddenException fe) ? fe.getMessage() : "No tiene permisos suficientes para acceder a este recurso";
        return buildResponse(
                HttpStatus.FORBIDDEN,
                code,
                message,
                request.getRequestURI()
        );
    }

    @ExceptionHandler(org.springframework.web.HttpRequestMethodNotSupportedException.class)
    public ResponseEntity<ApiErrorResponse> handleMethodNotAllowed(
            org.springframework.web.HttpRequestMethodNotSupportedException exception,
            HttpServletRequest request
    ) {
        return buildResponse(
                HttpStatus.METHOD_NOT_ALLOWED,
                "METHOD_NOT_ALLOWED",
                "El método HTTP '%s' no está permitido para este endpoint".formatted(exception.getMethod()),
                request.getRequestURI()
        );
    }

    @ExceptionHandler(DomainException.class)
    public ResponseEntity<ApiErrorResponse> handleDomain(
            DomainException exception,
            HttpServletRequest request
    ) {
        return buildResponse(
                HttpStatus.BAD_REQUEST,
                exception.getCode(),
                exception.getMessage(),
                request.getRequestURI()
        );
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ApiErrorResponse> handleValidation(
            MethodArgumentNotValidException exception,
            HttpServletRequest request
    ) {

        List<FieldValidationError> errors = exception
                .getBindingResult()
                .getFieldErrors()
                .stream()
                .map(this::mapFieldError)
                .toList();

        ApiErrorResponse response =
                ApiErrorResponse.validation(
                        HttpStatus.BAD_REQUEST.value(),
                        HttpStatus.BAD_REQUEST.getReasonPhrase(),
                        resolveValidationCode(errors),
                        "Existen errores de validación",
                        request.getRequestURI(),
                        errors
                );

        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(response);

    }

    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ApiErrorResponse> handleConstraintViolation(
            ConstraintViolationException exception,
            HttpServletRequest request
    ) {

        List<FieldValidationError> errors = exception
                .getConstraintViolations()
                .stream()
                .map(violation -> {
                    String field = violation.getPropertyPath().toString();
                    return new FieldValidationError(
                            field,
                            violation.getMessage(),
                            sanitizeRejectedValue(field, violation.getInvalidValue())
                    );
                })
                .toList();

        ApiErrorResponse response =
                ApiErrorResponse.validation(
                        HttpStatus.BAD_REQUEST.value(),
                        HttpStatus.BAD_REQUEST.getReasonPhrase(),
                        "CONSTRAINT_VIOLATION",
                        "Existen parámetros inválidos",
                        request.getRequestURI(),
                        errors
                );

        return ResponseEntity
                .status(HttpStatus.BAD_REQUEST)
                .body(response);

    }

    @ExceptionHandler({
            MethodArgumentTypeMismatchException.class,
            MissingServletRequestParameterException.class,
            HttpMessageNotReadableException.class
    })
    public ResponseEntity<ApiErrorResponse> handleBadRequest(
            Exception exception,
            HttpServletRequest request
    ) {
        return buildResponse(
                HttpStatus.BAD_REQUEST,
                "BAD_REQUEST",
                resolveBadRequestMessage(exception),
                request.getRequestURI()
        );
    }

    /** REQ-MANT-030: los controllers de mantenimientos lanzan INVALID_PAGE_SIZE antes del clamp global. */
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ApiErrorResponse> handleIllegalArgument(
            IllegalArgumentException exception,
            HttpServletRequest request
    ) {
        boolean invalidPageSize = com.endecorani.sigma_api.shared.application.pagination.PageRequestDto.INVALID_PAGE_SIZE_CODE
                .equals(exception.getMessage());
        // REQ-MANT-015: el parser de filtros del reporte usa su propio código de contrato.
        boolean invalidFilterValue = com.endecorani.sigma_api.modules.mantenimientos.application.dto.programacion.request.ReporteSeguimientoFiltros.INVALID_FILTER_VALUE_CODE
                .equals(exception.getMessage());
        String code = invalidPageSize
                ? com.endecorani.sigma_api.shared.application.pagination.PageRequestDto.INVALID_PAGE_SIZE_CODE
                : invalidFilterValue
                        ? com.endecorani.sigma_api.modules.mantenimientos.application.dto.programacion.request.ReporteSeguimientoFiltros.INVALID_FILTER_VALUE_CODE
                        : "BAD_REQUEST";
        return buildResponse(
                HttpStatus.BAD_REQUEST,
                code,
                resolveBadRequestMessage(exception),
                request.getRequestURI()
        );
    }

    /**
     * Un {@link IllegalStateException} que llega hasta la capa web es un fallo interno
     * (configuración, estado inconsistente, etc.). Se registra con su detalle para
     * diagnóstico pero la respuesta al cliente nunca expone ese detalle.
     */
    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<ApiErrorResponse> handleIllegalState(
            IllegalStateException exception,
            HttpServletRequest request
    ) {
        log.error("Estado inválido inesperado en {}", request.getRequestURI(), exception);
        return buildResponse(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "INTERNAL_SERVER_ERROR",
                "Ocurrió un error interno en el servidor",
                request.getRequestURI()
        );
    }

    @ExceptionHandler(PropertyReferenceException.class)
    public ResponseEntity<ApiErrorResponse> handleInvalidSortProperty(
            PropertyReferenceException exception,
            HttpServletRequest request
    ) {
        return buildResponse(
                HttpStatus.BAD_REQUEST,
                "INVALID_SORT_FIELD",
                "El campo de ordenación '%s' no es válido"
                        .formatted(exception.getPropertyName()),
                request.getRequestURI()
        );
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiErrorResponse> handleDataIntegrity(
            DataIntegrityViolationException exception,
            HttpServletRequest request
    ) {

        log.warn(
                "Violación de integridad de datos en {}",
                request.getRequestURI(),
                exception
        );

        // REQ-MANT-010: la violación del índice parcial de programación activa
        // se reporta con el código de dominio acordado, no con el genérico.
        if (esProgramacionActivaDuplicada(exception)) {
            return buildResponse(
                    HttpStatus.CONFLICT,
                    "PROGRAMACION_ACTIVA_DUPLICADA",
                    "Ya existe una programación de mantenimiento activa para esta asignación del activo al plan",
                    request.getRequestURI()
            );
        }

        if (esViolacionLlaveForaneaEnBorrado(exception, request)) {
            return buildResponse(
                    HttpStatus.CONFLICT,
                    "RESOURCE_IN_USE",
                    "No se puede eliminar este registro porque tiene registros asociados en otro módulo.",
                    request.getRequestURI()
            );
        }

        return buildResponse(
                HttpStatus.CONFLICT,
                "DATA_INTEGRITY_VIOLATION",
                "La operación viola una restricción de integridad de datos",
                request.getRequestURI()
        );

    }

    private boolean esProgramacionActivaDuplicada(DataIntegrityViolationException exception) {
        Throwable cause = exception.getMostSpecificCause();
        String detail = cause != null && cause.getMessage() != null ? cause.getMessage() : "";
        return detail.contains("uq_programacion_activa_por_plan_activo");
    }

    private boolean esViolacionLlaveForaneaEnBorrado(
            DataIntegrityViolationException exception,
            HttpServletRequest request
    ) {
        if (request == null || !HttpMethod.DELETE.matches(request.getMethod())) {
            return false;
        }
        Throwable cause = exception;
        while (cause != null) {
            if (cause instanceof SQLException sqlEx && "23503".equals(sqlEx.getSQLState())) {
                return true;
            }
            String message = cause.getMessage();
            if (message != null) {
                String normalized = message.toLowerCase(Locale.ROOT);
                if (normalized.contains("violates foreign key constraint")
                        || normalized.contains("is still referenced")
                        || normalized.contains("foreign key constraint fails")) {
                    return true;
                }
            }
            cause = cause.getCause();
        }
        return false;
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiErrorResponse> handleUnexpected(
            Exception exception,
            HttpServletRequest request
    ) {
        log.error(
                "Error inesperado en {}",
                request.getRequestURI(),
                exception
        );
        return buildResponse(
                HttpStatus.INTERNAL_SERVER_ERROR,
                "INTERNAL_SERVER_ERROR",
                "Ocurrió un error interno en el servidor",
                request.getRequestURI()
        );

    }

    /** REQ-MANT-030: el constraint {@code @Max} del campo size se traduce al código del contrato. */
    private String resolveValidationCode(List<FieldValidationError> errors) {
        boolean invalidPageSize = errors.stream().anyMatch(error ->
                "size".equals(error.field())
                        && error.rejectedValue() instanceof Number number
                        && number.intValue() > com.endecorani.sigma_api.shared.util.ApiConstants.MAX_PAGE_SIZE);
        return invalidPageSize ? "INVALID_PAGE_SIZE" : "VALIDATION_ERROR";
    }

    private FieldValidationError mapFieldError(
            FieldError error
    ) {
        return new FieldValidationError(
                error.getField(),
                error.getDefaultMessage(),
                sanitizeRejectedValue(error.getField(), error.getRejectedValue())
        );
    }

    /**
     * REQ-SEG-005: los errores 400 no devuelven valores rechazados de campos sensibles
     * (password/token/secret), ni cadenas que los contengan.
     */
    private static Object sanitizeRejectedValue(String field, Object rejectedValue) {
        if (field != null && SENSITIVE_FIELD.matcher(field).find()) {
            return REDACTED;
        }
        if (rejectedValue instanceof CharSequence text && SENSITIVE_FIELD.matcher(text).find()) {
            return REDACTED;
        }
        return rejectedValue;
    }

    private ResponseEntity<ApiErrorResponse> buildResponse(
            HttpStatus status,
            String code,
            String message,
            String path
    ) {
        ApiErrorResponse response = ApiErrorResponse.of(
                status.value(),
                status.getReasonPhrase(),
                code,
                message,
                path
        );

        return ResponseEntity
                .status(status)
                .body(response);
    }

    private String resolveBadRequestMessage(
            Exception exception
    ) {

        if (exception instanceof MethodArgumentTypeMismatchException mismatch) {
            return "El parámetro '%s' tiene un valor inválido"
                    .formatted(mismatch.getName());
        }

        if (exception instanceof MissingServletRequestParameterException missing) {
            return "El parámetro '%s' es obligatorio"
                    .formatted(missing.getParameterName());
        }

        if (exception instanceof HttpMessageNotReadableException) {
            return "El cuerpo de la solicitud tiene un formato inválido";
        }

        if (exception instanceof IllegalArgumentException
                && exception.getMessage() != null && !exception.getMessage().isBlank()) {
            return exception.getMessage();
        }

        return "La solicitud contiene datos inválidos";
    }
}
