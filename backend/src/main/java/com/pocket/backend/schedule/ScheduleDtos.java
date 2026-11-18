package com.pocket.backend.schedule;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;

public final class ScheduleDtos {

    private ScheduleDtos() {
    }

    public record ScheduleRequest(
            @NotBlank(message = "Title is required") @Size(max = 200) String title,
            ScheduleKind kind,
            @NotNull(message = "Pick a day") DayOfWeek dayOfWeek,
            @NotNull(message = "Start time is required") LocalTime startTime,
            @NotNull(message = "End time is required") LocalTime endTime,
            @Size(max = 200) String location,
            @Size(max = 5000) String notes,
            LocalDate validFrom,
            LocalDate validUntil
    ) {
    }

    public record ScheduleResponse(
            Long id,
            String title,
            ScheduleKind kind,
            DayOfWeek dayOfWeek,
            LocalTime startTime,
            LocalTime endTime,
            String location,
            String notes,
            LocalDate validFrom,
            LocalDate validUntil
    ) {
        static ScheduleResponse from(ScheduleEntry e) {
            return new ScheduleResponse(e.getId(), e.getTitle(), e.getKind(), e.getDayOfWeek(),
                    e.getStartTime(), e.getEndTime(), e.getLocation(), e.getNotes(),
                    e.getValidFrom(), e.getValidUntil());
        }
    }
}
