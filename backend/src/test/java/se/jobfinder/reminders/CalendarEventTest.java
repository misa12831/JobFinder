package se.jobfinder.reminders;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.NullAndEmptySource;
import org.junit.jupiter.params.provider.ValueSource;

import static org.junit.jupiter.api.Assertions.*;

class CalendarEventTest {

    @ParameterizedTest
    @CsvSource({
            "2026-07-11T23:59:59, 2026-07-11T21:59:59Z",
            "2026-01-11T23:59:59, 2026-01-11T22:59:59Z",
            "2026-01-11, 2026-01-11T22:59:00Z",
            "2026-07-11T11:00:00+02:00, 2026-07-11T09:00:00Z",
            "2028-02-29, 2028-02-29T22:59:00Z"
    })
    void parseSwedishTime(String deadline, String expected) {
        Instant exp = Instant.parse(expected);
        Instant actual = CalendarEvent.parseDeadline(deadline);
        assertEquals(exp, actual);
    }

    @Test
    void rejectsInvalidDate() {
        assertThrows(
                IllegalArgumentException.class,
                () -> CalendarEvent.parseDeadline(""));
    }

    @ParameterizedTest
    @NullAndEmptySource
    @ValueSource(strings = {
            "2100-02-29",
            "2027-02-29",
            "2026-04-31",
            "2026-13-01",
            "2026-01-00",
            "2026-01-01T25:00:00",
            "",
            "abcd",
            " ",
            "  ",
            "\t",
            "\n"
    })
    void rejectsInvalidDeadlines(String deadline) {
        assertThrows(IllegalArgumentException.class,
                () -> CalendarEvent.parseDeadline(deadline));
    }

    @Test
    void acceptsValidDeadlines() {
        assertDoesNotThrow(() -> CalendarEvent.parseDeadline("2026-07-11T23:59:59"));
        assertDoesNotThrow(() -> CalendarEvent.parseDeadline("2026-07-11T23:59:59Z"));
        assertDoesNotThrow(() -> CalendarEvent.parseDeadline("2026-07-11T23:59:59+02:00"));
        assertDoesNotThrow(() -> CalendarEvent.parseDeadline("2000-02-29"));
    }

    @Test
    void escapesAndFolds() {
        String event = CalendarEvent.create("123", "Utvecklare;\n" + "å".repeat(90), "https://example.com",
                "2026-07-11");
        assertTrue(event.contains("DTSTART:20260711T215900Z"));
        assertTrue(event.contains("TRIGGER:-P1D"));
        assertTrue(event.contains("\\;\\n"));
        assertTrue(event.contains("\r\n "));
        for (String line : event.split("\r\n"))
            assertTrue(line.getBytes(StandardCharsets.UTF_8).length <= 75);
    }
}
