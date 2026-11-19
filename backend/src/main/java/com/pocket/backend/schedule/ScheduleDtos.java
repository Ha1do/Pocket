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
            LocalDate validUntil,
            Long subjectId,
            ClassType classType,
            Boolean attendanceRequired
    ) {
    }

    public record CancellationRequest(@Size(max = 200) String note) {
    }

    public record CancellationResponse(Long id, Long scheduleEntryId, LocalDate date, String note) {
        static CancellationResponse from(Cancellation c) {
            return new CancellationResponse(c.getId(), c.getScheduleEntryId(), c.getDate(), c.getNote());
        }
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
            LocalDate validUntil,
            Long subjectId,
            ClassType classType,
            boolean attendanceRequired
    ) {
        static ScheduleResponse from(ScheduleEntry e) {
            return new ScheduleResponse(e.getId(), e.getTitle(), e.getKind(), e.getDayOfWeek(),
                    e.getStartTime(), e.getEndTime(), e.getLocation(), e.getNotes(),
                    e.getValidFrom(), e.getValidUntil(),
                    e.getSubjectId(), e.getClassType(), e.isAttendanceRequired());
        }
    }
}
