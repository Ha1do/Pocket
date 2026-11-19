package com.pocket.backend.task;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;

public final class TaskDtos {

    private TaskDtos() {
    }

    public record TaskRequest(
            @NotBlank(message = "Title is required") @Size(max = 200) String title,
            @Size(max = 5000) String notes,
            TaskStatus status,
            TaskPriority priority,
            LocalDate plannedDate,
            LocalTime startTime,
            LocalTime endTime,
            LocalDate dueDate,
            LocalTime dueTime,
            @Size(max = 200) String location,
            Long assessmentId
    ) {
    }

    public record StatusRequest(@NotNull TaskStatus status) {
    }

    public record TaskResponse(
            Long id,
            String title,
            String notes,
            TaskStatus status,
            TaskPriority priority,
            LocalDate plannedDate,
            LocalTime startTime,
            LocalTime endTime,
            LocalDate dueDate,
            LocalTime dueTime,
            String location,
            Long assessmentId,
            Instant completedAt,
            Instant createdAt,
            Instant updatedAt
    ) {
        static TaskResponse from(Task task) {
            return new TaskResponse(
                    task.getId(), task.getTitle(), task.getNotes(), task.getStatus(), task.getPriority(),
                    task.getPlannedDate(), task.getStartTime(), task.getEndTime(),
                    task.getDueDate(), task.getDueTime(), task.getLocation(), task.getAssessmentId(),
                    task.getCompletedAt(), task.getCreatedAt(), task.getUpdatedAt());
        }
    }
}
