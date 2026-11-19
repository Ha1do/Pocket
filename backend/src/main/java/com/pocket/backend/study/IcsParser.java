package com.pocket.backend.study;

import com.pocket.backend.schedule.ClassType;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Minimal iCalendar reader for university timetable exports (e.g. MAIS at TUKE):
 * each class is one weekly VEVENT with an RRULE and a summary like
 * "Teória typov (2616071) - Prednáška". Anything that is not a weekly event is skipped.
 */
public final class IcsParser {

    private static final ZoneId LOCAL_ZONE = ZoneId.of("Europe/Bratislava");
    private static final DateTimeFormatter DATE_TIME = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss");
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("yyyyMMdd");
    /** "Name (code) - Type" */
    private static final Pattern SUMMARY = Pattern.compile("^(.*?)\\s*\\(([^()]+)\\)\\s*-\\s*(.+)$");
    /** Room code in the last parentheses: "..., učebňa N32_622 (N32_622)" */
    private static final Pattern ROOM = Pattern.compile("\\(([^()]+)\\)\\s*$");

    private IcsParser() {
    }

    /** One weekly class found in the file. */
    public record WeeklyClass(
            String subjectName,
            String subjectCode,
            String typeLabel,
            ClassType classType,
            DayOfWeek dayOfWeek,
            LocalTime startTime,
            LocalTime endTime,
            String location,
            String description,
            LocalDate validFrom,
            LocalDate validUntil
    ) {
    }

    public record Result(List<WeeklyClass> classes, int skippedEvents) {
    }

    public static Result parse(String ics) {
        List<WeeklyClass> classes = new ArrayList<>();
        int skipped = 0;
        Map<String, String> event = null;

        for (String line : unfold(ics)) {
            if (line.equals("BEGIN:VEVENT")) {
                event = new HashMap<>();
            } else if (line.equals("END:VEVENT") && event != null) {
                WeeklyClass parsed = toWeeklyClass(event);
                if (parsed != null) {
                    classes.add(parsed);
                } else {
                    skipped++;
                }
                event = null;
            } else if (event != null) {
                int colon = line.indexOf(':');
                if (colon > 0) {
                    // "DTSTART;TZID=Europe/Bratislava:2026..." -> name DTSTART, params kept for the zone
                    String head = line.substring(0, colon);
                    String name = head.contains(";") ? head.substring(0, head.indexOf(';')) : head;
                    event.put(name.toUpperCase(), line.substring(colon + 1));
                    event.put(name.toUpperCase() + "#params", head);
                }
            }
        }
        return new Result(classes, skipped);
    }

    /** RFC 5545 line folding: a line starting with a space or tab continues the previous one. */
    static List<String> unfold(String ics) {
        List<String> lines = new ArrayList<>();
        for (String raw : ics.replace("\r\n", "\n").replace('\r', '\n').split("\n")) {
            if ((raw.startsWith(" ") || raw.startsWith("\t")) && !lines.isEmpty()) {
                lines.set(lines.size() - 1, lines.getLast() + raw.substring(1));
            } else if (!raw.isBlank()) {
                lines.add(raw.strip());
            }
        }
        return lines;
    }

    private static WeeklyClass toWeeklyClass(Map<String, String> e) {
        String rrule = e.get("RRULE");
        String summary = unescape(e.get("SUMMARY"));
        if (rrule == null || summary == null || e.get("DTSTART") == null || e.get("DTEND") == null) {
            return null;
        }
        Map<String, String> rule = new HashMap<>();
        for (String part : rrule.split(";")) {
            String[] kv = part.split("=", 2);
            if (kv.length == 2) rule.put(kv[0].toUpperCase(), kv[1]);
        }
        if (!"WEEKLY".equals(rule.get("FREQ")) || (rule.containsKey("INTERVAL") && !"1".equals(rule.get("INTERVAL")))) {
            return null; // every-other-week and other patterns can't be a plain weekly entry
        }

        LocalDateTime start = dateTime(e.get("DTSTART"), e.get("DTSTART#params"));
        LocalDateTime end = dateTime(e.get("DTEND"), e.get("DTEND#params"));
        if (start == null || end == null || !end.toLocalTime().isAfter(start.toLocalTime())) {
            return null;
        }
        LocalDate until = rule.containsKey("UNTIL") ? untilDate(rule.get("UNTIL")) : null;

        String name = summary;
        String code = null;
        String typeLabel = null;
        Matcher m = SUMMARY.matcher(summary);
        if (m.matches()) {
            name = m.group(1).strip();
            code = m.group(2).strip();
            typeLabel = m.group(3).strip();
        }

        return new WeeklyClass(
                name,
                code,
                typeLabel,
                classType(typeLabel),
                start.getDayOfWeek(),
                start.toLocalTime(),
                end.toLocalTime(),
                location(unescape(e.get("LOCATION"))),
                unescape(e.get("DESCRIPTION")),
                start.toLocalDate(),
                until);
    }

    /** Prednáška is a lecture; cvičenie (numerické, laboratórne), seminár, ... are exercises. */
    static ClassType classType(String typeLabel) {
        if (typeLabel == null) return null;
        String t = typeLabel.toLowerCase();
        return t.startsWith("predn") || t.startsWith("lecture") ? ClassType.LECTURE : ClassType.EXERCISE;
    }

    /** "Němcovej 32, učebňa N32_622 (N32_622)" -> "N32_622 · Němcovej 32" */
    static String location(String raw) {
        if (raw == null || raw.isBlank()) return null;
        Matcher room = ROOM.matcher(raw);
        String street = raw.split(",")[0].strip();
        boolean streetUseful = street.chars().anyMatch(Character::isLetter);
        if (!room.find()) {
            return raw.strip();
        }
        String code = room.group(1).strip();
        return streetUseful ? code + " · " + street : code;
    }

    private static LocalDateTime dateTime(String value, String params) {
        try {
            if (value.endsWith("Z")) {
                // UTC -> local wall-clock time
                return LocalDateTime.parse(value.substring(0, value.length() - 1), DATE_TIME)
                        .atZone(ZoneId.of("UTC")).withZoneSameInstant(LOCAL_ZONE).toLocalDateTime();
            }
            if (params != null && params.contains("TZID=")) {
                String zone = params.substring(params.indexOf("TZID=") + 5).split(";")[0];
                return ZonedDateTime.of(LocalDateTime.parse(value, DATE_TIME), ZoneId.of(zone))
                        .withZoneSameInstant(LOCAL_ZONE).toLocalDateTime();
            }
            return LocalDateTime.parse(value, DATE_TIME); // floating time = local
        } catch (RuntimeException ex) {
            return null;
        }
    }

    private static LocalDate untilDate(String until) {
        try {
            return until.length() == 8 ? LocalDate.parse(until, DATE) : dateTime(until, null).toLocalDate();
        } catch (RuntimeException ex) {
            return null;
        }
    }

    static String unescape(String value) {
        if (value == null) return null;
        String text = value.replace("\\n", "\n").replace("\\N", "\n")
                .replace("\\,", ",").replace("\\;", ";").replace("\\\\", "\\").strip();
        return text.isEmpty() ? null : text;
    }
}
