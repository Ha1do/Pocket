package com.pocket.backend.task;

import com.pocket.backend.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;

@Entity
public class Task extends BaseEntity {

    @Column(nullable = false, length = 200)
    private String title;

    private String notes;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TaskStatus status = TaskStatus.TODO;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TaskPriority priority = TaskPriority.MEDIUM;

    /** Day the task is planned for; together with start/end it becomes a block on the timeline. */
    private LocalDate plannedDate;
    private LocalTime startTime;
    private LocalTime endTime;

    private LocalDate dueDate;
    private LocalTime dueTime;

    private String location;

    private Instant completedAt;

    /** Set when this task is time set aside for a test or assignment. */
    private Long assessmentId;

    public void changeStatus(TaskStatus newStatus) {
        if (newStatus == TaskStatus.DONE && status != TaskStatus.DONE) {
            completedAt = Instant.now();
        } else if (newStatus != TaskStatus.DONE) {
            completedAt = null;
        }
        status = newStatus;
    }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }

    public TaskStatus getStatus() { return status; }

    public TaskPriority getPriority() { return priority; }
    public void setPriority(TaskPriority priority) { this.priority = priority; }

    public LocalDate getPlannedDate() { return plannedDate; }
    public void setPlannedDate(LocalDate plannedDate) { this.plannedDate = plannedDate; }

    public LocalTime getStartTime() { return startTime; }
    public void setStartTime(LocalTime startTime) { this.startTime = startTime; }

    public LocalTime getEndTime() { return endTime; }
    public void setEndTime(LocalTime endTime) { this.endTime = endTime; }

    public LocalDate getDueDate() { return dueDate; }
    public void setDueDate(LocalDate dueDate) { this.dueDate = dueDate; }

    public LocalTime getDueTime() { return dueTime; }
    public void setDueTime(LocalTime dueTime) { this.dueTime = dueTime; }

    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }

    public Instant getCompletedAt() { return completedAt; }

    public Long getAssessmentId() { return assessmentId; }
    public void setAssessmentId(Long assessmentId) { this.assessmentId = assessmentId; }
}
