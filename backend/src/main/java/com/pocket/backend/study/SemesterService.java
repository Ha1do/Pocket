package com.pocket.backend.study;

import com.pocket.backend.schedule.ScheduleEntry;
import com.pocket.backend.schedule.ScheduleEntryRepository;
import com.pocket.backend.study.StudyDtos.SemesterRequest;
import com.pocket.backend.study.StudyDtos.SemesterResponse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Objects;
import java.util.Optional;

@Service
@Transactional
public class SemesterService {

    private final SemesterRepository repository;
    private final ScheduleEntryRepository schedule;

    public SemesterService(SemesterRepository repository, ScheduleEntryRepository schedule) {
        this.repository = repository;
        this.schedule = schedule;
    }

    @Transactional(readOnly = true)
    public Optional<SemesterResponse> find() {
        return repository.findFirstByOrderByIdAsc().map(SemesterResponse::from);
    }

    /**
     * Saves the semester and moves the classes of subjects along with it: classes that had no
     * period, or exactly the previous semester's period, now run from the new start to the new end.
     * Classes with a custom period (e.g. a block course) are left alone.
     */
    public SemesterResponse save(SemesterRequest request) {
        Semester semester = repository.findFirstByOrderByIdAsc().orElseGet(Semester::new);
        LocalDate oldStart = semester.getStartDate();
        LocalDate oldEnd = oldStart != null ? semester.getEndDate() : null;

        semester.setStartDate(request.startDate());
        semester.setWeeks(request.weeks());
        Semester saved = repository.save(semester);

        for (ScheduleEntry entry : schedule.findAll()) {
            if (entry.getSubjectId() == null) {
                continue;
            }
            boolean noPeriod = entry.getValidFrom() == null && entry.getValidUntil() == null;
            boolean oldPeriod = oldStart != null
                    && Objects.equals(entry.getValidFrom(), oldStart)
                    && Objects.equals(entry.getValidUntil(), oldEnd);
            if (noPeriod || oldPeriod) {
                entry.setValidFrom(saved.getStartDate());
                entry.setValidUntil(saved.getEndDate());
            }
        }
        return SemesterResponse.from(saved);
    }
}
