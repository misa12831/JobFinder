package se.jobfinder.jobs;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Service
class JobSearchService {
    private final ObjectMapper mapper;
    private final boolean demo;
    private final HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(8)).build();

    JobSearchService(ObjectMapper mapper, @Value("${jobfinder.demo-mode}") boolean demo) {
        this.mapper = mapper;
        this.demo = demo;
    }

    record SearchResult(List<JsonNode> hits, long total, boolean demo) {
    }

    SearchResult search(String query, int offset) {
        if (query.length() > 250 || offset < 0 || offset > 1900)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ogiltig sökning.");
        try {
            if (demo) {
                try (var input = new ClassPathResource("testdata.json").getInputStream()) {
                    JsonNode root = mapper.readTree(input);
                    List<JsonNode> hits = new ArrayList<>();
                    for (JsonNode job : root.path("hits")) {
                        String text = (job.path("headline").asString("") + " "
                                + job.path("employer").path("name").asString("")
                                + " " + job.path("description").path("text").asString("")).toLowerCase(Locale.ROOT);
                        if (text.contains(query.toLowerCase(Locale.ROOT)))
                            hits.add(job);
                    }
                    return new SearchResult(
                            hits.stream().skip(offset).limit(50).toList(),
                            hits.size(),
                            true);
                }
            }
            String url = "https://jobsearch.api.jobtechdev.se/search?limit=50&offset=" + offset
                    + "&q=" + URLEncoder.encode(query, StandardCharsets.UTF_8);
            HttpResponse<String> response = client.send(HttpRequest.newBuilder(URI.create(url))
                    .timeout(Duration.ofSeconds(15)).header("Accept", "application/json").GET().build(),
                    HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (response.statusCode() != 200)
                throw new IllegalStateException("JobTech HTTP " + response.statusCode());
            JsonNode root = mapper.readTree(response.body());
            List<JsonNode> hits = new ArrayList<>();
            for (JsonNode job : root.path("hits"))
                hits.add(job);
            return new SearchResult(hits, root.path("total").path("value").asLong(hits.size()), false);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Sökningen avbröts.");
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Kunde inte hämta jobbannonser.", e);
        }
    }
}
