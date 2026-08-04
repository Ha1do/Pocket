package com.pocket.backend.task;

import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

import java.util.List;

@Service
public class TaskService {
    private final TaskRepository taskRepository;

    // Внедрение через конструктор
    public TaskService(TaskRepository taskRepository) {
        this.taskRepository = taskRepository;
    }

    public Task createTask(Task task) {
        return taskRepository.save(task);
    }

    public List<Task> getAllTasks() {
        return taskRepository.findAll();
    }

    public Task updateTask(Long id, Task task) {
        Task existingTask = taskRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found"));

        existingTask.setTitle(task.getTitle());
        existingTask.setDescription(task.getDescription());
        existingTask.setStatus(task.getStatus());
        existingTask.setDate(task.getDate());
        existingTask.setStartTime(task.getStartTime());
        existingTask.setEndTime(task.getEndTime());
        existingTask.setDeadline(task.getDeadline());
        existingTask.setDeadlineDate(task.getDeadlineDate());
        existingTask.setAddress(task.getAddress());

        return taskRepository.save(existingTask);
    }
}
