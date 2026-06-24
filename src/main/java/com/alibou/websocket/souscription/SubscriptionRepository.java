package com.alibou.websocket.souscription;

import com.alibou.websocket.souscription.Subscription;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface SubscriptionRepository extends JpaRepository<Subscription, Long> {
    List<Subscription> findByFollowerId(Long followerId);
    Optional<Subscription> findByFollowerIdAndTargetId(Long followerId, Long targetId);
}