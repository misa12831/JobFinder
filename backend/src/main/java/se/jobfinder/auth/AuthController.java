package se.jobfinder.auth;

import java.security.Principal;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
class AuthController {
    private final JdbcClient jdbc;
    private final PasswordEncoder encoder;
    AuthController(JdbcClient jdbc, PasswordEncoder encoder) { this.jdbc = jdbc; this.encoder = encoder; }

    record Credentials(String username, String password) {}

    @GetMapping("/csrf")
    CsrfToken csrf(CsrfToken token) { return token; }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    void register(@RequestBody Credentials credentials) {
        String username = credentials.username() == null ? "" : credentials.username().strip();
        String password = credentials.password();
        if (!username.matches("[\\p{L}\\p{N}_.-]{3,50}") || password == null || password.length() < 8
                || password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Användarnamn: 3–50 tecken. Lösenord: minst 8 tecken, högst 72 UTF-8-byte.");
        }
        try {
            jdbc.sql("INSERT INTO users(username,password_hash) VALUES (:username,:password)")
                .param("username", username).param("password", encoder.encode(password)).update();
        } catch (DuplicateKeyException e) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Användarnamnet används redan.");
        }
    }

    @GetMapping("/me")
    Map<String,String> me(Principal principal) { return Map.of("username", principal.getName()); }
}

