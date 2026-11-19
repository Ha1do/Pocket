package com.pocket.backend.schedule;

import com.pocket.backend.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

import java.time.LocalDate;

/** One skipped occurrence of a weekly entry, e.g. the teacher cancelled Monday's class. */
@Entity
@Table(name = "schedule_cancellation")
public class Cancellation extends BaseEntity {

    @Column(nullable = false)
    private Long scheduleEntryId;

    @Column(nullable = false)
    private LocalDate date;

    @Column(length = 200)
    private String note;

    public Long getScheduleEntryId() { return scheduleEntryId; }
    public void setScheduleEntryId(Long scheduleEntryId) { this.scheduleEntryId = scheduleEntryId; }

    public LocalDate getDate() { return date; }
    public void setDate(LocalDate date) { this.date = date; }

    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
}
