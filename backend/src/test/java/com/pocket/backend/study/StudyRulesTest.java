package com.pocket.backend.study;

import com.pocket.backend.common.InvalidRequestException;
import com.pocket.backend.schedule.ScheduleEntry;
import com.pocket.backend.schedule.ScheduleEntryRepository;
import com.pocket.backend.study.StudyDtos.AbsenceRequest;
import com.pocket.backend.study.StudyDtos.AssessmentRequest;
import com.pocket.backend.study.StudyDtos.AssessmentResponse;
import com.pocket.backend.study.StudyDtos.SubjectRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class StudyRulesTest {

    // 2026-11-23 is a Monday
    private static final LocalDate MONDAY = LocalDate.of(2026, 11, 23);

    private final AssessmentRepository assessments = mock(AssessmentRepository.class);
    private final SubjectRepository subjects = mock(SubjectRepository.class);
    private final ScheduleEntryRepository schedule = mock(ScheduleEntryRepository.class);
    private final AssessmentService assessmentService = new AssessmentService(assessments, subjects, schedule);

    private Subject subject;
    private ScheduleEntry mondayExercise;

    @BeforeEach
    void setUp() {
        subject = withId(new Subject(), 1L);
        mondayExercise = withId(new ScheduleEntry(), 10L);
        mondayExercise.setSubjectId(1L);
        mondayExercise.setDayOfWeek(DayOfWeek.MONDAY);
        mondayExercise.setStartTime(LocalTime.of(9, 10));
        mondayExercise.setEndTime(LocalTime.of(10, 40));

        when(subjects.findById(1L)).thenReturn(Optional.of(subject));
        when(schedule.findById(10L)).thenReturn(Optional.of(mondayExercise));
        when(assessments.save(any())).thenAnswer(inv -> inv.getArgument(0));
    }

    private static <T> T withId(T entity, long id) {
        ReflectionTestUtils.setField(entity, "id", id);
        return entity;
    }

    private static SubjectRequest subjectRequest(Subject.Grading grading, Integer credit, Integer min, Integer exam) {
        return new SubjectRequest("Math", null, grading, credit, min, exam, null, null);
    }

    private static AssessmentRequest assessment(Assessment.Kind kind, Long classId, boolean atClass,
                                                LocalDate date, LocalTime time, String points, String max) {
        return new AssessmentRequest(1L, "Test 1", kind, null, classId, atClass, date, time,
                max == null ? null : new BigDecimal(max), points == null ? null : new BigDecimal(points),
                false, null);
    }

    // ---- Subject grading ----

    @Test
    void classifiedSubjectHasNoExamPartAndDefaultsTo100() {
        Subject s = new Subject();
        SubjectService.apply(s, subjectRequest(Subject.Grading.CLASSIFIED, null, null, 60));

        assertThat(s.getCreditPoints()).isEqualTo(100);
        assertThat(s.getExamPoints()).isZero();
    }

    @Test
    void splitSubjectKeepsItsPointsAndDefaultAbsenceLimit() {
        Subject s = new Subject();
        SubjectService.apply(s, subjectRequest(Subject.Grading.SPLIT, 30, 16, 70));

        assertThat(s.getCreditPoints()).isEqualTo(30);
        assertThat(s.getExamPoints()).isEqualTo(70);
        assertThat(s.getCreditMin()).isEqualTo(16);
        assertThat(s.getAbsenceLimit()).isEqualTo(3);
    }

    @Test
    void splitSubjectNeedsExamPoints() {
        assertThatThrownBy(() -> SubjectService.apply(new Subject(), subjectRequest(Subject.Grading.SPLIT, 40, null, 0)))
                .isInstanceOf(InvalidRequestException.class)
                .extracting("field").isEqualTo("examPoints");
    }

    @Test
    void creditMinimumCannotExceedCreditPoints() {
        assertThatThrownBy(() -> SubjectService.apply(new Subject(), subjectRequest(Subject.Grading.SPLIT, 40, 41, 60)))
                .isInstanceOf(InvalidRequestException.class)
                .extracting("field").isEqualTo("creditMin");
    }

    // ---- Assessments ----

    @Test
    void testAtClassTakesTheClassStartAsDeadline() {
        AssessmentResponse saved = assessmentService.create(
                assessment(Assessment.Kind.TEST, 10L, true, MONDAY, LocalTime.of(23, 59), null, "10"));

        assertThat(saved.dueDate()).isEqualTo(MONDAY);
        assertThat(saved.dueTime()).isEqualTo(LocalTime.of(9, 10));
        assertThat(saved.part()).isEqualTo(Assessment.Part.CREDIT);
    }

    @Test
    void testAtClassMustBeOnTheDayOfThatClass() {
        assertThatThrownBy(() -> assessmentService.create(
                assessment(Assessment.Kind.TEST, 10L, true, MONDAY.plusDays(1), null, null, null)))
                .isInstanceOf(InvalidRequestException.class)
                .extracting("field").isEqualTo("dueDate");
        verify(assessments, never()).save(any());
    }

    @Test
    void assignmentForAClassKeepsItsOwnDeadline() {
        LocalDate friday = MONDAY.plusDays(4);
        AssessmentResponse saved = assessmentService.create(
                assessment(Assessment.Kind.ASSIGNMENT, 10L, false, friday, LocalTime.of(23, 59), null, null));

        assertThat(saved.classEntryId()).isEqualTo(10L);
        assertThat(saved.dueDate()).isEqualTo(friday);
        assertThat(saved.dueTime()).isEqualTo(LocalTime.of(23, 59));
    }

    @Test
    void classOfAnotherSubjectIsRejected() {
        mondayExercise.setSubjectId(2L);
        assertThatThrownBy(() -> assessmentService.create(
                assessment(Assessment.Kind.TEST, 10L, false, MONDAY, null, null, null)))
                .isInstanceOf(InvalidRequestException.class)
                .extracting("field").isEqualTo("classEntryId");
    }

    @Test
    void pointsCannotExceedMaximum() {
        assertThatThrownBy(() -> assessmentService.create(
                assessment(Assessment.Kind.TEST, null, false, null, null, "11", "10")))
                .isInstanceOf(InvalidRequestException.class)
                .extracting("field").isEqualTo("points");
    }

    @Test
    void examCountsTowardsExamPartUnlessSubjectIsClassified() {
        AssessmentResponse exam = assessmentService.create(
                assessment(Assessment.Kind.EXAM, null, false, MONDAY, null, null, "60"));
        assertThat(exam.part()).isEqualTo(Assessment.Part.EXAM);

        subject.setGrading(Subject.Grading.CLASSIFIED);
        AssessmentResponse classified = assessmentService.create(
                assessment(Assessment.Kind.EXAM, null, false, MONDAY, null, null, "60"));
        assertThat(classified.part()).isEqualTo(Assessment.Part.CREDIT);
    }

    // ---- Absences ----

    @Test
    void missingTwoClassesOnTheSameDayIsOneAbsence() {
        AbsenceRepository absences = mock(AbsenceRepository.class);
        AbsenceService service = new AbsenceService(absences, subjects, mock(AttendanceRules.class));
        Absence existing = withId(new Absence(), 5L);
        existing.setSubjectId(1L);
        existing.setDate(MONDAY);
        when(subjects.existsById(1L)).thenReturn(true);
        when(absences.findBySubjectIdAndDate(1L, MONDAY)).thenReturn(Optional.of(existing));
        when(absences.save(any())).thenAnswer(inv -> inv.getArgument(0));

        var result = service.create(new AbsenceRequest(1L, MONDAY, null));

        assertThat(result.id()).isEqualTo(5L);
    }
}
