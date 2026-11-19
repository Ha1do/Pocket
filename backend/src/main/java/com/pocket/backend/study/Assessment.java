package com.pocket.backend.study;

import com.pocket.backend.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;

/** Something graded in a subject: a test, an assignment, a project or the exam itself. */
@Entity
public class Assessment extends BaseEntity {

    public enum Kind { TEST, ASSIGNMENT, PROJECT, EXAM, OTHER }

    /** Which part of the grade the points count towards. */
    public enum Part { CREDIT, EXAM }

    @Column(nullable = false)
    private Long subjectId;

    @Column(nullable = false, length = 200)
    private String title;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Kind kind = Kind.ASSIGNMENT;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Part part = Part.CREDIT;

    /** The class it belongs to (a schedule entry of the same subject). */
    private Long classEntryId;

    /** True when it takes place during that class, so the deadline is the class itself. */
    @Column(nullable = false)
    private boolean atClass;

    private LocalDate dueDate;
    private LocalTime dueTime;

    private BigDecimal maxPoints;
    private BigDecimal points;

    /** When it was handed in / written. */
    private Instant completedAt;

    private String notes;

    public void markCompleted(boolean completed) {
        if (completed && completedAt == null) {
            completedAt = Instant.now();
        } else if (!completed) {
            completedAt = null;
        }
    }

    public Long getSubjectId() { return subjectId; }
    public void setSubjectId(Long subjectId) { this.subjectId = subjectId; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public Kind getKind() { return kind; }
    public void setKind(Kind kind) { this.kind = kind; }

    public Part getPart() { return part; }
    public void setPart(Part part) { this.part = part; }

    public Long getClassEntryId() { return classEntryId; }
    public void setClassEntryId(Long classEntryId) { this.classEntryId = classEntryId; }

    public boolean isAtClass() { return atClass; }
    public void setAtClass(boolean atClass) { this.atClass = atClass; }

    public LocalDate getDueDate() { return dueDate; }
    public void setDueDate(LocalDate dueDate) { this.dueDate = dueDate; }

    public LocalTime getDueTime() { return dueTime; }
    public void setDueTime(LocalTime dueTime) { this.dueTime = dueTime; }

    public BigDecimal getMaxPoints() { return maxPoints; }
    public void setMaxPoints(BigDecimal maxPoints) { this.maxPoints = maxPoints; }

    public BigDecimal getPoints() { return points; }
    public void setPoints(BigDecimal points) { this.points = points; }

    public Instant getCompletedAt() { return completedAt; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
