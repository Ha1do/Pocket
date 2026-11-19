package com.pocket.backend.study;

import com.pocket.backend.common.InvalidRequestException;
import com.pocket.backend.common.NotFoundException;
import com.pocket.backend.schedule.ScheduleEntry;
import com.pocket.backend.schedule.ScheduleEntryRepository;
import com.pocket.backend.study.StudyDtos.SubjectRequest;
import com.pocket.backend.study.StudyDtos.SubjectResponse;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

import static com.pocket.backend.common.Text.blankToNull;

@Service
@Transactional
public class SubjectService {

    private final SubjectRepository repository;
    private final ScheduleEntryRepository schedule;

    public SubjectService(SubjectRepository repository, ScheduleEntryRepository schedule) {
        this.repository = repository;
        this.schedule = schedule;
    }

    @Transactional(readOnly = true)
    public List<SubjectResponse> findAll() {
        return repository.findAll(Sort.by("name")).stream().map(SubjectResponse::from).toList();
    }

    public SubjectResponse create(SubjectRequest request) {
        Subject subject = new Subject();
        apply(subject, request);
        return SubjectResponse.from(repository.save(subject));
    }

    public SubjectResponse update(Long id, SubjectRequest request) {
        Subject subject = load(id);
        apply(subject, request);
        return SubjectResponse.from(subject);
    }

    /** Its tests and absences go with it; its classes stay in the schedule without a subject. */
    public void delete(Long id) {
        Subject subject = load(id);
        for (ScheduleEntry entry : schedule.findBySubjectId(id)) {
            entry.setSubjectId(null);
            entry.setClassType(null);
            entry.setAttendanceRequired(false);
        }
        repository.delete(subject);
    }

    Subject load(Long id) {
        return repository.findById(id).orElseThrow(() -> new NotFoundException("Subject", id));
    }

    static void apply(Subject subject, SubjectRequest r) {
        Subject.Grading grading = r.grading() != null ? r.grading() : Subject.Grading.SPLIT;
        int creditPoints;
        int examPoints;
        if (grading == Subject.Grading.CLASSIFIED) {
            // The whole grade comes from the semester, so there is no exam part
            creditPoints = r.creditPoints() != null ? r.creditPoints() : 100;
            examPoints = 0;
        } else {
            creditPoints = r.creditPoints() != null ? r.creditPoints() : 40;
            examPoints = r.examPoints() != null ? r.examPoints() : 60;
            if (examPoints == 0) {
                throw new InvalidRequestException("examPoints", "A credit + exam subject needs exam points");
            }
        }
        if (r.creditMin() != null && r.creditMin() > creditPoints) {
            throw new InvalidRequestException("creditMin", "Can't be more than the credit points");
        }

        subject.setName(r.name().strip());
        subject.setCode(blankToNull(r.code()));
        subject.setGrading(grading);
        subject.setCreditPoints(creditPoints);
        subject.setCreditMin(r.creditMin());
        subject.setExamPoints(examPoints);
        subject.setAbsenceLimit(r.absenceLimit() != null ? r.absenceLimit() : 3);
        subject.setNotes(blankToNull(r.notes()));
    }
}
