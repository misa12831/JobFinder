package se.jobfinder.reminders;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class CalendarEventTest {
    @Test void parsesSwedishSummerTime() {
        assertEquals(Instant.parse("2026-07-11T21:59:59Z"), CalendarEvent.parseDeadline("2026-07-11T23:59:59"));
    }
    @Test void parsesExplicitOffset() {
        assertEquals(Instant.parse("2026-07-11T09:00:00Z"), CalendarEvent.parseDeadline("2026-07-11T11:00:00+02:00"));
    }
    @Test void rejectsInvalidDate() {
        assertThrows(IllegalArgumentException.class, () -> CalendarEvent.parseDeadline(""));
    }
    @Test void escapesAndFolds() {
        String event = CalendarEvent.create("123", "Utvecklare;\n" + "å".repeat(90), "https://example.com", "2026-07-11");
        assertTrue(event.contains("DTSTART:20260711T215900Z"));
        assertTrue(event.contains("TRIGGER:-P1D"));
        assertTrue(event.contains("\\;\\n"));
        assertTrue(event.contains("\r\n "));
        for (String line : event.split("\r\n")) assertTrue(line.getBytes(StandardCharsets.UTF_8).length <= 75);
    }
}

