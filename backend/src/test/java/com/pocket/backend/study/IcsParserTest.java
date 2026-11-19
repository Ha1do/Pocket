package com.pocket.backend.study;

import com.pocket.backend.schedule.ClassType;
import com.pocket.backend.study.IcsParser.WeeklyClass;
import org.junit.jupiter.api.Test;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;

import static org.assertj.core.api.Assertions.assertThat;

class IcsParserTest {

    // Same shape as the MAIS (TUKE) export: one weekly VEVENT per class, CRLF line endings
    private static final String ICS = String.join("\r\n",
            "BEGIN:VCALENDAR",
            "VERSION:2.0",
            "X-WR-TIMEZONE:Europe/Bratislava",
            "BEGIN:VEVENT",
            "UID:1-1",
            "SUMMARY:Algebra a geometria (1234567) - Prednáška",
            "CATEGORIES:Rozvrh",
            "LOCATION:Letná 9\\, prednášková miestnosť (L9-A504)",
            "DTSTART:20260924T133000",
            "DTEND:20260924T150000",
            "RRULE:FREQ=WEEKLY;WKST=TH;UNTIL=20261217T150000;BYDAY=TH",
            "END:VEVENT",
            "BEGIN:VEVENT",
            "UID:1-2",
            "SUMMARY:Algebra a geometria (1234567) - Cvičenie laboratórne",
            "DESCRIPTION:online",
            "LOCATION:. .\\, Virtual\\, Webex  - video konferencia (KPI virtual)",
            "DTSTART:20260921T105000",
            "DTEND:20260921T122000",
            "RRULE:FREQ=WEEKLY;UNTIL=20261214T122000;BYDAY=MO",
            "END:VEVENT",
            "BEGIN:VEVENT",
            "UID:1-3",
            "SUMMARY:Tímový pro",
            " jekt (7654321) - Seminár",
            "DTSTART:20260922T165000",
            "DTEND:20260922T182000",
            "RRULE:FREQ=WEEKLY;UNTIL=20261215T182000;BYDAY=TU",
            "END:VEVENT",
            "BEGIN:VEVENT",
            "UID:1-4",
            "SUMMARY:Zápočtový test (one-off, not weekly)",
            "DTSTART:20261201T100000",
            "DTEND:20261201T110000",
            "END:VEVENT",
            "END:VCALENDAR");

    @Test
    void readsWeeklyClassesAndSkipsOneOffEvents() {
        IcsParser.Result result = IcsParser.parse(ICS);

        assertThat(result.classes()).hasSize(3);
        assertThat(result.skippedEvents()).isEqualTo(1);
    }

    @Test
    void splitsSummaryIntoSubjectCodeAndType() {
        WeeklyClass lecture = IcsParser.parse(ICS).classes().getFirst();

        assertThat(lecture.subjectName()).isEqualTo("Algebra a geometria");
        assertThat(lecture.subjectCode()).isEqualTo("1234567");
        assertThat(lecture.typeLabel()).isEqualTo("Prednáška");
        assertThat(lecture.classType()).isEqualTo(ClassType.LECTURE);
        assertThat(lecture.dayOfWeek()).isEqualTo(DayOfWeek.THURSDAY);
        assertThat(lecture.startTime()).isEqualTo(LocalTime.of(13, 30));
        assertThat(lecture.endTime()).isEqualTo(LocalTime.of(15, 0));
        assertThat(lecture.validFrom()).isEqualTo(LocalDate.of(2026, 9, 24));
        assertThat(lecture.validUntil()).isEqualTo(LocalDate.of(2026, 12, 17));
        assertThat(lecture.location()).isEqualTo("L9-A504 · Letná 9");
    }

    @Test
    void exercisesAndSeminarsAreExercises() {
        var classes = IcsParser.parse(ICS).classes();

        assertThat(classes.get(1).classType()).isEqualTo(ClassType.EXERCISE);
        assertThat(classes.get(1).description()).isEqualTo("online");
        assertThat(classes.get(1).location()).isEqualTo("KPI virtual");
        // folded SUMMARY line is joined back together
        assertThat(classes.get(2).subjectName()).isEqualTo("Tímový projekt");
        assertThat(classes.get(2).classType()).isEqualTo(ClassType.EXERCISE);
    }
}
