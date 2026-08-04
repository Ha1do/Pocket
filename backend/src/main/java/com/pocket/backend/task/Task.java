package com.pocket.backend.task;

import jakarta.persistence.*;

import java.time.LocalDate;
import java.time.LocalTime;

@Entity
public class Task
{

    public Task() {
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String title;
    private String description;

    // Enum type (T0D0, IN_PROGRESS, DONE, CANCELLED, RESCHEDULED)
    @Enumerated(EnumType.STRING)
    private TaskStatus status;

    private LocalDate date;
    private LocalTime startTime;
    private LocalTime endTime;
    private LocalTime deadline;
    private LocalDate deadlineDate;

    private String address;  // TEXT
//    private String location; // GEOGRAPHY(Point, 4326)

    // Getters and Setters
    public Long getId() {
        return id;
    }

    public void setId(Long id)
    {
        this.id = id;
    }

    public String getTitle()
    {
        return title;
    }

    public void setTitle(String title)
    {
        this.title = title;
    }

    public String getDescription()
    {
        return description;
    }

    public void setDescription(String description)
    {
        this.description = description;
    }

    public TaskStatus getStatus()
    {
        return status;
    }

    public void setStatus(TaskStatus status)
    {
        this.status = status;
    }

    public LocalDate getDate()
    {
        return date;
    }

    public void setDate(LocalDate date)
    {
        this.date = date;
    }

    public LocalTime getStartTime()
    {
        return startTime;
    }

    public void setStartTime(LocalTime startTime)
    {
        this.startTime = startTime;
    }

    public LocalTime getEndTime()
    {
        return endTime;
    }

    public void setEndTime(LocalTime endTime)
    {
        this.endTime = endTime;
    }

    public LocalTime getDeadline()
    {
        return deadline;
    }

    public void setDeadline(LocalTime deadline)
    {
        this.deadline = deadline;
    }

    public LocalDate getDeadlineDate()
    {
        return deadlineDate;
    }

    public void setDeadlineDate(LocalDate deadlineDate)
    {
        this.deadlineDate = deadlineDate;
    }

    public String getAddress()
    {
        return address;
    }

    public void setAddress(String address)
    {
        this.address = address;
    }

//    public String getLocation()
//    {
//        return location;
//    }

//    public void setLocation(String location)
//    {
//        this.location = location;
//    }
}
