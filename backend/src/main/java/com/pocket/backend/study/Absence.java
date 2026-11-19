package com.pocket.backend.study;

import com.pocket.backend.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;

import java.time.LocalDate;

/** A missed day of a subject. Missing a lecture and an exercise on the same day is one absence. */
@Entity
public class Absence extends BaseEntity {

    @Column(nullable = false)
    private Long subjectId;

    @Column(nullable = false)
    private LocalDate date;

    @Column(length = 200)
    private String note;

    public Long getSubjectId() { return subjectId; }
    public void setSubjectId(Long subjectId) { this.subjectId = subjectId; }

    public LocalDate getDate() { return date; }
    public void setDate(LocalDate date) { this.date = date; }

    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
}
