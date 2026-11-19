package com.pocket.backend.task;

import com.pocket.backend.common.InvalidRequestException;
import com.pocket.backend.common.NotFoundException;
import com.pocket.backend.study.AssessmentRepository;
import static com.pocket.backend.common.Text.blankToNull;
import com.pocket.backend.task.TaskDtos.TaskRequest;
import com.pocket.backend.task.TaskDtos.TaskResponse;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class TaskService {

    private final TaskRepository repository;
    private final AssessmentRepository assessments;

    public TaskService(TaskRepository repository, AssessmentRepository assessments) {
        this.repository = repository;
        this.assessments = assessments;
    }

    @Transactional(readOnly = true)
    public List<TaskResponse> findAll() {
        return repository.findAll(Sort.by("plannedDate", "startTime", "id")).stream()
                .map(TaskResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public TaskResponse findById(Long id) {
        return TaskResponse.from(load(id));
    }

    public TaskResponse create(TaskRequest request) {
        Task task = new Task();
        apply(task, request);
        return TaskResponse.from(repository.save(task));
    }

    public TaskResponse update(Long id, TaskRequest request) {
        Task task = load(id);
        apply(task, request);
        return TaskResponse.from(task);
    }

    public TaskResponse changeStatus(Long id, TaskStatus status) {
        Task task = load(id);
        task.changeStatus(status);
        return TaskResponse.from(task);
    }

    public void delete(Long id) {
        repository.delete(load(id));
    }

    private Task load(Long id) {
        return repository.findById(id).orElseThrow(() -> new NotFoundException("Task", id));
    }

    private void apply(Task task, TaskRequest request) {
        validateTiming(request);
        if (request.assessmentId() != null && !assessments.existsById(request.assessmentId())) {
            throw new InvalidRequestException("assessmentId", "Assessment not found");
        }
        task.setAssessmentId(request.assessmentId());
        task.setTitle(request.title().strip());
        task.setNotes(blankToNull(request.notes()));
        task.setPriority(request.priority() != null ? request.priority() : TaskPriority.MEDIUM);
        task.changeStatus(request.status() != null ? request.status() : TaskStatus.TODO);
        task.setPlannedDate(request.plannedDate());
        task.setStartTime(request.startTime());
        task.setEndTime(request.endTime());
        task.setDueDate(request.dueDate());
        task.setDueTime(request.dueTime());
        task.setLocation(blankToNull(request.location()));
    }

    static void validateTiming(TaskRequest r) {
        if (r.startTime() != null && r.plannedDate() == null) {
            throw new InvalidRequestException("plannedDate", "A start time needs a planned date");
        }
        if (r.endTime() != null && r.startTime() == null) {
            throw new InvalidRequestException("startTime", "An end time needs a start time");
        }
        if (r.endTime() != null && !r.endTime().isAfter(r.startTime())) {
            throw new InvalidRequestException("endTime", "End time must be after start time");
        }
        if (r.dueTime() != null && r.dueDate() == null) {
            throw new InvalidRequestException("dueDate", "A deadline time needs a deadline date");
        }
    }
}
