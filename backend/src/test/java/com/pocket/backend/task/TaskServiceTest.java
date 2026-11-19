package com.pocket.backend.task;

import com.pocket.backend.common.InvalidRequestException;
import com.pocket.backend.task.TaskDtos.TaskRequest;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;
import java.time.LocalTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class TaskServiceTest {

    private static TaskRequest request(LocalDate planned, LocalTime start, LocalTime end, LocalDate due, LocalTime dueTime) {
        return new TaskRequest("Task", null, null, null, planned, start, end, due, dueTime, null, null);
    }

    @Test
    void acceptsTaskWithoutAnyTiming() {
        assertThatCode(() -> TaskService.validateTiming(request(null, null, null, null, null)))
                .doesNotThrowAnyException();
    }

    @Test
    void acceptsTimedBlock() {
        var r = request(LocalDate.now(), LocalTime.of(9, 0), LocalTime.of(10, 30), null, null);
        assertThatCode(() -> TaskService.validateTiming(r)).doesNotThrowAnyException();
    }

    @Test
    void rejectsStartTimeWithoutDate() {
        var r = request(null, LocalTime.of(9, 0), null, null, null);
        assertThatThrownBy(() -> TaskService.validateTiming(r))
                .isInstanceOf(InvalidRequestException.class)
                .extracting("field").isEqualTo("plannedDate");
    }

    @Test
    void rejectsEndBeforeStart() {
        var r = request(LocalDate.now(), LocalTime.of(10, 0), LocalTime.of(9, 0), null, null);
        assertThatThrownBy(() -> TaskService.validateTiming(r))
                .isInstanceOf(InvalidRequestException.class)
                .extracting("field").isEqualTo("endTime");
    }

    @Test
    void rejectsDueTimeWithoutDueDate() {
        var r = request(null, null, null, null, LocalTime.NOON);
        assertThatThrownBy(() -> TaskService.validateTiming(r))
                .isInstanceOf(InvalidRequestException.class)
                .extracting("field").isEqualTo("dueDate");
    }

    @Test
    void completingSetsAndReopeningClearsCompletedAt() {
        Task task = new Task();
        task.changeStatus(TaskStatus.DONE);
        assertThat(task.getCompletedAt()).isNotNull();

        task.changeStatus(TaskStatus.TODO);
        assertThat(task.getCompletedAt()).isNull();
    }
}
