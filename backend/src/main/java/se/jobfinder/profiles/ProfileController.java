package se.jobfinder.profiles;

import java.security.Principal;
import java.util.List;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/profiles")
class ProfileController {
    private final JdbcClient jdbc;
    ProfileController(JdbcClient jdbc) { this.jdbc = jdbc; }
    record Profile(long id, String name, String keywords) {}
    record NewProfile(String name, String keywords) {}

    @GetMapping List<Profile> list(Principal user) {
        return jdbc.sql("SELECT id,name,keywords FROM profiles WHERE user_id=(SELECT id FROM users WHERE username=:u) ORDER BY name")
            .param("u", user.getName()).query(Profile.class).list();
    }

    @PostMapping @ResponseStatus(HttpStatus.CREATED)
    void create(Principal user, @RequestBody NewProfile profile) {
        String name = profile.name() == null ? "" : profile.name().strip();
        String keywords = profile.keywords() == null ? "" : profile.keywords().strip();
        if (name.isBlank() || name.length() > 50 || keywords.isBlank() || keywords.length() > 250)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ange namn och sökfras.");
        try {
            jdbc.sql("INSERT INTO profiles(user_id,name,keywords) VALUES ((SELECT id FROM users WHERE username=:u),:name,:keywords)")
                .param("u", user.getName()).param("name", name).param("keywords", keywords).update();
        } catch (DuplicateKeyException e) { throw new ResponseStatusException(HttpStatus.CONFLICT, "Profilnamnet används redan."); }
    }

    @DeleteMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(Principal user, @PathVariable long id) {
        jdbc.sql("DELETE FROM profiles WHERE id=:id AND user_id=(SELECT id FROM users WHERE username=:u)")
            .param("id", id).param("u", user.getName()).update();
    }
}

