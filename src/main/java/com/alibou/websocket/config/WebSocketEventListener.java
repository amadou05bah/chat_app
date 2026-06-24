package com.alibou.websocket.config;

import com.alibou.websocket.souscription.SubscriptionController;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.SimpMessageSendingOperations;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionConnectEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

import java.util.Map;

@Component
public class WebSocketEventListener {

    @Autowired private SimpMessageSendingOperations messagingTemplate;

    @EventListener
    public void handleWebSocketConnectListener(SessionConnectEvent event) {
        StompHeaderAccessor headerAccessor = StompHeaderAccessor.wrap(event.getMessage());
        String username = (String) headerAccessor.getSessionAttributes().get("username");
        if (username == null && headerAccessor.getUser() != null) {
            username = headerAccessor.getUser().getName();
        }
        if (username != null) {
            SubscriptionController.activeUsers.add(username);
            messagingTemplate.convertAndSend("/topic/status", Map.of("username", username, "status", "online"));
        }
    }

    @EventListener
    public void handleWebSocketDisconnectListener(SessionDisconnectEvent event) {
        StompHeaderAccessor headerAccessor = StompHeaderAccessor.wrap(event.getMessage());
        String username = (String) headerAccessor.getSessionAttributes().get("username");
        if (username != null) {
            SubscriptionController.activeUsers.remove(username);
            messagingTemplate.convertAndSend("/topic/status", Map.of("username", username, "status", "offline"));
        }
    }
}