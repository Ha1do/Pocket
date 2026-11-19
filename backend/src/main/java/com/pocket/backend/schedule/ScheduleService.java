package com.pocket.backend.schedule;

import com.pocket.backend.common.InvalidRequestException;
import com.pocket.backend.common.NotFoundException;
import com.pocket.backend.schedule.ScheduleDtos.CancellationResponse;
import com.pocket.backend.schedule.ScheduleDtos.ScheduleRequest;
import com.pocket.backend.schedule.ScheduleDtos.ScheduleResponse;
import com.pocket.backend.study.AbsenceRepository;
import com.pocket.backend.study.AttendanceRules;
import com.pocket.backend.study.SemesterRepository;
import com.pocket.backend.study.SubjectRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;

import static com.pocket.backend.common.Text.blankToNull;

@Service
@Transactional
public class ScheduleService {

    private final ScheduleEntryRepository repository;
    private final CancellationRepository cancellations;
    private final SubjectRepository subjects;
    private final SemesterRepository semesters;
    private final AbsenceRepository absences;
    private final AttendanceRules attendance;

    public ScheduleService(ScheduleEntryRepository repository, CancellationRepository cancellations,
                           SubjectRepository subjects, SemesterRepository semesters,
                           AbsenceRepository absences, AttendanceRules attendance) {
        this.repository = repository;
        this.cancellations = cancellations;
        this.subjects = subjects;
        this.semesters = semesters;
        this.absences = absences;
        this.attendance = attendance;
    }

    @Transactional(readOnly = true)
    public List<ScheduleResponse> findAll() {
        return repository.findAll().stream()
                .sorted(Comparator.comparing(ScheduleEntry::getDayOfWeek)
                        .thenComparing(ScheduleEntry::getStartTime))
                .map(ScheduleResponse::from)
                .toList();
    }

    public ScheduleResponse create(ScheduleRequest request) {
        ScheduleEntry entry = new ScheduleEntry();
        apply(entry, request);
        return ScheduleResponse.from(repository.save(entry));
    }

    public ScheduleResponse update(Long id, ScheduleRequest request) {
        ScheduleEntry entry = load(id);
        apply(entry, request);
        return ScheduleResponse.from(entry);
    }

    public void delete(Long id) {
        repository.delete(load(id));
    }

    // ---- Cancelled occurrences ----

    @Transactional(readOnly = true)
    public List<CancellationResponse> findCancellations() {
        return cancellations.findAll(Sort.by("date")).stream().map(CancellationResponse::from).toList();
    }

    /**
     * Skips one occurrence ("no class on Monday"). Idempotent. If that leaves the subject
     * with no class that day, an absence marked for that day no longer makes sense and is removed.
     */
    public CancellationResponse cancel(Long entryId, LocalDate date, String note) {
        ScheduleEntry entry = load(entryId);
        if (!entry.occursOn(date)) {
            throw new InvalidRequestException("date", "It doesn't take place on that day");
        }
        Cancellation cancellation = cancellations.findByScheduleEntryIdAndDate(entryId, date)
                .orElseGet(() -> {
                    Cancellation created = new Cancellation();
                    created.setScheduleEntryId(entryId);
                    created.setDate(date);
                    return created;
                });
        cancellation.setNote(blankToNull(note));
        Cancellation saved = cancellations.save(cancellation);

        if (entry.getSubjectId() != null && attendance.allClassesCancelled(entry.getSubjectId(), date)) {
            absences.findBySubjectIdAndDate(entry.getSubjectId(), date).ifPresent(absences::delete);
        }
        return CancellationResponse.from(saved);
    }

    public void restore(Long entryId, LocalDate date) {
        cancellations.findByScheduleEntryIdAndDate(entryId, date).ifPresent(cancellations::delete);
    }

    private ScheduleEntry load(Long id) {
        return repository.findById(id).orElseThrow(() -> new NotFoundException("Schedule entry", id));
    }

    private void apply(ScheduleEntry entry, ScheduleRequest r) {
        if (!r.endTime().isAfter(r.startTime())) {
            throw new InvalidRequestException("endTime", "End time must be after start time");
        }
        if (r.validFrom() != null && r.validUntil() != null && r.validUntil().isBefore(r.validFrom())) {
            throw new InvalidRequestException("validUntil", "End of the period must be after its start");
        }
        entry.setTitle(r.title().strip());
        entry.setKind(r.kind() != null ? r.kind() : ScheduleKind.CLASS);
        entry.setDayOfWeek(r.dayOfWeek());
        entry.setStartTime(r.startTime());
        entry.setEndTime(r.endTime());
        entry.setLocation(blankToNull(r.location()));
        entry.setNotes(blankToNull(r.notes()));
        entry.setValidFrom(r.validFrom());
        entry.setValidUntil(r.validUntil());

        if (r.subjectId() != null) {
            if (!subjects.existsById(r.subjectId())) {
                throw new InvalidRequestException("subjectId", "Subject not found");
            }
            entry.setKind(ScheduleKind.CLASS);
            entry.setSubjectId(r.subjectId());
            entry.setClassType(r.classType());
            entry.setAttendanceRequired(Boolean.TRUE.equals(r.attendanceRequired()));
            // Classes of a subject only run during the semester, unless a period was given explicitly
            if (r.validFrom() == null && r.validUntil() == null) {
                semesters.findFirstByOrderByIdAsc().ifPresent(s -> {
                    entry.setValidFrom(s.getStartDate());
                    entry.setValidUntil(s.getEndDate());
                });
            }
        } else {
            entry.setSubjectId(null);
            entry.setClassType(null);
            entry.setAttendanceRequired(false);
        }
    }
}
