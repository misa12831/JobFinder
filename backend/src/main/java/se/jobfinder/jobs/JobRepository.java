package se.jobfinder.jobs;

import java.util.List;
import java.util.Set;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Repository;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@Repository
class JobRepository {
    private final JdbcClient jdbc;
    private final ObjectMapper mapper;
    private static final Set<String> STATUSES = Set.of("saved", "applied", "interviewed", "rejected", "offered");

    JobRepository(JdbcClient jdbc, ObjectMapper mapper) { this.jdbc = jdbc; this.mapper = mapper; }
    record SavedJob(String id, JsonNode job, String status) {}

    List<SavedJob> findAll(String username) {
        return jdbc.sql("SELECT external_id, job, status FROM saved_jobs WHERE user_id = (SELECT id FROM users WHERE username=:u) ORDER BY saved_at DESC")
            .param("u", username).query((rs, n) -> new SavedJob(rs.getString(1), mapper.readTree(rs.getString(2)), rs.getString(3))).list();
    }

    SavedJob find(String username, String id) {
        return jdbc.sql("SELECT external_id, job, status FROM saved_jobs WHERE user_id=(SELECT id FROM users WHERE username=:u) AND external_id=:id")
            .param("u", username).param("id", id)
            .query((rs, n) -> new SavedJob(rs.getString(1), mapper.readTree(rs.getString(2)), rs.getString(3)))
            .optional().orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Annonsen finns inte bland dina sparade annonser."));
    }

    void save(String username, JsonNode job) {
        String id = job.path("id").asText("");
        if (!job.isObject() || id.isBlank() || id.length() > 128 || job.path("headline").asText("").isBlank() || job.toString().length() > 250000)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ogiltig annons.");
        jdbc.sql("INSERT INTO saved_jobs(user_id, external_id, job) VALUES ((SELECT id FROM users WHERE username=:u), :id, CAST(:job AS jsonb)) ON CONFLICT (user_id, external_id) DO NOTHING")
            .param("u", username).param("id", id).param("job", job.toString()).update();
    }

    void delete(String username, String id) {
        jdbc.sql("DELETE FROM saved_jobs WHERE user_id=(SELECT id FROM users WHERE username=:u) AND external_id=:id")
            .param("u", username).param("id", id).update();
    }

    void updateStatus(String username, String id, String status) {
        if (status == null || !STATUSES.contains(status)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ogiltig status.");
        int updated = jdbc.sql("UPDATE saved_jobs SET status=:status WHERE user_id=(SELECT id FROM users WHERE username=:u) AND external_id=:id")
            .param("status", status).param("u", username).param("id", id).update();
        if (updated == 0) throw new ResponseStatusException(HttpStatus.NOT_FOUND);
    }
}

