package com.pocket.backend.study;

import com.pocket.backend.schedule.CancellationRepository;
import com.pocket.backend.schedule.ScheduleEntry;
import com.pocket.backend.schedule.ScheduleEntryRepository;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.util.List;

/** Rules shared by absences and cancelled classes. */
@Component
public class AttendanceRules {

    private final ScheduleEntryRepository schedule;
    private final CancellationRepository cancellations;

    public AttendanceRules(ScheduleEntryRepository schedule, CancellationRepository cancellations) {
        this.schedule = schedule;
        this.cancellations = cancellations;
    }

    /**
     * True when the subject had classes that day and every one of them was cancelled:
     * there was nothing to attend, so there can't be an absence.
     */
    public boolean allClassesCancelled(Long subjectId, LocalDate date) {
        List<Long> ids = schedule.findBySubjectId(subjectId).stream()
                .filter(entry -> entry.occursOn(date))
                .map(ScheduleEntry::getId)
                .toList();
        return !ids.isEmpty() && cancellations.countByScheduleEntryIdInAndDate(ids, date) == ids.size();
    }
}
