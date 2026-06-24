package com.alibou.websocket.souscription;

import com.alibou.websocket.souscription.SubscriptionRepository;
import com.alibou.websocket.user.UserRepository;
import com.alibou.websocket.user.User;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@RestController
@RequestMapping("/api/v1/subscriptions")
public class SubscriptionController {

    @Autowired private SubscriptionRepository subscriptionRepository;
    @Autowired private UserRepository userRepository;

    public static final Set<String> activeUsers = ConcurrentHashMap.newKeySet();

    @PostMapping("/follow")
    public ResponseEntity<?> followUser(@RequestParam Long followerId, @RequestParam String targetUsername) {
        Optional<User> targetOpt = userRepository.findByUsername(targetUsername);
        if (targetOpt.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Utilisateur introuvable"));
        }
        User target = targetOpt.get();
        if (followerId.equals(target.getId())) {
            return ResponseEntity.badRequest().body(Map.of("error", "Impossible de s'abonner à soi-même"));
        }

        Optional<Subscription> existing = subscriptionRepository.findByFollowerIdAndTargetId(followerId, target.getId());
        if (existing.isPresent()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Déjà abonné"));
        }

        subscriptionRepository.save(new Subscription(followerId, target.getId()));
        return ResponseEntity.ok(Map.of("success", true));
    }

    @GetMapping("/my-list")
    public ResponseEntity<?> getMySubscriptions(@RequestParam Long followerId) {
        List<Subscription> subs = subscriptionRepository.findByFollowerId(followerId);
        List<Map<String, Object>> result = new ArrayList<>();

        for (Subscription sub : subs) {
            userRepository.findById(sub.getTargetId()).ifPresent(user -> {
                Map<String, Object> map = new HashMap<>();
                map.put("id", user.getId());
                map.put("username", user.getUsername());
                map.put("status", activeUsers.contains(user.getUsername()) ? "online" : "offline");
                result.add(map);
            });
        }
        return ResponseEntity.ok(result);
    }
}