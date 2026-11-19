package com.pocket.backend.study;

import com.pocket.backend.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;

/** A university subject with its grading scheme and absence limit. */
@Entity
public class Subject extends BaseEntity {

    /**
     * SPLIT: points from the semester (zápočet) plus the final exam (skúška), e.g. 40/60.
     * CLASSIFIED: the whole grade is earned during the semester, there is no exam.
     */
    public enum Grading { SPLIT, CLASSIFIED }

    @Column(nullable = false, length = 200)
    private String name;

    @Column(length = 30)
    private String code;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Grading grading = Grading.SPLIT;

    @Column(nullable = false)
    private int creditPoints = 40;

    /** Minimum semester points needed to get the zápočet; null if there is none. */
    private Integer creditMin;

    @Column(nullable = false)
    private int examPoints = 60;

    @Column(nullable = false)
    private int absenceLimit = 3;

    private String notes;

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public Grading getGrading() { return grading; }
    public void setGrading(Grading grading) { this.grading = grading; }

    public int getCreditPoints() { return creditPoints; }
    public void setCreditPoints(int creditPoints) { this.creditPoints = creditPoints; }

    public Integer getCreditMin() { return creditMin; }
    public void setCreditMin(Integer creditMin) { this.creditMin = creditMin; }

    public int getExamPoints() { return examPoints; }
    public void setExamPoints(int examPoints) { this.examPoints = examPoints; }

    public int getAbsenceLimit() { return absenceLimit; }
    public void setAbsenceLimit(int absenceLimit) { this.absenceLimit = absenceLimit; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
