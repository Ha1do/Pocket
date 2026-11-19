package com.pocket.backend.study;

import com.pocket.backend.study.StudyDtos.AbsenceRequest;
import com.pocket.backend.study.StudyDtos.AbsenceResponse;
import com.pocket.backend.study.StudyDtos.AssessmentRequest;
import com.pocket.backend.study.StudyDtos.AssessmentResponse;
import com.pocket.backend.study.StudyDtos.CompletedRequest;
import com.pocket.backend.study.StudyDtos.SemesterRequest;
import com.pocket.backend.study.StudyDtos.SemesterResponse;
import com.pocket.backend.study.StudyDtos.SubjectRequest;
import com.pocket.backend.study.StudyDtos.SubjectResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Subjects, their assessments (tests, assignments, exams) and absences. */
@RestController
@RequestMapping("/api")
public class StudyController {

    private final SubjectService subjects;
    private final AssessmentService assessments;
    private final AbsenceService absences;
    private final SemesterService semester;
    private final ScheduleImportService importer;

    public StudyController(SubjectService subjects, AssessmentService assessments, AbsenceService absences,
                           SemesterService semester, ScheduleImportService importer) {
        this.subjects = subjects;
        this.assessments = assessments;
        this.absences = absences;
        this.semester = semester;
        this.importer = importer;
    }

    // ---- Semester (single row; 204 until it is set) ----

    @GetMapping("/semester")
    public ResponseEntity<SemesterResponse> getSemester() {
        return semester.find().map(ResponseEntity::ok).orElseGet(() -> ResponseEntity.noContent().build());
    }

    @PutMapping("/semester")
    public SemesterResponse saveSemester(@Valid @RequestBody SemesterRequest request) {
        return semester.save(request);
    }

    // ---- Timetable import (.ics body as text) ----

    @PostMapping(path = "/import/ics", consumes = {"text/plain", "text/calendar"})
    public ScheduleImportService.ImportResult importIcs(
            @RequestBody String ics,
            @RequestParam(defaultValue = "false") boolean apply,
            @RequestParam(defaultValue = "false") boolean removeUnlinked) {
        return importer.importIcs(ics, apply, removeUnlinked);
    }

    // ---- Subjects ----

    @GetMapping("/subjects")
    public List<SubjectResponse> listSubjects() {
        return subjects.findAll();
    }

    @PostMapping("/subjects")
    @ResponseStatus(HttpStatus.CREATED)
    public SubjectResponse createSubject(@Valid @RequestBody SubjectRequest request) {
        return subjects.create(request);
    }

    @PutMapping("/subjects/{id}")
    public SubjectResponse updateSubject(@PathVariable Long id, @Valid @RequestBody SubjectRequest request) {
        return subjects.update(id, request);
    }

    @DeleteMapping("/subjects/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteSubject(@PathVariable Long id) {
        subjects.delete(id);
    }

    // ---- Assessments ----

    @GetMapping("/assessments")
    public List<AssessmentResponse> listAssessments() {
        return assessments.findAll();
    }

    @PostMapping("/assessments")
    @ResponseStatus(HttpStatus.CREATED)
    public AssessmentResponse createAssessment(@Valid @RequestBody AssessmentRequest request) {
        return assessments.create(request);
    }

    @PutMapping("/assessments/{id}")
    public AssessmentResponse updateAssessment(@PathVariable Long id, @Valid @RequestBody AssessmentRequest request) {
        return assessments.update(id, request);
    }

    @PatchMapping("/assessments/{id}/completed")
    public AssessmentResponse setCompleted(@PathVariable Long id, @Valid @RequestBody CompletedRequest request) {
        return assessments.setCompleted(id, request.completed());
    }

    @DeleteMapping("/assessments/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAssessment(@PathVariable Long id) {
        assessments.delete(id);
    }

    // ---- Absences ----

    @GetMapping("/absences")
    public List<AbsenceResponse> listAbsences() {
        return absences.findAll();
    }

    @PostMapping("/absences")
    public AbsenceResponse createAbsence(@Valid @RequestBody AbsenceRequest request) {
        return absences.create(request);
    }

    @DeleteMapping("/absences/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAbsence(@PathVariable Long id) {
        absences.delete(id);
    }
}
