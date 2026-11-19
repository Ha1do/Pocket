package com.pocket.backend.schedule;

import com.pocket.backend.schedule.ScheduleDtos.CancellationRequest;
import com.pocket.backend.schedule.ScheduleDtos.CancellationResponse;
import com.pocket.backend.schedule.ScheduleDtos.ScheduleRequest;
import com.pocket.backend.schedule.ScheduleDtos.ScheduleResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/schedule")
public class ScheduleController {

    private final ScheduleService service;

    public ScheduleController(ScheduleService service) {
        this.service = service;
    }

    @GetMapping
    public List<ScheduleResponse> list() {
        return service.findAll();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ScheduleResponse create(@Valid @RequestBody ScheduleRequest request) {
        return service.create(request);
    }

    @PutMapping("/{id}")
    public ScheduleResponse update(@PathVariable Long id, @Valid @RequestBody ScheduleRequest request) {
        return service.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(id);
    }

    // ---- Cancelled occurrences ("no class on this day") ----

    @GetMapping("/cancellations")
    public List<CancellationResponse> cancellations() {
        return service.findCancellations();
    }

    @PutMapping("/{id}/cancellations/{date}")
    public CancellationResponse cancel(@PathVariable Long id, @PathVariable LocalDate date,
                                       @Valid @RequestBody(required = false) CancellationRequest request) {
        return service.cancel(id, date, request != null ? request.note() : null);
    }

    @DeleteMapping("/{id}/cancellations/{date}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void restore(@PathVariable Long id, @PathVariable LocalDate date) {
        service.restore(id, date);
    }
}
