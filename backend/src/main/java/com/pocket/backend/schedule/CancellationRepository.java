package com.pocket.backend.schedule;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.Optional;

public interface CancellationRepository extends JpaRepository<Cancellation, Long> {
    Optional<Cancellation> findByScheduleEntryIdAndDate(Long scheduleEntryId, LocalDate date);

    boolean existsByScheduleEntryIdAndDate(Long scheduleEntryId, LocalDate date);

    long countByScheduleEntryIdInAndDate(Collection<Long> scheduleEntryIds, LocalDate date);
}
