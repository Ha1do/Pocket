package com.pocket.backend.study;

import com.pocket.backend.common.InvalidRequestException;
import com.pocket.backend.common.NotFoundException;
import com.pocket.backend.study.StudyDtos.AbsenceRequest;
import com.pocket.backend.study.StudyDtos.AbsenceResponse;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

import static com.pocket.backend.common.Text.blankToNull;

@Service
@Transactional
public class AbsenceService {

    private final AbsenceRepository repository;
    private final SubjectRepository subjects;
    private final AttendanceRules rules;

    public AbsenceService(AbsenceRepository repository, SubjectRepository subjects, AttendanceRules rules) {
        this.repository = repository;
        this.subjects = subjects;
        this.rules = rules;
    }

    @Transactional(readOnly = true)
    public List<AbsenceResponse> findAll() {
        return repository.findAll(Sort.by("date")).stream().map(AbsenceResponse::from).toList();
    }

    /**
     * Idempotent: a subject can be missed only once per day, so marking the same day
     * again (e.g. from the lecture and then from the exercise) returns the existing absence.
     */
    public AbsenceResponse create(AbsenceRequest request) {
        if (!subjects.existsById(request.subjectId())) {
            throw new InvalidRequestException("subjectId", "Subject not found");
        }
        if (rules.allClassesCancelled(request.subjectId(), request.date())) {
            throw new InvalidRequestException("date", "Classes were cancelled that day");
        }
        Absence absence = repository.findBySubjectIdAndDate(request.subjectId(), request.date())
                .orElseGet(() -> {
                    Absence created = new Absence();
                    created.setSubjectId(request.subjectId());
                    created.setDate(request.date());
                    return created;
                });
        absence.setNote(blankToNull(request.note()));
        return AbsenceResponse.from(repository.save(absence));
    }

    public void delete(Long id) {
        repository.delete(repository.findById(id).orElseThrow(() -> new NotFoundException("Absence", id)));
    }
}
