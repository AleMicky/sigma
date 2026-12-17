package com.endecorani.sigma_api.shared.domain.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.Optional;

public interface CrudRepository<T, ID> {

    T save(T entity);

    Optional<T> findById(ID id);

    List<T> findAllById(Iterable<ID> ids);

    List<T> findAll();

    Page<T> findAll(Pageable pageable);

    boolean existsById(ID id);

    void deleteById(ID id);

    default void flush() {
        // Implementado por adaptadores JPA para confirmar operaciones pendientes en BD.
    }
}
