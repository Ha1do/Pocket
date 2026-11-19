package com.pocket.backend.study;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface SemesterRepository extends JpaRepository<Semester, Long> {
    /** There is at most one semester row. */
    Optional<Semester> findFirstByOrderByIdAsc();
}
