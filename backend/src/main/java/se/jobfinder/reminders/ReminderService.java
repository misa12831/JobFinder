package se.jobfinder.reminders;

import java.nio.charset.StandardCharsets;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpStatus;
import org.springframework.mail.javamail.*;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.JsonNode;

@Service
public class ReminderService {
    private final JavaMailSender mail;
    private final String sender, recipient;
    ReminderService(JavaMailSender mail, @Value("${spring.mail.username}") String sender, @Value("${jobfinder.mail-to}") String recipient) {
        this.mail = mail; this.sender = sender; this.recipient = recipient;
    }

    public String calendar(JsonNode job) {
        try {
            return CalendarEvent.create(job.path("id").asText(""), job.path("headline").asText(""),
                job.path("webpage_url").asText(""), job.path("application_deadline").asText(""));
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Annonsen saknar giltig sista ansökningsdag.");
        }
    }

    public void email(JsonNode job) {
        if (sender.isBlank() || recipient.isBlank()) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "E-post är inte konfigurerad. Ladda ned kalenderfilen i stället.");
        String calendar = calendar(job);
        try {
            var message = mail.createMimeMessage();
            var helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom(sender); helper.setTo(recipient);
            helper.setSubject("JobFinder: sista ansökningsdag");
            helper.setText(job.path("headline").asText("") + "\n" + job.path("webpage_url").asText(""));
            helper.addAttachment("deadline.ics", new ByteArrayResource(calendar.getBytes(StandardCharsets.UTF_8)), "text/calendar");
            mail.send(message);
        } catch (Exception e) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Kunde inte skicka påminnelsen.", e);
        }
    }
}

