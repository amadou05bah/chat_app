package com.alibou.websocket.souscription;

import jakarta.persistence.*;

@Entity
@Table(name = "subscriptions")
public class Subscription {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private Long followerId;
    private Long targetId;

    public Subscription() {}
    public Subscription(Long followerId, Long targetId) {
        this.followerId = followerId;
        this.targetId = targetId;
    }
    public Long getId() { return id; }
    public Long getFollowerId() { return followerId; }
    public Long getTargetId() { return targetId; }
}