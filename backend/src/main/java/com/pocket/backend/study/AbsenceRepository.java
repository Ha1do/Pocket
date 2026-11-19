package com.pocket.backend.study;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.Optional;

public interface AbsenceRepository extends JpaRepository<Absence, Long> {
    Optional<Absence> findBySubjectIdAndDate(Long subjectId, LocalDate date);
}
