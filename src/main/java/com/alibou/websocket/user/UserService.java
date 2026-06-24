package com.alibou.websocket.user;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

@Service
@Transactional
public class UserService {

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private HttpServletRequest request;

    public void newAccount(final String login, final String pwd) {
        // CORRECTION : findByName au lieu de findByUsername
        if(userRepository.findByUsername(login).isPresent()) {
            throw new IllegalArgumentException("Not possible");
        }

        User user = new User();
        user.setUsername(login);
        user.setPassword(passwordEncoder.encode(pwd));
        user.setCreatedAt(LocalDateTime.now());

        userRepository.save(user);
    }

    public boolean login(final String login, final String pwd) throws ServletException {
        // CORRECTION : findByName
        User user = userRepository.findByUsername(login)
                .orElseThrow(() -> new IllegalArgumentException("Utilisateur introuvable"));

        if (!passwordEncoder.matches(pwd, user.getPassword())) {
            throw new IllegalArgumentException("Mot de passe incorrect");
        }

        final HttpSession session = request.getSession(false);
        if(session == null) {
            request.getSession(true);
            request.login(login, pwd);
            return true;
        }
        return false;
    }

    public boolean logout() throws ServletException {
        final HttpSession session = request.getSession(false);
        if(session == null) {
            return false;
        }
        request.logout();
        return true;
    }

    public void delAccount(final String name) {
        userRepository.findByUsername(name).ifPresent(user -> userRepository.delete(user));
    }

    public List<UserResponse> getAllUsers() {
        List<UserResponse> response = new ArrayList<>();

        userRepository.findAll().forEach(user -> {
            response.add(new UserResponse(user.getId(), user.getUsername()));
        });

        return response;
    }
}