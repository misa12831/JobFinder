package se.jobfinder.jobs;

import se.jobfinder.reminders.ReminderService;
import java.security.Principal;
import java.util.List;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import tools.jackson.databind.JsonNode;

@RestController
@RequestMapping("/api")
class JobController {
    private final JobSearchService searchService;
    private final JobRepository repository;
    private final ReminderService reminders;

    JobController(JobSearchService searchService, JobRepository repository, ReminderService reminders) {
        this.searchService = searchService; this.repository = repository; this.reminders = reminders;
    }
    record Status(String status) {}

    @GetMapping("/jobs")
    JobSearchService.SearchResult search(@RequestParam(defaultValue="") String q, @RequestParam(defaultValue="0") int offset) {
        return searchService.search(q.strip(), offset);
    }
    @GetMapping("/saved")
    List<JobRepository.SavedJob> saved(Principal user) { return repository.findAll(user.getName()); }
    @PostMapping("/saved")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void save(Principal user, @RequestBody JsonNode job) { repository.save(user.getName(), job); }
    @DeleteMapping("/saved/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(Principal user, @PathVariable String id) { repository.delete(user.getName(), id); }
    @PatchMapping("/saved/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void status(Principal user, @PathVariable String id, @RequestBody Status status) { repository.updateStatus(user.getName(), id, status.status()); }
    @GetMapping("/saved/{id}/calendar")
    ResponseEntity<String> calendar(Principal user, @PathVariable String id) {
        return ResponseEntity.ok().contentType(MediaType.parseMediaType("text/calendar; charset=UTF-8"))
            .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=deadline.ics")
            .body(reminders.calendar(repository.find(user.getName(), id).job()));
    }
    @PostMapping("/saved/{id}/reminder")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void reminder(Principal user, @PathVariable String id) { reminders.email(repository.find(user.getName(), id).job()); }
}

