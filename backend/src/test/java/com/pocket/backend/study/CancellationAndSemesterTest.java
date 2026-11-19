package com.pocket.backend.study;

import com.pocket.backend.common.InvalidRequestException;
import com.pocket.backend.schedule.Cancellation;
import com.pocket.backend.schedule.CancellationRepository;
import com.pocket.backend.schedule.ScheduleEntry;
import com.pocket.backend.schedule.ScheduleEntryRepository;
import com.pocket.backend.schedule.ScheduleService;
import com.pocket.backend.study.StudyDtos.AbsenceRequest;
import com.pocket.backend.study.StudyDtos.SemesterRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class CancellationAndSemesterTest {

    // Week 1 of the semester starts on Monday 2026-09-21; 2026-11-23 is the Monday of week 10
    private static final LocalDate SEMESTER_START = LocalDate.of(2026, 9, 21);
    private static final LocalDate MONDAY = LocalDate.of(2026, 11, 23);

    private final ScheduleEntryRepository schedule = mock(ScheduleEntryRepository.class);
    private final CancellationRepository cancellations = mock(CancellationRepository.class);
    private final AbsenceRepository absences = mock(AbsenceRepository.class);
    private final SubjectRepository subjects = mock(SubjectRepository.class);
    private final SemesterRepository semesters = mock(SemesterRepository.class);
    private final AttendanceRules rules = new AttendanceRules(schedule, cancellations);
    private final ScheduleService scheduleService =
            new ScheduleService(schedule, cancellations, subjects, semesters, absences, rules);

    private ScheduleEntry lecture;
    private ScheduleEntry exercise;

    @BeforeEach
    void setUp() {
        // Same subject, both on Monday: prednáška then cvičenie
        lecture = entry(10L, LocalTime.of(7, 30));
        exercise = entry(11L, LocalTime.of(9, 10));
        when(schedule.findById(10L)).thenReturn(Optional.of(lecture));
        when(schedule.findById(11L)).thenReturn(Optional.of(exercise));
        when(schedule.findBySubjectId(1L)).thenReturn(List.of(lecture, exercise));
        when(cancellations.findByScheduleEntryIdAndDate(any(), any())).thenReturn(Optional.empty());
        when(cancellations.save(any())).thenAnswer(inv -> inv.getArgument(0));
    }

    private static ScheduleEntry entry(long id, LocalTime start) {
        ScheduleEntry e = new ScheduleEntry();
        ReflectionTestUtils.setField(e, "id", id);
        e.setSubjectId(1L);
        e.setDayOfWeek(DayOfWeek.MONDAY);
        e.setStartTime(start);
        e.setEndTime(start.plusMinutes(90));
        return e;
    }

    private static Absence absenceOn(LocalDate date) {
        Absence a = new Absence();
        a.setSubjectId(1L);
        a.setDate(date);
        return a;
    }

    @Test
    void cancellingOnlyOneOfTheDaysClassesKeepsTheAbsence() {
        when(cancellations.countByScheduleEntryIdInAndDate(anyCollection(), eq(MONDAY))).thenReturn(1L);

        scheduleService.cancel(10L, MONDAY, null);

        verify(absences, never()).findBySubjectIdAndDate(any(), any());
    }

    @Test
    void cancellingAllOfTheDaysClassesRemovesTheAbsence() {
        Absence absence = absenceOn(MONDAY);
        when(cancellations.countByScheduleEntryIdInAndDate(anyCollection(), eq(MONDAY))).thenReturn(2L);
        when(absences.findBySubjectIdAndDate(1L, MONDAY)).thenReturn(Optional.of(absence));

        scheduleService.cancel(11L, MONDAY, null);

        verify(absences).delete(absence);
    }

    @Test
    void cannotCancelOnADayTheClassDoesNotTakePlace() {
        assertThatThrownBy(() -> scheduleService.cancel(10L, MONDAY.plusDays(1), null))
                .isInstanceOf(InvalidRequestException.class)
                .extracting("field").isEqualTo("date");
        verify(cancellations, never()).save(any(Cancellation.class));
    }

    @Test
    void noAbsenceOnADayWhenAllClassesWereCancelled() {
        when(subjects.existsById(1L)).thenReturn(true);
        when(cancellations.countByScheduleEntryIdInAndDate(anyCollection(), eq(MONDAY))).thenReturn(2L);
        AbsenceService service = new AbsenceService(absences, subjects, rules);

        assertThatThrownBy(() -> service.create(new AbsenceRequest(1L, MONDAY, null)))
                .isInstanceOf(InvalidRequestException.class)
                .extracting("field").isEqualTo("date");
    }

    @Test
    void semesterOfThirteenWeeksEndsOnTheLastSunday() {
        Semester s = new Semester();
        s.setStartDate(SEMESTER_START);
        s.setWeeks(13);
        assertThat(s.getEndDate()).isEqualTo(LocalDate.of(2026, 12, 20));
    }

    @Test
    void savingTheSemesterBoundsClassesWithoutOwnPeriod() {
        ScheduleEntry custom = entry(12L, LocalTime.of(12, 0));
        custom.setValidFrom(LocalDate.of(2026, 10, 1));
        custom.setValidUntil(LocalDate.of(2026, 10, 31));
        ScheduleEntry notAClass = entry(13L, LocalTime.of(18, 0));
        notAClass.setSubjectId(null);
        when(schedule.findAll()).thenReturn(List.of(lecture, custom, notAClass));
        when(semesters.findFirstByOrderByIdAsc()).thenReturn(Optional.empty());
        when(semesters.save(any())).thenAnswer(inv -> inv.getArgument(0));

        new SemesterService(semesters, schedule).save(new SemesterRequest(SEMESTER_START, 13));

        assertThat(lecture.getValidFrom()).isEqualTo(SEMESTER_START);
        assertThat(lecture.getValidUntil()).isEqualTo(LocalDate.of(2026, 12, 20));
        assertThat(custom.getValidFrom()).isEqualTo(LocalDate.of(2026, 10, 1));
        assertThat(notAClass.getValidFrom()).isNull();
    }
}
