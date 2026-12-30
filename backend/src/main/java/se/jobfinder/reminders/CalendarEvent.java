package se.jobfinder.reminders;

import java.nio.charset.StandardCharsets;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.UUID;

/** Creates an RFC 5545 event without depending on the mail transport. */
final class CalendarEvent {
    private static final DateTimeFormatter UTC = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss'Z'")
            .withZone(ZoneOffset.UTC);

    private CalendarEvent() {
    }

    static String create(String id, String headline, String url, String deadline) {
        Instant end = parseDeadline(deadline);
        String uid = UUID.nameUUIDFromBytes(id.getBytes(StandardCharsets.UTF_8)) + "@jobfinder.local";
        return String.join("\r\n", "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//JobFinder//Deadline//SV",
                "CALSCALE:GREGORIAN", "BEGIN:VEVENT",
                "UID:" + uid, "DTSTAMP:" + UTC.format(Instant.now()), "DTSTART:" + UTC.format(end),
                fold("SUMMARY:" + escape("Sista ansökningsdag: " + headline)),
                fold("DESCRIPTION:" + escape(url)),
                "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", "DESCRIPTION:Sista ansökningsdag imorgon",
                "END:VALARM",
                "END:VEVENT", "END:VCALENDAR", "");
    }

    static Instant parseDeadline(String value) {
        if (value == null || value.isBlank()) {
            throw new IllegalArgumentException("Missing deadline");
        }
        try {
            return OffsetDateTime.parse(value).toInstant();
        } catch (DateTimeException ignored) {
        }
        try {
            return LocalDateTime.parse(value).atZone(ZoneId.of("Europe/Stockholm")).toInstant();
        } catch (DateTimeException ignored) {
        }
        try {
            return LocalDate.parse(value).atTime(23, 59).atZone(ZoneId.of("Europe/Stockholm")).toInstant();
        } catch (DateTimeException e) {
            throw new IllegalArgumentException("Invalid deadline", e);
        }
    }

    static String escape(String text) {
        return text.replace("\\", "\\\\").replace("\r\n", "\\n").replace("\r", "\\n").replace("\n", "\\n")
                .replace(";", "\\;").replace(",", "\\,");
    }

    static String fold(String line) {
        StringBuilder result = new StringBuilder();
        int bytes = 0;
        for (int i = 0; i < line.length();) {
            int cp = line.codePointAt(i);
            String character = new String(Character.toChars(cp));
            int length = character.getBytes(StandardCharsets.UTF_8).length;
            if (bytes + length > 75) {
                result.append("\r\n ");
                bytes = 1;
            }
            result.append(character);
            bytes += length;
            i += Character.charCount(cp);
        }
        return result.toString();
    }
}
