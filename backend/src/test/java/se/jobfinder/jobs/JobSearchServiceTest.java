package se.jobfinder.jobs;

import org.junit.jupiter.api.Test;
import tools.jackson.databind.json.JsonMapper;
import static org.junit.jupiter.api.Assertions.*;

class JobSearchServiceTest {
    private final JobSearchService service = new JobSearchService(JsonMapper.builder().build(), true);

    @Test void demoReturnsFictionalFixture() {
        var result = service.search("", 0);
        assertTrue(result.demo());
        assertEquals(10, result.hits().size());
        assertEquals(10, result.total());
    }

    @Test void unmatchedQueryReturnsEmpty() {
        assertTrue(service.search("zzzz-nonexistent-xyz", 0).hits().isEmpty());
    }
}


