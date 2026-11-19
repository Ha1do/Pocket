package com.pocket.backend.study;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;

public final class StudyDtos {

    private StudyDtos() {
    }

    public record SubjectRequest(
            @NotBlank(message = "Name is required") @Size(max = 200) String name,
            @Size(max = 30) String code,
            Subject.Grading grading,
            @Min(value = 1, message = "Must be at least 1") @Max(1000) Integer creditPoints,
            @Min(value = 0, message = "Can't be negative") Integer creditMin,
            @Min(value = 0, message = "Can't be negative") @Max(1000) Integer examPoints,
            @Min(value = 0, message = "Can't be negative") @Max(99) Integer absenceLimit,
            @Size(max = 5000) String notes
    ) {
    }

    public record SubjectResponse(
            Long id,
            String name,
            String code,
            Subject.Grading grading,
            int creditPoints,
            Integer creditMin,
            int examPoints,
            int absenceLimit,
            String notes
    ) {
        static SubjectResponse from(Subject s) {
            return new SubjectResponse(s.getId(), s.getName(), s.getCode(), s.getGrading(),
                    s.getCreditPoints(), s.getCreditMin(), s.getExamPoints(), s.getAbsenceLimit(), s.getNotes());
        }
    }

    public record AssessmentRequest(
            @NotNull(message = "Pick a subject") Long subjectId,
            @NotBlank(message = "Title is required") @Size(max = 200) String title,
            Assessment.Kind kind,
            Assessment.Part part,
            Long classEntryId,
            Boolean atClass,
            LocalDate dueDate,
            LocalTime dueTime,
            @DecimalMin(value = "0", message = "Can't be negative") @DecimalMax("9999") BigDecimal maxPoints,
            @DecimalMin(value = "0", message = "Can't be negative") @DecimalMax("9999") BigDecimal points,
            Boolean completed,
            @Size(max = 5000) String notes
    ) {
    }

    public record CompletedRequest(@NotNull Boolean completed) {
    }

    public record AssessmentResponse(
            Long id,
            Long subjectId,
            String title,
            Assessment.Kind kind,
            Assessment.Part part,
            Long classEntryId,
            boolean atClass,
            LocalDate dueDate,
            LocalTime dueTime,
            BigDecimal maxPoints,
            BigDecimal points,
            Instant completedAt,
            String notes
    ) {
        static AssessmentResponse from(Assessment a) {
            return new AssessmentResponse(a.getId(), a.getSubjectId(), a.getTitle(), a.getKind(), a.getPart(),
                    a.getClassEntryId(), a.isAtClass(), a.getDueDate(), a.getDueTime(),
                    a.getMaxPoints(), a.getPoints(), a.getCompletedAt(), a.getNotes());
        }
    }

    public record SemesterRequest(
            @NotNull(message = "Pick the first day of week 1") LocalDate startDate,
            @Min(value = 1, message = "At least 1 week") @Max(value = 52, message = "At most 52 weeks") int weeks
    ) {
    }

    public record SemesterResponse(LocalDate startDate, int weeks, LocalDate endDate) {
        static SemesterResponse from(Semester s) {
            return new SemesterResponse(s.getStartDate(), s.getWeeks(), s.getEndDate());
        }
    }

    public record AbsenceRequest(
            @NotNull(message = "Pick a subject") Long subjectId,
            @NotNull(message = "Pick a date") LocalDate date,
            @Size(max = 200) String note
    ) {
    }

    public record AbsenceResponse(Long id, Long subjectId, LocalDate date, String note) {
        static AbsenceResponse from(Absence a) {
            return new AbsenceResponse(a.getId(), a.getSubjectId(), a.getDate(), a.getNote());
        }
    }
}
