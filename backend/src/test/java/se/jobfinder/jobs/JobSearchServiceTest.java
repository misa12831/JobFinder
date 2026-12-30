package se.jobfinder.jobs;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.web.server.ResponseStatusException;

import tools.jackson.databind.json.JsonMapper;
import static org.junit.jupiter.api.Assertions.*;

import java.util.List;
import java.util.stream.Collectors;

class JobSearchServiceTest {
    private final JobSearchService service = new JobSearchService(JsonMapper.builder().build(), true);

    @Test
    void demoReturnsFictionalFixture() {
        var result = service.search("", 0);
        assertTrue(result.demo());
        assertEquals(10, result.hits().size());
        assertEquals(10, result.total());
    }

    @Test
    void unmatchedQueryReturnsEmpty() {
        assertTrue(service.search("zzzz-nonexistent-xyz", 0).hits().isEmpty());
    }

    @ParameterizedTest
    @ValueSource(ints = { -1, 1901 })
    void rejectsInvalidOffset(int offset) {
        String query = "java";

        ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                () -> service.search(query, offset));
        assertEquals(400, exception.getStatusCode().value());
    }

    @ParameterizedTest
    @CsvSource({
            "249, false",
            "250, false",
            "251, true"
    })
    void validatesQueryLength(int length, boolean shouldThrow) {
        String query = "a".repeat(length);

        if (shouldThrow) {
            ResponseStatusException exception = assertThrows(ResponseStatusException.class,
                    () -> service.search(query, 0));
            assertEquals(400, exception.getStatusCode().value());
        } else {
            assertDoesNotThrow(() -> service.search(query, 0));
        }
    }

    @ParameterizedTest
    @ValueSource(strings = { "java", "Java", "JAVA" })
    void searchIsCaseInsensitive(String query) {
        var result = service.search(query, 0);

        assertEquals(1, result.hits().size());
        assertAll(
                () -> assertEquals(1, result.total()),
                () -> assertEquals("demo-1", result.hits().get(0).path("id").asString()));
    }

    @ParameterizedTest
    @CsvSource({
            "0,10,10",
            "1,9,10",
            "5,5,10",
            "9,1,10",
            "10,0,10",
            "11,0,10",
            "1899,0,10",
            "1900,0,10" })
    void paginatesSearchResults(int offset, int expectedHits, int expectedTotal) {
        var result = service.search("", offset);

        assertAll(
                () -> assertEquals(expectedHits, result.hits().size()),
                () -> assertEquals(expectedTotal, result.total()));
    }

    @Test
    void paginationSkipsFirstFiveJobs() {
        String query = "";
        int offset = 5;

        List<String> expectedIds = List.of("demo-6", "demo-7", "demo-8", "demo-9", "demo-10");
        var result = service.search(query, offset);

        List<String> actualIds = result.hits().stream().map(job -> job.path("id").asString())
                .collect(Collectors.toList());

        assertEquals(expectedIds, actualIds);
    }
}
