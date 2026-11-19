package com.pocket.backend.study;

import com.pocket.backend.common.InvalidRequestException;
import com.pocket.backend.schedule.ClassType;
import com.pocket.backend.schedule.ScheduleEntry;
import com.pocket.backend.schedule.ScheduleEntryRepository;
import com.pocket.backend.schedule.ScheduleKind;
import com.pocket.backend.study.IcsParser.WeeklyClass;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

/**
 * Imports weekly classes from a timetable .ics: creates the subjects (matched by code, then by name)
 * and their classes. Re-importing the same file does not duplicate anything.
 */
@Service
@Transactional
public class ScheduleImportService {

    public enum Status { NEW, DUPLICATE }

    public record ImportItem(
            String subjectName,
            String subjectCode,
            boolean newSubject,
            String typeLabel,
            ClassType classType,
            DayOfWeek dayOfWeek,
            LocalTime startTime,
            LocalTime endTime,
            String location,
            LocalDate validFrom,
            LocalDate validUntil,
            Status status
    ) {
    }

    public record ImportResult(
            List<ImportItem> items,
            int newSubjects,
            int newClasses,
            int duplicates,
            int skippedEvents,
            /** Classes without a subject (old manual/demo entries) that "replace" would remove. */
            int unlinkedClasses,
            boolean applied
    ) {
    }

    private final SubjectRepository subjects;
    private final ScheduleEntryRepository schedule;

    public ScheduleImportService(SubjectRepository subjects, ScheduleEntryRepository schedule) {
        this.subjects = subjects;
        this.schedule = schedule;
    }

    /**
     * @param apply           false = preview only, nothing is saved
     * @param removeUnlinked  also delete classes that have no subject (e.g. typed in by hand before)
     */
    public ImportResult importIcs(String ics, boolean apply, boolean removeUnlinked) {
        if (ics == null || !ics.contains("BEGIN:VCALENDAR")) {
            throw new InvalidRequestException("file", "This is not an iCalendar (.ics) file");
        }
        IcsParser.Result parsed = IcsParser.parse(ics);
        if (parsed.classes().isEmpty()) {
            throw new InvalidRequestException("file", "No weekly classes found in the file");
        }

        List<Subject> existingSubjects = subjects.findAll();
        List<ScheduleEntry> existingEntries = schedule.findAll();
        List<ScheduleEntry> unlinked = existingEntries.stream()
                .filter(e -> e.getKind() == ScheduleKind.CLASS && e.getSubjectId() == null)
                .toList();

        // Subjects created in this run, by their key, so two classes of one subject share it
        Map<String, Subject> created = new LinkedHashMap<>();
        List<ImportItem> items = new ArrayList<>();
        int newClasses = 0;
        int duplicates = 0;

        List<WeeklyClass> classes = parsed.classes().stream()
                .sorted(Comparator.comparing(WeeklyClass::dayOfWeek).thenComparing(WeeklyClass::startTime))
                .toList();

        for (WeeklyClass c : classes) {
            Optional<Subject> existing = findSubject(existingSubjects, c);
            boolean newSubject = existing.isEmpty();
            Subject subject = existing.orElseGet(() -> created.computeIfAbsent(key(c), k -> newSubject(c)));

            boolean duplicate = existing.isPresent() && existingEntries.stream().anyMatch(e ->
                    Objects.equals(e.getSubjectId(), subject.getId())
                            && e.getDayOfWeek() == c.dayOfWeek()
                            && e.getStartTime().equals(c.startTime()));

            items.add(new ImportItem(c.subjectName(), c.subjectCode(), newSubject, c.typeLabel(), c.classType(),
                    c.dayOfWeek(), c.startTime(), c.endTime(), c.location(), c.validFrom(), c.validUntil(),
                    duplicate ? Status.DUPLICATE : Status.NEW));
            if (duplicate) {
                duplicates++;
                continue;
            }
            newClasses++;

            if (apply) {
                if (subject.getId() == null) {
                    subjects.save(subject);
                }
                schedule.save(toEntry(c, subject));
            }
        }

        if (apply && removeUnlinked) {
            schedule.deleteAll(unlinked);
        }
        return new ImportResult(items, created.size(), newClasses, duplicates, parsed.skippedEvents(),
                unlinked.size(), apply);
    }

    private static Optional<Subject> findSubject(List<Subject> all, WeeklyClass c) {
        if (c.subjectCode() != null) {
            Optional<Subject> byCode = all.stream().filter(s -> c.subjectCode().equalsIgnoreCase(s.getCode())).findFirst();
            if (byCode.isPresent()) return byCode;
        }
        return all.stream().filter(s -> s.getName().equalsIgnoreCase(c.subjectName())).findFirst();
    }

    private static String key(WeeklyClass c) {
        return c.subjectCode() != null ? "code:" + c.subjectCode().toLowerCase() : "name:" + c.subjectName().toLowerCase();
    }

    private static Subject newSubject(WeeklyClass c) {
        Subject s = new Subject();
        s.setName(c.subjectName());
        s.setCode(c.subjectCode());
        return s; // grading 40/60 and 3 absences by default, editable afterwards
    }

    private static ScheduleEntry toEntry(WeeklyClass c, Subject subject) {
        ScheduleEntry e = new ScheduleEntry();
        e.setTitle(subject.getName());
        e.setKind(ScheduleKind.CLASS);
        e.setSubjectId(subject.getId());
        e.setClassType(c.classType());
        // Exercises and seminars are compulsory, lectures are not; can be changed per class
        e.setAttendanceRequired(c.classType() == ClassType.EXERCISE);
        e.setDayOfWeek(c.dayOfWeek());
        e.setStartTime(c.startTime());
        e.setEndTime(c.endTime());
        e.setLocation(c.location());
        String notes = String.join("\n", java.util.stream.Stream.of(c.typeLabel(), c.description())
                .filter(Objects::nonNull).toList());
        e.setNotes(notes.isEmpty() ? null : notes);
        e.setValidFrom(c.validFrom());
        e.setValidUntil(c.validUntil());
        return e;
    }
}
