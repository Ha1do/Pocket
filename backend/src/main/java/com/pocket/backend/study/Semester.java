package com.pocket.backend.study;

import com.pocket.backend.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;

import java.time.LocalDate;

/** The teaching period: week 1 starts on {@code startDate}, it lasts {@code weeks} weeks. */
@Entity
public class Semester extends BaseEntity {

    @Column(nullable = false)
    private LocalDate startDate;

    @Column(nullable = false)
    private int weeks = 13;

    /** Last day of the last week (a Sunday when it starts on a Monday). */
    public LocalDate getEndDate() {
        return startDate.plusWeeks(weeks).minusDays(1);
    }

    public LocalDate getStartDate() { return startDate; }
    public void setStartDate(LocalDate startDate) { this.startDate = startDate; }

    public int getWeeks() { return weeks; }
    public void setWeeks(int weeks) { this.weeks = weeks; }
}
