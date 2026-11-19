package com.pocket.backend.study;

import com.pocket.backend.common.InvalidRequestException;
import com.pocket.backend.common.NotFoundException;
import com.pocket.backend.schedule.ScheduleEntry;
import com.pocket.backend.schedule.ScheduleEntryRepository;
import com.pocket.backend.study.StudyDtos.AssessmentRequest;
import com.pocket.backend.study.StudyDtos.AssessmentResponse;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;

import static com.pocket.backend.common.Text.blankToNull;

@Service
@Transactional
public class AssessmentService {

    private final AssessmentRepository repository;
    private final SubjectRepository subjects;
    private final ScheduleEntryRepository schedule;

    public AssessmentService(AssessmentRepository repository, SubjectRepository subjects,
                             ScheduleEntryRepository schedule) {
        this.repository = repository;
        this.subjects = subjects;
        this.schedule = schedule;
    }

    @Transactional(readOnly = true)
    public List<AssessmentResponse> findAll() {
        return repository.findAll(Sort.by("dueDate", "dueTime", "id")).stream()
                .map(AssessmentResponse::from)
                .toList();
    }

    public AssessmentResponse create(AssessmentRequest request) {
        Assessment assessment = new Assessment();
        apply(assessment, request);
        return AssessmentResponse.from(repository.save(assessment));
    }

    public AssessmentResponse update(Long id, AssessmentRequest request) {
        Assessment assessment = load(id);
        apply(assessment, request);
        return AssessmentResponse.from(assessment);
    }

    public AssessmentResponse setCompleted(Long id, boolean completed) {
        Assessment assessment = load(id);
        assessment.markCompleted(completed);
        return AssessmentResponse.from(assessment);
    }

    public void delete(Long id) {
        repository.delete(load(id));
    }

    private Assessment load(Long id) {
        return repository.findById(id).orElseThrow(() -> new NotFoundException("Assessment", id));
    }

    private void apply(Assessment a, AssessmentRequest r) {
        Subject subject = subjects.findById(r.subjectId())
                .orElseThrow(() -> new InvalidRequestException("subjectId", "Subject not found"));

        ScheduleEntry classEntry = null;
        if (r.classEntryId() != null) {
            classEntry = schedule.findById(r.classEntryId())
                    .orElseThrow(() -> new InvalidRequestException("classEntryId", "Class not found"));
            if (!Objects.equals(classEntry.getSubjectId(), subject.getId())) {
                throw new InvalidRequestException("classEntryId", "This class belongs to another subject");
            }
        }

        boolean atClass = Boolean.TRUE.equals(r.atClass());
        var dueTime = r.dueTime();
        if (atClass) {
            if (classEntry == null) {
                throw new InvalidRequestException("classEntryId", "Pick the class it takes place in");
            }
            if (r.dueDate() != null && r.dueDate().getDayOfWeek() != classEntry.getDayOfWeek()) {
                throw new InvalidRequestException("dueDate", "This class isn't on that day");
            }
            // Written during the class, so it is "due" when the class starts
            dueTime = classEntry.getStartTime();
        }
        if (dueTime != null && r.dueDate() == null) {
            throw new InvalidRequestException("dueDate", "A deadline time needs a date");
        }
        if (r.points() != null && r.maxPoints() != null && r.points().compareTo(r.maxPoints()) > 0) {
            throw new InvalidRequestException("points", "Can't be more than the maximum");
        }

        Assessment.Kind kind = r.kind() != null ? r.kind() : Assessment.Kind.ASSIGNMENT;
        Assessment.Part part;
        if (subject.getGrading() == Subject.Grading.CLASSIFIED) {
            part = Assessment.Part.CREDIT; // there is no exam part to count towards
        } else if (r.part() != null) {
            part = r.part();
        } else {
            part = kind == Assessment.Kind.EXAM ? Assessment.Part.EXAM : Assessment.Part.CREDIT;
        }

        a.setSubjectId(subject.getId());
        a.setTitle(r.title().strip());
        a.setKind(kind);
        a.setPart(part);
        a.setClassEntryId(classEntry != null ? classEntry.getId() : null);
        a.setAtClass(atClass);
        a.setDueDate(r.dueDate());
        a.setDueTime(dueTime);
        a.setMaxPoints(r.maxPoints());
        a.setPoints(r.points());
        if (r.completed() != null) {
            a.markCompleted(r.completed());
        }
        a.setNotes(blankToNull(r.notes()));
    }
}
