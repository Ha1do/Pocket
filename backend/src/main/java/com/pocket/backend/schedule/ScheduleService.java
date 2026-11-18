package com.pocket.backend.schedule;

import com.pocket.backend.common.InvalidRequestException;
import com.pocket.backend.common.NotFoundException;
import com.pocket.backend.schedule.ScheduleDtos.ScheduleRequest;
import com.pocket.backend.schedule.ScheduleDtos.ScheduleResponse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;

import static com.pocket.backend.common.Text.blankToNull;

@Service
@Transactional
public class ScheduleService {

    private final ScheduleEntryRepository repository;

    public ScheduleService(ScheduleEntryRepository repository) {
        this.repository = repository;
    }

    @Transactional(readOnly = true)
    public List<ScheduleResponse> findAll() {
        return repository.findAll().stream()
                .sorted(Comparator.comparing(ScheduleEntry::getDayOfWeek)
                        .thenComparing(ScheduleEntry::getStartTime))
                .map(ScheduleResponse::from)
                .toList();
    }

    public ScheduleResponse create(ScheduleRequest request) {
        ScheduleEntry entry = new ScheduleEntry();
        apply(entry, request);
        return ScheduleResponse.from(repository.save(entry));
    }

    public ScheduleResponse update(Long id, ScheduleRequest request) {
        ScheduleEntry entry = load(id);
        apply(entry, request);
        return ScheduleResponse.from(entry);
    }

    public void delete(Long id) {
        repository.delete(load(id));
    }

    private ScheduleEntry load(Long id) {
        return repository.findById(id).orElseThrow(() -> new NotFoundException("Schedule entry", id));
    }

    private static void apply(ScheduleEntry entry, ScheduleRequest r) {
        if (!r.endTime().isAfter(r.startTime())) {
            throw new InvalidRequestException("endTime", "End time must be after start time");
        }
        if (r.validFrom() != null && r.validUntil() != null && r.validUntil().isBefore(r.validFrom())) {
            throw new InvalidRequestException("validUntil", "End of the period must be after its start");
        }
        entry.setTitle(r.title().strip());
        entry.setKind(r.kind() != null ? r.kind() : ScheduleKind.CLASS);
        entry.setDayOfWeek(r.dayOfWeek());
        entry.setStartTime(r.startTime());
        entry.setEndTime(r.endTime());
        entry.setLocation(blankToNull(r.location()));
        entry.setNotes(blankToNull(r.notes()));
        entry.setValidFrom(r.validFrom());
        entry.setValidUntil(r.validUntil());
    }
}
